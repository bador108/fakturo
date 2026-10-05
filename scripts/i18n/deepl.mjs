// Strojový překlad katalogu: en.json → es, it, nl, pl, pt, sk (nebo jiné zadané jazyky).
//   node --env-file=.env.local scripts/i18n/deepl.mjs es it nl pl pt sk
// S DEEPL_API_KEY překládá DeepL (lepší kvalita, tykání/vykání), bez klíče bezplatný webový Google Translate
// (neoficiální endpoint bez klíče, bez nastavení formality). Vynutit: TRANSLATE_PROVIDER=google|deepl.
// Překládá jen chybějící klíče, takže jde spustit znovu (doplní, co minule spadlo).
// ICU proměnné, rich tagy a názvy (Fakturo, plány Free/Start/Pro) jdou do DeepL jako nepřekládané XML značky.
// Plurály se překládají celé věty zvlášť pro každý tvar cílového jazyka (s ukázkovým číslem místo #).
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { parse, TYPE } from '@formatjs/icu-messageformat-parser'

// DEEPL_DRY=1: bez volání API (překlad = zdroj), výstup do <jazyk>.json.dry — test ICU převodu
const DRY = !!process.env.DEEPL_DRY
const KEY = process.env.DEEPL_API_KEY ?? (DRY ? 'dry' : '')
const PROVIDER = process.env.TRANSLATE_PROVIDER ?? (KEY ? 'deepl' : 'google')
if (PROVIDER === 'deepl' && !KEY) { console.error('Chybí DEEPL_API_KEY (např. v .env.local).'); process.exit(1) }
const API = KEY.endsWith(':fx') ? 'https://api-free.deepl.com/v2/translate' : 'https://api.deepl.com/v2/translate'

const TARGET = { es: 'ES', it: 'IT', nl: 'NL', pl: 'PL', pt: 'PT-PT', sk: 'SK', de: 'DE', fr: 'FR' }
// Ukázková čísla pro tvary množného čísla; chybějící tvar ICU nahradí „other“
const PLURAL_SAMPLES = {
  pl: { one: 1, few: 2, many: 5 }, sk: { one: 1, few: 2, other: 5 },
  es: { one: 1, other: 5 }, it: { one: 1, other: 5 }, pt: { one: 1, other: 5 }, nl: { one: 1, other: 5 },
  de: { one: 1, other: 5 }, fr: { one: 1, other: 5 },
}
// Texty pro klienty dodavatele (faktura, e-maily, upomínky) vykají, appka tyká
const FORMAL = /^(invoiceDoc|reminders)\./
const CONTEXT = 'User interface of Fakturo, an online invoicing app for freelancers and small businesses. Short UI strings, buttons and help texts.'

const dir = 'src/i18n/messages'
const en = JSON.parse(readFileSync(`${dir}/en.json`, 'utf8'))

const flat = (o, p = '', out = {}) => {
  for (const [k, v] of Object.entries(o)) {
    const key = p ? `${p}.${k}` : k
    if (v && typeof v === 'object') flat(v, key, out)
    else out[key] = v
  }
  return out
}
// Vloží hodnotu zpět do stromu se stejným tvarem (pole zůstanou poli) jako en.json
const unflat = (shape, values, p = '') => {
  const out = Array.isArray(shape) ? [] : {}
  for (const [k, v] of Object.entries(shape)) {
    const key = p ? `${p}.${k}` : k
    if (v && typeof v === 'object') out[k] = unflat(v, values, key)
    else if (key in values) out[k] = values[key]
  }
  return out
}

const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const unesc = s => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, '’')
  .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16))).replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d))
  .replace(/&amp;/g, '&')
  // typografický apostrof (a ' je v ICU řídicí znak)
  .replace(/'/g, '’')
// Názvy, které se nepřekládají: značka a plány (zdroj je angličtina, u slovenštiny čeština)
const PROTECT = /\bFakturo\b|\bPro\b|\bStart\b(?!\s+(?:free|today|now))|\bFree\b(?=\s+pl[aá]n|[?.)]|$)/g
// Google rozbije větu kolem nepřekládané značky („El Free El plan“) — plány proto dostane jako vymyšlená
// vlastní jména, která skloní a správně zařadí do věty, a ta se po překladu vrátí zpět
const PSEUDO = { Free: 'Frelix', Start: 'Stavik', Pro: 'Provan' }
// V češtině je „Pro“ i předložka („Pro OSVČ“) — plán jen v kontextu plánu, ceny nebo výčtu
const PROTECT_CS = /\bFakturo\b|(?<=pl[aá]n\w*\s+|Start\s+(?:a|nebo)\s+)Pro\b|\bPro\b(?=\s+pl[aá]n|\s*[,.)]|\s+za\s|$)|\bStart\b|\bFree\b/g
// Částky a měny se nesmí přeložit — Google jinak „99 Kč“ přepočítá na „3,99 €“ nebo napíše „Sk“
const MONEY = /(?:CZK|EUR|USD|GBP|PLN|€|\$|£)\s?\d[\d\s.,]*\d|\d(?:[\d\s.,]*\d)?\s?(?:Kč|CZK|EUR|USD|GBP|PLN|zł|€|\$|£)(?![\p{L}])|(?<![\p{L}])Kč(?![\p{L}])|\bCZK\b/gu
// Google je občas zmenší nebo skloní („provan“, „Freliksa“) — vrací se i tyhle tvary
const unpseudo = s => s.replace(/\bfrel[iy]\w*/gi, 'Free').replace(/\bstav[ií]k\w*/gi, 'Start').replace(/\bprovan\w*/gi, 'Pro')
// Zdrojový jazyk: angličtina — je psaná pro všechny země (cs.json je cílená na český trh: ARES, ČNB,
// „česká legislativa“). TRANSLATE_SOURCE=cs přeloží z češtiny (bližší gramatika, ale český obsah).
const SOURCE = process.env.TRANSLATE_SOURCE ? new Proxy({}, { get: () => process.env.TRANSLATE_SOURCE }) : {}
let SRC = 'en'

// ICU AST → XML pro DeepL. Zástupné značky si pamatují původní ICU text.
function toXml(nodes, slots, pound) {
  let s = ''
  for (const n of nodes) {
    if (n.type === TYPE.literal) {
      s += esc(n.value)
        .replace(MONEY, m => { slots.push(m); return `<x i="${slots.length - 1}"></x>` })
        // jen mimo už vložené značky <x …></x>
        .split(/(<x i="\d+"><\/x>)/).map(part => part.startsWith('<x ') ? part : part.replace(SRC === 'cs' ? PROTECT_CS : PROTECT, m => {
          if (PROVIDER === 'google') return m === 'Fakturo' ? m : PSEUDO[m]
          slots.push(m); return `<x i="${slots.length - 1}"></x>`
        })).join('')
    } else if (n.type === TYPE.pound) {
      s += String(pound)
    } else if (n.type === TYPE.tag) {
      s += `<${n.value}>${toXml(n.children, slots, pound)}</${n.value}>`
    } else if (n.type === TYPE.argument) {
      slots.push(`{${n.value}}`); s += `<x i="${slots.length - 1}"></x>`
    } else if (n.type === TYPE.plural) {
      // Druhý plurál ve zprávě: tvar „other“ s proměnnou místo # (bez skloňování podle čísla)
      slots.push(`{${n.value}}`)
      s += toXml((n.options.other ?? Object.values(n.options)[0]).value, slots, `<x i="${slots.length - 1}"></x>`)
    } else {
      throw new Error(`nepodporovaný ICU uzel ${n.type}`)
    }
  }
  return s
}
// Zástupné značky zpět na ICU, plány zpět z vymyšlených jmen, pryč neviditelné znaky (Google vkládá zero-width space)
const fromXml = (xml, slots) => unpseudo(unesc(xml.replace(/<x i="(\d+)"\s*(?:\/>|><\/x>)/g, (_, i) => slots[+i].replace(/[<>&]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' })[c])))).replace(/\p{Cf}/gu, '')

// Rozloží zprávu na segmenty k překladu a vrátí funkci, která z přeložených segmentů složí ICU zprávu.
function plan(msg, lang) {
  const ast = parse(msg, { ignoreTag: false })
  const pi = ast.findIndex(n => n.type === TYPE.plural)
  if (pi < 0) {
    const slots = []
    return { segments: [toXml(ast, slots, '#')], build: ([t]) => fromXml(t, slots) }
  }
  const p = ast[pi]
  const cats = Object.entries(PLURAL_SAMPLES[lang])
  const parts = cats.map(([cat, num]) => {
    const branch = p.options[cat] ?? p.options.other
    const nodes = [...ast.slice(0, pi), ...branch.value, ...ast.slice(pi + 1)]
    const slots = []
    return { cat, num, slots, xml: toXml(nodes, slots, num) }
  })
  return {
    segments: parts.map(x => x.xml),
    build: texts => {
      const branches = parts.map((x, i) => {
        // Ukázkové číslo zpět na # (první výskyt samostatného čísla)
        const re = new RegExp(`(^|[^\\d.,])${x.num}(?![\\d.,]\\d)`)
        let t = fromXml(texts[i], x.slots)
        // tvar „one“ smí mít číslo slovem („una factura“) — pak zůstane bez #
        if (re.test(t)) t = t.replace(re, '$1#')
        else if (x.cat !== 'one') throw new Error(`v tvaru ${x.cat} chybí číslo ${x.num}`)
        return `${x.cat} {${t}}`
      })
      // ICU vyžaduje „other“ — když se zvlášť nepřekládá (polština), převezme poslední tvar (many)
      if (!parts.some(x => x.cat === 'other')) branches.push(branches[branches.length - 1].replace(/^\w+/, 'other'))
      return `{${p.value}, plural, ${branches.join(' ')}}`
    },
  }
}

// Google vrací značky bez mezer okolo („Masz<x>…“) a mezeru před tečkou za </b> — mezery se vrátí podle zdroje
function fixSpaces(src, out) {
  out = out.replace(/<x i="(\d+)"\s*(?:\/>|><\/x>)/g, '<x i="$1"></x>')
  for (const m of src.matchAll(/<x i="(\d+)"><\/x>/g)) {
    const tag = m[0], before = src[m.index - 1], after = src[m.index + tag.length]
    const at = out.indexOf(tag)
    if (at < 0) continue
    let pre = out.slice(0, at), post = out.slice(at + tag.length)
    if (before === ' ' && pre && !/\s$/.test(pre)) pre += ' '
    if (before !== undefined && before !== ' ' && /\s$/.test(pre)) pre = pre.replace(/\s+$/, '')
    if (after === ' ' && post && !/^\s/.test(post)) post = ' ' + post
    if (after !== undefined && after !== ' ' && /^\s/.test(post)) post = post.replace(/^\s+/, '')
    out = pre + tag + post
  }
  return out
    // „de<terms> voorwaarden</terms>“ → „de <terms>voorwaarden</terms>“
    .replace(/(\S)<(?!x )(\w+)>\s+/g, '$1 <$2>')
    .replace(/\s+<\/(?!x>)(\w+)>(?=[^\s.,!?:;)])/g, '</$1> ')
    .replace(/(<\/\w+>)\s+([.,!?:;)])/g, '$1$2').replace(/ {2,}/g, ' ').trim()
}

// Bezplatný webový Google Translate: víc textů v jednom požadavku, HTML režim drží značky
const GOOGLE_LANG = { pt: 'pt-PT' }
async function google(texts, lang) {
  const out = []
  let batch = [], size = 0
  const flush = async () => {
    if (!batch.length) return
    const q = batch.map(t => 'q=' + encodeURIComponent(t)).join('&')
    const url = `https://clients5.google.com/translate_a/t?client=dict-chrome-ex&sl=${SRC}&tl=${GOOGLE_LANG[lang] ?? lang}&format=html&${q}`
    for (let attempt = 1; ; attempt++) {
      const res = await fetch(url)
      if (res.ok) {
        const data = await res.json()
        const arr = batch.length === 1 && typeof data === 'string' ? [data] : data
        arr.forEach((t, i) => out.push(fixSpaces(batch[i], Array.isArray(t) ? t[0] : t)))
        break
      }
      if (attempt >= 5) throw new Error(`Google ${res.status}`)
      await new Promise(r => setTimeout(r, 3000 * attempt))
    }
    batch = []; size = 0
    await new Promise(r => setTimeout(r, 300))
  }
  for (const t of texts) {
    const len = encodeURIComponent(t).length
    if (batch.length && size + len > 5000) await flush()
    batch.push(t); size += len
  }
  await flush()
  return out
}

async function deepl(texts, lang, formality) {
  if (DRY) return texts
  if (PROVIDER === 'google') return google(texts, lang)
  const body = {
    text: texts, source_lang: SRC.toUpperCase(), target_lang: TARGET[lang], tag_handling: 'xml', ignore_tags: ['x'],
    preserve_formatting: true, formality, context: CONTEXT,
  }
  for (let attempt = 1; ; attempt++) {
    const res = await fetch(API, {
      method: 'POST',
      headers: { Authorization: `DeepL-Auth-Key ${KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
    if (res.ok) return (await res.json()).translations.map(t => t.text)
    if ((res.status === 429 || res.status >= 500) && attempt < 5) { await new Promise(r => setTimeout(r, 2000 * attempt)); continue }
    throw new Error(`DeepL ${res.status}: ${await res.text()}`)
  }
}

// Kontrola: výsledek je platné ICU se stejnými proměnnými a tagy jako zdroj
function sameShape(src, out) {
  const names = m => {
    const set = new Set()
    const walk = ns => ns.forEach(n => {
      if (n.type === TYPE.argument || n.type === TYPE.plural) set.add(`{${n.value}}`)
      if (n.type === TYPE.tag) { set.add(`<${n.value}>`); walk(n.children) }
      if (n.type === TYPE.plural) Object.values(n.options).forEach(o => walk(o.value))
    })
    walk(parse(m, { ignoreTag: false }))
    return [...set].sort().join(' ')
  }
  return names(src) === names(out)
}

const usage = { chars: 0 }
for (const lang of process.argv.slice(2)) {
  if (!TARGET[lang]) { console.error(`Neznámý jazyk ${lang}`); continue }
  const file = `${dir}/${lang}.json`
  const existing = existsSync(file) ? flat(JSON.parse(readFileSync(file, 'utf8'))) : {}
  SRC = SOURCE[lang] ?? 'en'
  const source = flat(SRC === 'en' ? en : JSON.parse(readFileSync(`${dir}/${SRC}.json`, 'utf8')))
  const todo = Object.entries(source).filter(([k]) => !(k in existing))
  const result = { ...existing }
  const failed = []

  for (const formality of ['prefer_less', 'prefer_more']) {
    const group = todo.filter(([k]) => FORMAL.test(k) === (formality === 'prefer_more'))
    const items = group.map(([k, msg]) => ({ k, msg, ...plan(msg, lang) }))
    const queue = items.flatMap((it, i) => it.segments.map((s, j) => ({ i, j, s })))
    const out = items.map(it => new Array(it.segments.length))
    for (let b = 0; b < queue.length; b += 40) {
      const batch = queue.slice(b, b + 40)
      const texts = await deepl(batch.map(q => q.s), lang, formality)
      batch.forEach((q, n) => { out[q.i][q.j] = texts[n] })
      usage.chars += batch.reduce((a, q) => a + q.s.length, 0)
      process.stdout.write(`\r${lang} ${formality}: ${Math.min(b + 40, queue.length)}/${queue.length}`)
    }
    process.stdout.write('\n')
    items.forEach((it, i) => {
      try {
        // mezery na okrajích zdroje („Faktura za “, „ · povinné“) se při překladu ztratí — vrátit
        const msg = it.msg.match(/^\s*/)[0] + it.build(out[i]).trim() + it.msg.match(/\s*$/)[0]
        if (!sameShape(it.msg, msg)) throw new Error('jiné proměnné nebo tagy')
        result[it.k] = msg
      } catch (e) {
        failed.push(`${it.k}: ${e.message}`)
      }
    })
  }

  const json = JSON.stringify(unflat(en, result), null, 2) + '\n'
  writeFileSync(DRY ? `${file}.dry` : file, json)
  console.log(`✓ ${lang}: ${Object.keys(result).length}/${Object.keys(source).length}${failed.length ? `, nepřeloženo ${failed.length}:` : ''}`)
  failed.forEach(f => console.log('   -', f))
}
console.log(`Odesláno znaků: ${usage.chars} (${DRY ? 'dry' : PROVIDER})`)
