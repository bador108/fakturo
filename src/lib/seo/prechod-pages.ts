import type { ArticleSource } from '@/lib/blog/types'
import { FAKTURO_PRICING, FAKTUROID_PRICING, IDOKLAD_PRICING } from '@/lib/blog/sources'
import { PRICES } from '@/lib/pricing'
import { PRECHOD_PATHS } from '@/lib/seo/cs-only-paths'

export { PRECHOD_PATHS }

export type GuideSection = {
  h2: string
  // Volitelná poznámka pro vývojáře, kde má později být skutečný screenshot (nevykresluje se).
  screenshot?: string
  paragraphs?: string[]
  steps?: { title: string; text: string }[]
  table?: { caption: string; headers: string[]; rows: string[][] }
}

export type GuidePage = {
  slug: (typeof PRECHOD_PATHS)[number]
  title: string
  description: string
  h1: string
  intro: string
  sections: GuideSection[]
  faq: [string, string][]
  howTo?: { name: string; description: string; steps: { name: string; text: string }[] }
  sources: ArticleSource[]
  ctaTitle: string
  ctaText: string
  ctaPrimary?: { href: string; label: string }
  ctaSecondary?: { href: string; label: string }
  related: { href: string; label: string }[]
}

const FAKTUROID_ISDOC: ArticleSource = {
  title: 'Fakturoid: ISDOC ve Fakturoidu',
  url: 'https://www.fakturoid.cz/podpora/faktury/isdoc',
  detail: 'Oficiální postup: Faktury → Export → Export do souboru ISDOC (ZIP), nastavení kritérií a tlačítko Exportovat.',
  checked: '2026-11-24',
}

const FAKTUROID_EXPORTY: ArticleSource = {
  title: 'Fakturoid: jak exportovat faktury',
  url: 'https://www.fakturoid.cz/podpora/faktury/exporty',
  detail: 'Při výběru období od–do je maximální rozmezí 3 měsíce. Export vede přes Faktury → Export, po přípravě se soubor stahuje tlačítkem Stáhnout faktury.',
  checked: '2026-11-24',
}

const FAKTUROID_KONTAKTY: ArticleSource = {
  title: 'Fakturoid: export kontaktů',
  url: 'https://www.fakturoid.cz/podpora/kontakty/export-kontaktu',
  detail: 'Kontakty → Exportovat, záložka Kontakty, formát CSV pro tabulkové procesory. K dispozici je i XML a vCard.',
  checked: '2026-11-24',
}

const IDOKLAD_OVLADANI: ArticleSource = {
  title: 'iDoklad: ovládání aplikace',
  url: 'https://www.idoklad.cz/podpora/ovladani-aplikace',
  detail: 'Aktualizace 22. 4. 2024. Záložka Prodej zahrnuje Faktury vydané. Tlačítko Export na seznamech stáhne .xlsx nebo .csv, reaguje na filtr i na označené řádky.',
  checked: '2026-11-24',
}

const IDOKLAD_UCETNI: ArticleSource = {
  title: 'iDoklad: doklady pro účetní',
  url: 'https://www.idoklad.cz/vlastnosti/doklady-pro-ucetni',
  detail: 'Stránka uvádí, že iDoklad podporuje export do formátů XML, ISDOC, Excel a CSV. Konkrétní kliknutí pro stažení vydané faktury v ISDOC nápověda na této stránce nepopisuje.',
  checked: '2026-11-24',
}

const MONEY_ISDOC: ArticleSource = {
  title: 'Seyfor: Pracujeme s Money S3, kapitola ISDOC export',
  url: 'https://money.cz/wp-content/uploads/2025/05/pracujeme_s_money_s3.pdf',
  detail: 'Uživatelská příručka Money S3 verze 26.950, kapitola 5.1.6, strana 425. Cesta Obchod / Prodej / Vystavené faktury / ISDOC export. Exportuje se faktura pod kurzorem nebo všechny označené. Stornované, stornující a smazané faktury exportovat nelze. S přílohami vznikne ISDOCX.',
  checked: '2026-11-24',
}

const QR_SPEC: ArticleSource = {
  title: 'QR Platba: specifikace formátu (Česká bankovní asociace)',
  url: 'https://qr-platba.cz/pro-vyvojare/specifikace-formatu/',
  detail: 'Formát SPD 1.0 začíná SPD*1.0* a pole se zapisují jako KLÍČ:HODNOTA. Povinné je ACC (IBAN). Částka je v AM, měna v CC, variabilní symbol v X-VS.',
  checked: '2026-11-24',
}

const FAKTURO_FUNKCE: ArticleSource = {
  title: 'Fakturo: ceník a rozsah plánů',
  url: 'https://fakturo.online/cenik',
  detail: 'Vlastní ceny a funkce z konfigurace produktu. Provozovatel není plátce DPH, uvedené ceny jsou konečné.',
  checked: '2026-11-24',
}

const COMPARE_HREF = '/blog/fakturacni-program-pro-osvc'
const ISDOC_BLOG = '/blog/elektronicka-faktura-isdoc'
const UCETNI_BLOG = '/blog/jak-poslat-fakturu-ucetni'
const QR_BLOG = '/blog/qr-platba-na-fakture'

export const PRECHOD_PAGES: Record<(typeof PRECHOD_PATHS)[number], GuidePage> = {
  '/alternativa-k-fakturoidu': {
    slug: '/alternativa-k-fakturoidu',
    title: 'Alternativa k Fakturoidu: přechod do Fakturo',
    description:
      'Přechod z Fakturoidu do Fakturo: import vydaných faktur z ISDOC, limity tarifu zdarma a ověřené ceny z 24. 11. 2026. Účet zdarma až pro 5 klientů.',
    h1: 'Alternativa k Fakturoidu',
    intro:
      'Jestli hledáš alternativu k Fakturoidu, tahle stránka je o přechodu: jak si z Fakturoidu stáhnout vydané faktury, co z nich Fakturo načte a čím se tarify zdarma liší. Širší srovnání osmi českých nástrojů zůstává v článku [fakturační program pro OSVČ](/blog/fakturacni-program-pro-osvc). Srovnání vydává Fakturo, funkce Fakturoidu jsme v přihlášeném účtu netestovali.',
    sections: [
      {
        h2: 'Co z Fakturoidu převedeš',
        screenshot: 'Náhled stránky Převod dat po nahrání ZIP s ISDOC z Fakturoidu. Soubor: public/blog/ui/import-fakturoid.png. Nevkládat maketu, dokud majitel nepotvrdí aktuálnost.',
        paragraphs: [
          'Fakturo načte vydané faktury z exportu ISDOC včetně položek, DPH a údajů o odběrateli. Odběratele z faktur založí do adresáře, pokud je ještě nemáš. Soubory se čtou v prohlížeči, na server jdou až vybraná data po potvrzení. Záznamy, které ve Fakturu už jsou, se přeskočí.',
          'Není to průběžné napojení na účet ve Fakturoidu. Jednorázově nahraješ export. Fakturo z něj nepřevede náklady, šablony pravidelných faktur, napojení banky ani nastavení číselných řad. Když export nepůjde přečíst, můžeš ho z aplikace poslat a data převedeme zdarma.',
          'Plán Zdarma ve Fakturu má limit 5 různých klientů, stejně jako tarif Zdarma ve Fakturoidu omezuje počet odběratelů. Při překročení limitu se zbylí klienti do adresáře nepřidají, dokud nepřejdeš na placený plán nebo některé neodebereš. Podrobnosti jsou v [ceníku](/cenik).',
        ],
      },
      {
        h2: 'Jak z Fakturoidu stáhnout faktury',
        paragraphs: [
          'Postup je z [nápovědy Fakturoidu k ISDOC](https://www.fakturoid.cz/podpora/faktury/isdoc) a z článku [jak exportovat faktury](https://www.fakturoid.cz/podpora/faktury/exporty), obojí otevřených 24. 11. 2026. Menu ve Fakturoidu se může změnit, při nejasnosti otevři aktuální nápovědu.',
        ],
        steps: [
          { title: 'Otevři export', text: 'Ve Fakturoidu jdi na Faktury → Export.' },
          { title: 'Zvol ISDOC', text: 'Vyber Export do souboru ISDOC (ZIP).' },
          { title: 'Nastav období', text: 'Vyber období a další kritéria. Při výběru od–do je podle nápovědy Fakturoidu maximální rozmezí 3 měsíce, takže faktury za delší dobu stáhneš na vícekrát.' },
          { title: 'Stáhni ZIP', text: 'Klikni na Exportovat, počkej na přípravu a stáhni soubor. ZIP nerozbaluj, nahraješ ho celý.' },
          { title: 'Nahraj ho do Fakturo', text: 'Po [registraci](/sign-up) otevři Převod dat, přetáhni ZIP a zkontroluj náhled, než převod potvrdíš.' },
        ],
      },
      {
        h2: 'Kontakty bez faktury',
        paragraphs: [
          'Odběratele, kteří jsou na stažených fakturách, Fakturo založí samo. Pokud potřebuješ i kontakty bez faktury, [nápověda Fakturoidu](https://www.fakturoid.cz/podpora/kontakty/export-kontaktu) popisuje export přes Kontakty → Exportovat, záložka Kontakty, formát CSV. Ten samý soubor pak nahraješ spolu se ZIP, nebo zvlášť. Excel z Fakturoidu nejdřív ulož jako CSV, soubory .xlsx Fakturo samo nepřevádí.',
        ],
      },
      {
        h2: 'Tarif zdarma a nejlevnější placený plán',
        paragraphs: [
          `Ve Fakturu je plán Zdarma za ${PRICES.free.monthly} Kč, s neomezeným počtem faktur až pro 5 klientů, bez karty. Zdarma je PDF, odeslání e-mailem, [QR platba na faktuře](/qr-platba-na-fakture), načtení údajů z ARESu a párování úhrad z nahraného výpisu banky po tvém potvrzení. Není to automatické stahování pohybů z banky. Nativní mobilní aplikaci Fakturo nemá, používá se v prohlížeči. Plán Start stojí ${PRICES.start.monthly} Kč měsíčně, při roční platbě ${PRICES.start.annual} Kč měsíčně. Provozovatel není plátce DPH, uvedené ceny jsou konečné. [Export do Pohody a ISDOC](/export-faktur-do-pohody) a odkaz pro účetní jsou od plánu Start.`,
          'Ceník Fakturoidu otevřený 24. 11. 2026 uvádí tarif Zdarma za 0 Kč s limitem do 5 odběratelů. U tohoto tarifu ceník zmiňuje fakturu s QR kódem a mobilní aplikaci pro iOS a Android. Automatické párování plateb je až v tarifu Na každý den. U tarifu Na lehko jsou na stránce částky 151, 182, 164, 199, 82 a 99 Kč měsíčně; ceník přepíná zobrazení s DPH a bez DPH i měsíční a roční platbu. Běžnou cenu čteme jako 164 Kč měsíčně bez DPH (199 Kč s DPH) a při roční platbě 151 Kč bez DPH (182 Kč s DPH), stejně jako ve [srovnání programů](/blog/fakturacni-program-pro-osvc). Částky 82 a 99 Kč jako běžnou cenu neuvádíme, protože bez dalšího kliknutí na přepínač nelze z načteného přehledu bezpečně potvrdit, k čemu patří. Vedle trvalého tarifu Zdarma ceník nabízí také vyzkoušení na 30 dní. Před rozhodnutím otevři aktuální [ceník Fakturoidu](https://www.fakturoid.cz/cenik) i [ceník Fakturo](/cenik).',
        ],
        table: {
          caption: 'Porovnání trvalých tarifů zdarma podle ceníků otevřených 24. 11. 2026 a podle toho, co Fakturo opravdu umí v kódu. Funkce Fakturoidu jsme v přihlášeném účtu netestovali.',
          headers: ['', 'Fakturo, plán Zdarma', 'Fakturoid, tarif Zdarma'],
          rows: [
            ['Cena', '0 Kč, konečná', '0 Kč'],
            ['Limit', 'Až 5 klientů, faktury neomezeně', 'Do 5 odběratelů, faktury neomezeně'],
            ['QR platba', 'Ano, když je vyplněný IBAN', 'Ceník u tarifu Zdarma uvádí fakturu s QR kódem'],
            ['Párování plateb', 'Z nahraného výpisu, po potvrzení', 'Automatické párování až v tarifu Na každý den'],
            ['Mobil', 'Prohlížeč (PWA), nativní aplikace není', 'Ceník uvádí aplikaci pro iOS a Android'],
            ['Účetní export', 'Pohoda, ISDOC a UBL od plánu Start', 'Ceník 24. 11. 2026 účetní export u tarifu Zdarma výslovně nerozebírá'],
          ],
        },
      },
    ],
    faq: [
      ['Umíte načíst účet z Fakturoidu samo, bez exportu?', 'Ne. Fakturo nemá napojení na účet ve Fakturoidu. Nahraješ export, zkontroluješ náhled a potvrdíš převod.'],
      ['Převedou se i náklady a pravidelné faktury?', 'Ne. Z ISDOC a CSV načítáme vydané faktury a klienty. Náklady, šablony pravidelných faktur a napojení banky se nepřenášejí.'],
      ['Stačí nahrát PDF faktury z Fakturoidu?', 'Spolehlivější je ZIP s ISDOC. PDF Fakturo čte jen částečně a údaje před uložením doplňuješ. Vrstvu ISDOC uvnitř PDF z Fakturoidu automaticky nepoužijeme, proto je lepší zvolit přímo export ISDOC.'],
      ['Je Fakturo stejná služba jako Fakturoid?', 'Ne. Jsou to dva různé programy. Fakturo provozuje fakturo.online, Fakturoid fakturoid.cz.'],
    ],
    howTo: {
      name: 'Jak převést faktury z Fakturoidu do Fakturo',
      description: 'Stažení vydaných faktur z Fakturoidu ve formátu ISDOC a nahrání do Fakturo.',
      steps: [
        { name: 'Export z Fakturoidu', text: 'Ve Fakturoidu otevři Faktury → Export a zvol Export do souboru ISDOC (ZIP). Období od–do má podle nápovědy Fakturoidu strop 3 měsíce.' },
        { name: 'Stažení ZIP', text: 'Exportuj, počkej na přípravu souboru a stáhni ZIP. Nerozbaluj ho.' },
        { name: 'Nahrání do Fakturo', text: 'Po registraci otevři Převod dat, nahraj ZIP a potvrď náhled.' },
      ],
    },
    sources: [FAKTURO_FUNKCE, FAKTURO_PRICING, FAKTUROID_PRICING, FAKTUROID_ISDOC, FAKTUROID_EXPORTY, FAKTUROID_KONTAKTY],
    ctaTitle: 'Převést faktury do Fakturo',
    ctaText: 'Účet zdarma je bez karty, až pro 5 klientů. Po registraci otevřeš Převod dat a nahraješ ZIP z Fakturoidu.',
    related: [
      { href: '/prechod-z-idokladu', label: 'Přechod z iDokladu' },
      { href: '/prechod-z-money-s3', label: 'Přechod z Money S3' },
      { href: COMPARE_HREF, label: 'Srovnání fakturačních programů' },
      { href: '/export-faktur-do-pohody', label: 'Export do Pohody a ISDOC' },
    ],
  },

  '/prechod-z-idokladu': {
    slug: '/prechod-z-idokladu',
    title: 'Přechod z iDokladu do Fakturo',
    description:
      'Jak přenést faktury a kontakty z iDokladu do Fakturo. Oficiální export seznamů do CSV nebo Excelu, limity tarifu zdarma a ceny ověřené 24. 11. 2026.',
    h1: 'Přechod z iDokladu',
    intro:
      'Z iDokladu si do Fakturo přeneseš vydané faktury a kontakty z exportu. Není to automatické propojení účtů. Širší srovnání nástrojů, včetně iDokladu, je v článku [fakturační program pro OSVČ](/blog/fakturacni-program-pro-osvc). Pokud účtuješ v Money S3, hodí se spíš stránka [přechod z Money S3](/prechod-z-money-s3).',
    sections: [
      {
        h2: 'Co z iDokladu načteme',
        screenshot: 'Náhled importu CSV z iDokladu s přiřazením sloupců. Soubor: public/blog/ui/import-idoklad-csv.png. Nevkládat maketu, dokud majitel nepotvrdí aktuálnost.',
        paragraphs: [
          'Fakturo umí načíst seznamy v CSV (případně uložené z Excelu) a soubory ISDOC nebo ISDOCX, když je máš. U faktur z CSV vznikne u každého dokladu jedna souhrnná položka, protože tenhle typ seznamu obvykle neobsahuje rozpis řádků. Položky a sazby DPH zůstanou, když nahraješ ISDOC. Kontakty z CSV se přiřadí podle sloupců, které v náhledu spojíš.',
          'Když strukturovaný export nemáš, můžeš nahrát PDF faktur, nejvýš 20 najednou a každé do 4 MB. Údaje z PDF se předvyplní jen částečně, prázdná pole doplníš a teprve potom se doklad uloží. Sken bez textové vrstvy Fakturo samo nepřečte.',
          'Nepřenášejí se náklady, šablony pravidelných faktur, sklad, napojení banky ani nastavení účtu. Záznamy, které ve Fakturu už jsou, se přeskočí. V plánu Zdarma se do adresáře vejde 5 klientů.',
        ],
      },
      {
        h2: 'Jak z iDokladu stáhnout seznamy',
        paragraphs: [
          'Následující kroky vycházejí z [nápovědy iDokladu k ovládání aplikace](https://www.idoklad.cz/podpora/ovladani-aplikace) (aktualizace 22. 4. 2024) a z [ceníku iDokladu](https://www.idoklad.cz/cenik) otevřeného 24. 11. 2026, kde je uvedeno stažení seznamů kontaktů, faktur nebo nabídek ve formátech .xlsx a .csv. Menu se může změnit, při nejasnosti otevři aktuální nápovědu iDokladu.',
        ],
        steps: [
          { title: 'Faktury', text: 'V iDokladu otevři záložku Prodej a seznam Faktur vydaných. Tlačítkem Export zvol formát .csv (nebo .xlsx, který před nahráním uložíš jako CSV). Export respektuje zapnutý filtr i označené řádky, proto zkontroluj, že v seznamu vidíš doklady, které opravdu chceš převést.' },
          { title: 'Kontakty', text: 'Stejným tlačítkem Export stáhneš seznam z Adresáře. Na ceníku iDokladu je u častých otázek ještě druhá cesta: v adresáři zvolit Kontakty a Tisk, vybrat formát a uložit soubor do počítače.' },
          { title: 'ISDOC, pokud ho máš', text: 'Stránka iDokladu o dokladech pro účetní uvádí, že program umí exportovat i do ISDOC. Konkrétní kliknutí pro stažení vydané faktury v ISDOC v té nápovědě není. Pokud ho iDoklad u dokladu nebo v exportu nabídne, nahraj soubor .isdoc nebo .isdocx — položky se z něj načtou kompletně.' },
          { title: 'Nahrání do Fakturo', text: 'Po [registraci](/sign-up) otevři Převod dat, nahraj soubory a zkontroluj přiřazení sloupců u CSV. Když se soubor nepodaří přečíst, můžeš ho z téže stránky poslat a převod uděláme zdarma.' },
        ],
      },
      {
        h2: 'Tarify iDokladu a Fakturo',
        paragraphs: [
          `Fakturo: plán Zdarma za ${PRICES.free.monthly} Kč, neomezené faktury až pro 5 klientů, bez karty. Start ${PRICES.start.monthly} Kč měsíčně, při roční platbě ${PRICES.start.annual} Kč měsíčně, ceny jsou konečné.`,
          'iDoklad, ceník otevřený 24. 11. 2026: tarif Zdarma za 0 Kč, adresář s 5 kontakty, 1 uživatel a mobilní aplikace. U tarifu Základní jsou v přehledu částky 187, 220 a 240 Kč/měsíc. Na stejné stránce je u objednávky volba délky předplatného na měsíc, 3 měsíce nebo rok. Hlavní přehled v načteném textu výslovně neoznačil, které z těchto částek jsou s DPH a které bez DPH. Automatické párování plateb je u tarifu Oblíbený. 60denní vyzkoušení Prémiového předplatného je něco jiného než trvalý tarif Zdarma. Před rozhodnutím otevři aktuální [ceník iDokladu](https://www.idoklad.cz/cenik).',
        ],
      },
    ],
    faq: [
      ['Půjde z CSV rozpis položek faktury?', 'Obvykle ne. Seznam faktur z CSV ve Fakturu založí doklad s jednou souhrnnou položkou. Rozpis řádků zůstane, když nahraješ ISDOC, nebo když údaje z PDF doplníš ručně.'],
      ['Umíte iDoklad napojit napořád?', 'Ne. Jde o jednorázový převod souborů, ne o průběžnou synchronizaci.'],
      ['Stačí mi účet zdarma?', 'Pokud máš do 5 různých klientů, ano. Víc klientů, cizí měny a účetní exporty jsou od plánu Start. Podrobnosti jsou v ceníku.'],
    ],
    howTo: {
      name: 'Jak převést faktury z iDokladu do Fakturo',
      description: 'Stažení seznamů z iDokladu a nahrání do Fakturo.',
      steps: [
        { name: 'Export faktur', text: 'V iDokladu otevři Prodej → Faktury vydané a tlačítkem Export stáhni CSV nebo Excel.' },
        { name: 'Export kontaktů', text: 'Stejným způsobem stáhni seznam z Adresáře, případně přes Kontakty a Tisk, jak uvádí ceník iDokladu.' },
        { name: 'Nahrání', text: 'Po registraci ve Fakturu otevři Převod dat, nahraj soubory a potvrď náhled.' },
      ],
    },
    sources: [FAKTURO_FUNKCE, IDOKLAD_PRICING, IDOKLAD_OVLADANI, IDOKLAD_UCETNI],
    ctaTitle: 'Začít převod z iDokladu',
    ctaText: 'Založ si účet zdarma a v Převodu dat nahraj CSV nebo ISDOC z iDokladu. Kartu zadávat nemusíš.',
    related: [
      { href: '/alternativa-k-fakturoidu', label: 'Alternativa k Fakturoidu' },
      { href: '/prechod-z-money-s3', label: 'Přechod z Money S3' },
      { href: COMPARE_HREF, label: 'Srovnání fakturačních programů' },
      { href: '/export-faktur-do-pohody', label: 'Export do Pohody a ISDOC' },
    ],
  },

  '/prechod-z-money-s3': {
    slug: '/prechod-z-money-s3',
    title: 'Přechod z Money S3: import faktur do Fakturo',
    description:
      'Jak z Money S3 vyexportovat vystavené faktury do ISDOC a nahrát je do Fakturo. Postup podle oficiální příručky Money S3 verze 26.950.',
    h1: 'Přechod z Money S3',
    intro:
      'Money S3 je účetní program, ze kterého můžeš do Fakturo přenést vystavené faktury ve formátu ISDOC. Hodí se to, když chceš fakturovat ve Fakturu a účetní dál pracuje v Money, nebo když fakturaci z Money odděluješ. Není to náhrada za podvojné účetnictví v Money S3 a není to obousměrné napojení.',
    sections: [
      {
        h2: 'Co se přenese',
        screenshot: 'Náhled importu souborů .isdoc nebo .isdocx z Money S3. Soubor: public/blog/ui/import-money-s3.png. Nevkládat maketu, dokud majitel nepotvrdí aktuálnost.',
        paragraphs: [
          'Fakturo z ISDOC a ISDOCX načte vystavené faktury včetně položek, DPH a údajů o odběrateli. Odběratele z faktur založí do adresáře, pokud je ještě nemáš. Soubory můžou být i v ZIP. Money S3 občas ukládá XML v kódování windows-1250; to Fakturo při čtení zohlední.',
          'Nepřenáší se účetní deník, sklady, banka, interní předkontace ani nastavení agendy. Fakturo z tohoto importu také nevytváří doklady v Money S3. Pokud později potřebuješ doklady z Fakturo vrátit účetní, použij [export do Pohody nebo ISDOC](/export-faktur-do-pohody) — to je jiný směr a bere se od plánu Start.',
        ],
      },
      {
        h2: 'Jak z Money S3 vyexportovat ISDOC',
        paragraphs: [
          'Postup je z oficiální příručky Seyfor *Pracujeme s Money S3*, verze 26.950, kapitola 5.1.6 ISDOC export (strana 425). Příručka je na [money.cz](https://money.cz/wp-content/uploads/2025/05/pracujeme_s_money_s3.pdf). V jiné verzi programu se názvy můžou lišit.',
        ],
        steps: [
          { title: 'Otevři vystavené faktury', text: 'V Money S3 jdi na Obchod → Prodej → Vystavené faktury.' },
          { title: 'Označ doklady', text: 'Exportuje se faktura pod kurzorem, nebo všechny označené faktury. Stornované, stornující a smazané faktury podle příručky exportovat nelze, protože je XML přenosy nepodporují.' },
          { title: 'Spusť ISDOC export', text: 'Tlačítkem ISDOC export otevřeš průvodce. Nastav složku pro výstupní soubor. Když k dokladu přidáš přílohy, vznikne soubor ISDOCX (ISDOC plus přílohy, třeba PDF).' },
          { title: 'Dokonči a nahraj', text: 'Po dokončení průvodce nahraj vzniklé soubory .isdoc, .isdocx nebo ZIP do Fakturo v sekci Převod dat. Po [registraci](/sign-up) zkontroluješ náhled a převod potvrdíš. Když se soubor nepodaří přečíst, můžeš ho poslat a převod uděláme zdarma.' },
        ],
      },
      {
        h2: 'Kdy tenhle převod dává smysl',
        paragraphs: [
          'Fakturo je fakturační služba v prohlížeči, ne plné účetnictví. Po převodu můžeš vystavovat další faktury ve Fakturu, posílat je e-mailem a na doklad dávat [QR platbu](/qr-platba-na-fakture). Účetní podklady z Fakturo zase stáhneš ve formátu, který umí načíst účetní program, včetně ISDOC.',
          'iDoklad lze s Money S3 propojit — to řeší iDoklad a Seyfor, ne Fakturo. Pokud odcházíš z iDokladu a zároveň používáš Money S3, můžeš faktury z iDokladu převést podle stránky [přechod z iDokladu](/prechod-z-idokladu) a z Money S3 zvlášť stáhnout ISDOC vystavených faktur, které v iDokladu nemáš.',
        ],
      },
    ],
    faq: [
      ['Nahraje se do Fakturo celá agenda Money S3?', 'Ne. Načteme vystavené faktury a z nich klienty. Účetní deník, sklady a banka se nepřenášejí.'],
      ['Můžu z Fakturo zase poslat faktury do Money S3?', 'Od plánu Start stáhneš roční balík ISDOC, který většina českých účetních programů, včetně Money, umí načíst. Není to automatické obousměrné napojení. Podrobnosti jsou na stránce o exportu do Pohody a ISDOC.'],
      ['Co když mám jen PDF z Money?', 'PDF můžeš nahrát taky, nejvýš 20 najednou. Údaje z něj je potřeba před uložením zkontrolovat a doplnit. Spolehlivější je ISDOC z průvodce v Money S3.'],
    ],
    howTo: {
      name: 'Jak převést vystavené faktury z Money S3 do Fakturo',
      description: 'Export ISDOC z Money S3 a nahrání do Fakturo.',
      steps: [
        { name: 'Seznam vystavených faktur', text: 'V Money S3 otevři Obchod → Prodej → Vystavené faktury a označ doklady k exportu.' },
        { name: 'ISDOC export', text: 'Tlačítkem ISDOC export spusť průvodce a ulož soubory .isdoc nebo .isdocx.' },
        { name: 'Nahrání do Fakturo', text: 'Po registraci otevři Převod dat, nahraj soubory a potvrď náhled.' },
      ],
    },
    sources: [FAKTURO_FUNKCE, MONEY_ISDOC],
    ctaTitle: 'Přenést faktury z Money S3',
    ctaText: 'Založ si účet zdarma a nahraj soubory ISDOC z průvodce v Money S3. Kartu zadávat nemusíš.',
    related: [
      { href: '/export-faktur-do-pohody', label: 'Export do Pohody a ISDOC' },
      { href: '/prechod-z-idokladu', label: 'Přechod z iDokladu' },
      { href: '/alternativa-k-fakturoidu', label: 'Alternativa k Fakturoidu' },
      { href: ISDOC_BLOG, label: 'Co je elektronická faktura ISDOC' },
    ],
  },

  '/export-faktur-do-pohody': {
    slug: '/export-faktur-do-pohody',
    title: 'Export faktur do Pohody a ISDOC | Fakturo',
    description:
      'Jak ve Fakturu stáhnout roční export do Pohody XML a ISDOC. Od plánu Start, včetně toho, které doklady soubor opravdu obsahuje.',
    h1: 'Export faktur do Pohody a ISDOC',
    intro:
      'Účetní často chce doklady ve formátu, který načte její program, ne jako sadu PDF. Ve Fakturu stáhneš roční export do Pohody XML a do ISDOC, případně UBL. Je to od plánu Start. Tahle stránka popisuje, co soubory opravdu obsahují. Kdy který formát účetní předat, rozebírá článek [jak poslat fakturu účetní](/blog/jak-poslat-fakturu-ucetni). Co je ISDOC a co se chystá u e-fakturace, je v článku [elektronická faktura a ISDOC](/blog/elektronicka-faktura-isdoc).',
    sections: [
      {
        h2: 'Kde export ve Fakturu je',
        screenshot: 'Nastavení, sekce účetních exportů, výběr roku a tlačítka Pohoda XML, ISDOC a UBL. Soubor: public/blog/ui/export-pohoda-isdoc.png. Nevkládat maketu, dokud majitel nepotvrdí aktuálnost.',
        paragraphs: [
          'V přihlášeném účtu otevři nastavení a účetní exporty. Vybereš rok a stáhneš soubor. Stejné stažení má k dispozici i účetní, pokud jí pošleš odkaz jen pro čtení — heslo k účtu jí posílat nemusíš. Odkaz i exporty jsou od plánu Start. V plánu Zdarma zůstává stažení CSV faktur a klientů a PDF jednotlivých dokladů.',
        ],
        steps: [
          { title: 'Domluv formát', text: 'S účetní si potvrď, jestli potřebuje Pohoda XML, ISDOC, nebo UBL, a za který rok.' },
          { title: 'Vyber rok', text: 'V účetních exportech zvol rok. Nabízí se aktuální rok a čtyři předchozí.' },
          { title: 'Stáhni soubor', text: 'Pohoda XML je jeden soubor .xml. ISDOC a UBL se stáhnou jako ZIP se souborem na každou fakturu.' },
          { title: 'Před importem zkontroluj duplicity', text: 'Účetní před načtením ověří, které doklady už v programu má, a nastavení svého programu.' },
        ],
      },
      {
        h2: 'Co je v exportu pro Pohodu',
        paragraphs: [
          'Export pro Pohodu je XML ve formátu dataPack podle schématu Stormware verze 2.0, jeden soubor za zvolený rok. Jsou v něm jen faktury ve stavu uhrazeno. Neuhrazené, po splatnosti, koncepty ani zrušené doklady do tohohle souboru nejdou. Na rozdíl od ISDOC se u Pohody v kódu nefiltruje typ dokladu, berou se uhrazené záznamy daného roku.',
          'U každé faktury je číslo, datum vystavení, datum zdanitelného plnění, splatnost, odběratel a dodavatel včetně IČO a DIČ, IBAN, variabilní symbol, poznámka a položky s množstvím, jednotkou, cenou a sazbou DPH. Sazba 0 % se zapisuje jako none, 12 % jako low, každá jiná nenulová sazba jako high. Platba v hotovosti jde jako cash, ostatní způsoby včetně převodu jako draft. Není to automatické odeslání do Pohody přes internet; soubor účetní načte ve svém programu.',
        ],
      },
      {
        h2: 'Co je v exportu ISDOC a UBL',
        paragraphs: [
          'ISDOC se ve Fakturu skládá ve verzi 6.0.2, jako ZIP souborů .isdoc. Do exportu jdou doklady typů faktura, opravný daňový doklad a daňový doklad k přijaté platbě, ve stavech odesláno, uhrazeno, po splatnosti a zrušeno. Koncepty, nabídky a zálohové faktury v něm nejsou, protože to nejsou daňové doklady tohoto exportu. Faktura v cizí měně se do ISDOC zapíše v této měně. Kurz k datu vystavení Fakturo u odeslané faktury eviduje, do souboru ISDOC ho ale nepřipojuje, takže přepočet na koruny v tomhle exportu není.',
          'UBL je evropský formát (UBL 2.1 / Peppol BIS 3.0) jako ZIP souborů XML. Do UBL jdou jen běžné faktury, ne opravné doklady. Stažení souboru UBL není odeslání přes síť Peppol — tu Fakturo nezprostředkovává.',
          'Účet s českou zemí má v nabídce Pohodu, ISDOC a UBL. Účty v jiných zemích mají UBL, Xero CSV a QuickBooks CSV.',
        ],
      },
      {
        h2: 'Co export nedělá',
        paragraphs: [
          'Neodesílá doklady sám do účetního programu ani do datové schránky. Neexportuje výdaje (ty mají samostatné CSV od placeného plánu). Nepřenáší interní předkontaci, čísla účtů z účetní osnovy ani sklad. Pokud účetní pracuje v Money S3, obvykle stačí ISDOC; směr z Money S3 do Fakturo je popsaný na stránce [přechod z Money S3](/prechod-z-money-s3).',
        ],
      },
    ],
    faq: [
      ['Jsou účetní exporty v plánu zdarma?', 'Ne. Pohoda XML, ISDOC, UBL a odkaz pro účetní jsou od plánu Start. CSV faktur a klientů a PDF jednotlivé faktury stáhneš i ve Zdarma.'],
      ['Proč v exportu pro Pohodu nevidím neuhrazené faktury?', 'Soubor pro Pohodu z Fakturo obsahuje jen faktury ve stavu uhrazeno za zvolený rok. Pro širší výběr stavů použij ISDOC, nebo CSV.'],
      ['Je stažení UBL totéž co odeslání přes Peppol?', 'Ne. UBL je datový formát. Doručení přes síť Peppol Fakturo neprovádí.'],
    ],
    howTo: {
      name: 'Jak ve Fakturu stáhnout export pro Pohodu nebo ISDOC',
      description: 'Roční stažení účetního exportu z nastavení Fakturo.',
      steps: [
        { name: 'Ověř plán', text: 'Exporty pro Pohodu, ISDOC a UBL jsou od plánu Start.' },
        { name: 'Vyber rok a formát', text: 'V účetních exportech zvol rok a stáhni Pohoda XML, ISDOC nebo UBL.' },
        { name: 'Předání účetní', text: 'Soubor předej domluvenou cestou, nebo účetní nech stáhnout přes odkaz jen pro čtení.' },
      ],
    },
    sources: [FAKTURO_FUNKCE, FAKTURO_PRICING],
    ctaTitle: 'Vyzkoušet Fakturo a exportovat účetní',
    ctaText: `Plán Zdarma stačí na faktury až pro 5 klientů. Export do Pohody a ISDOC přidává Start za ${PRICES.start.monthly} Kč měsíčně, při roční platbě ${PRICES.start.annual} Kč měsíčně.`,
    related: [
      { href: UCETNI_BLOG, label: 'Jak poslat fakturu účetní' },
      { href: ISDOC_BLOG, label: 'Elektronická faktura a ISDOC' },
      { href: '/alternativa-k-fakturoidu', label: 'Alternativa k Fakturoidu' },
      { href: '/prechod-z-money-s3', label: 'Přechod z Money S3' },
    ],
  },

  '/qr-platba-na-fakture': {
    slug: '/qr-platba-na-fakture',
    title: 'QR platba na faktuře ve Fakturu',
    description:
      'Jak Fakturo dá na PDF faktury QR platbu ve formátu SPD 1.0. Stačí vyplněný IBAN, je to i v plánu zdarma. Výklad formátu je v článku na blogu.',
    h1: 'QR platba na faktuře ve Fakturu',
    intro:
      'Tahle stránka popisuje, co přesně umí Fakturo s QR platbou na dokladu; obecný výklad formátu je v článku [QR platba na faktuře](/blog/qr-platba-na-fakture) a samostatný kód bez faktury sestavíš v [generátoru QR platby](/generator-qr-platby). Když má faktura vyplněný IBAN, Fakturo na PDF samo doplní QR kód platby. Klient ho naskenuje v bankovní aplikaci a potvrdí příkaz, aniž by přepisoval účet, částku a variabilní symbol.',
    sections: [
      {
        h2: 'Kdy se kód na doklad dostane',
        screenshot: 'Ukázka PDF faktury s QR platbou v patičce, jen fiktivní údaje. Soubor: public/blog/ui/faktura-pdf-qr.png. Nevkládat maketu, dokud majitel nepotvrdí aktuálnost.',
        paragraphs: [
          'QR platba je ve Fakturu součástí plánu Zdarma, stejně jako stažení PDF a odeslání e-mailem. Žádný kód nekreslíš ani negeneruješ ve zvláštním nástroji. Podmínky jsou dvě: vyplněný IBAN dodavatele a měna faktury CZK nebo EUR u účtu s českou zemí dodavatele.',
          'Bez IBANu se kód na doklad nedá. Fakturo v takovém případě PDF vystaví, jen bez QR. Stejně tak se kód neudělá, když je faktura v jiné měně než CZK a EUR, nebo když země dodavatele QR platbu tohoto typu nepoužívá. U eurových faktur z některých zemí EU Fakturo místo české QR platby připraví evropský SEPA QR (EPC). Tohle se týká zahraničních profilů, ne běžné české faktury v korunách.',
        ],
      },
      {
        h2: 'Co je v kódu zapsané',
        paragraphs: [
          'Česká QR platba se ve Fakturu skládá ve formátu SPD 1.0, který vydala Česká bankovní asociace. Specifikace je na [qr-platba.cz](https://qr-platba.cz/pro-vyvojare/specifikace-formatu/). Řetězec začíná SPD*1.0* a obsahuje číslo účtu v IBANu (ACC), částku (AM), měnu (CC), variabilní symbol (X-VS) a zprávu pro příjemce ve tvaru „Faktura“ a číslo dokladu (MSG).',
          'Částka v kódu je celková částka faktury, měna je měna dokladu. Variabilní symbol se vezme z pole na faktuře, a pokud není vyplněný, zůstane ve formátu prázdný — proto ho raději vyplň, nejčastěji číslem faktury. Podrobněji o symbolu píšeme v článku [variabilní symbol](/blog/variabilni-symbol).',
          'Některé texty o platbách formát označují také jako SPAYD. V kódu na faktuře z Fakturo je konkrétně SPD 1.0, jak ho popisuje specifikace QR platby.',
        ],
      },
      {
        h2: 'Jak to použiješ',
        steps: [
          { title: 'Vyplň účet', text: 'V profilu dodavatele nebo přímo na faktuře zadej IBAN. Bez něj kód nevznikne.' },
          { title: 'Zkontroluj částku a symbol', text: 'Částka v kódu se bere z celkové částky dokladu. Variabilní symbol by měl být jedinečný, ať platbu poznáš ve výpisu.' },
          { title: 'Stáhni PDF nebo pošli odkaz', text: 'Kód je na PDF. Když fakturu pošleš e-mailem, klient má v příloze totéž PDF a může použít i odkaz na veřejnou fakturu.' },
        ],
        paragraphs: [
          'Jednorázové PDF s QR platbou stáhneš i bez účtu v [generátoru faktury zdarma](/faktura-online-zdarma), opět jen s vyplněným IBANem. Když potřebuješ jen kód bez dokladu, použij [generátor QR platby](/generator-qr-platby). Pokud fakturuješ opakovaně, vyplatí se [účet zdarma](/sign-up): IBAN se uloží a na další doklady se doplní sám.',
        ],
      },
      {
        h2: 'Co QR platba ve Fakturu neřeší',
        paragraphs: [
          'Fakturo negeneruje samostatný platební kód mimo fakturu a neověřuje, zda konkrétní bankovní aplikace kód v danou chvíli načte. Standard počítá s aplikacemi českých bank, výsledek na straně klienta ale závisí na jeho bance. Fakturo také samo neoznačí fakturu jako uhrazenou ve chvíli, kdy klient kód naskenuje. Úhradu spáruješ z nahraného výpisu, nebo ji označíš ručně.',
        ],
      },
    ],
    faq: [
      ['Je QR platba ve Fakturu zdarma?', 'Ano. Je v plánu Zdarma i v jednorázovém generátoru bez registrace, pokud vyplníš IBAN.'],
      ['Proč na mé faktuře QR kód není?', 'Nejčastěji chybí IBAN. Kód se také nedělá u měny jiné než CZK a EUR, nebo u dodavatele ze země, která českou QR platbu nepoužívá.'],
      ['Je to stejné jako platební brána?', 'Ne. Klient platí běžným převodem z vlastní banky. Fakturo na fakturu nedává platební bránu typu GoPay nebo PayPal.'],
    ],
    howTo: {
      name: 'Jak mít na faktuře ve Fakturu QR platbu',
      description: 'Vyplnění IBANu a stažení PDF s QR platbou ve formátu SPD 1.0.',
      steps: [
        { name: 'IBAN', text: 'Vyplň IBAN dodavatele v profilu nebo na faktuře.' },
        { name: 'Kontrola', text: 'Zkontroluj celkovou částku, měnu a variabilní symbol.' },
        { name: 'PDF', text: 'Stáhni PDF nebo ho pošli klientovi. Kód je na dokladu, nic dalšího se negeneruje.' },
      ],
    },
    sources: [FAKTURO_FUNKCE, QR_SPEC],
    ctaTitle: 'Vystavit fakturu s QR platbou',
    ctaText: 'V generátoru stačí vyplnit IBAN a stáhnout PDF, i bez registrace. Účet zdarma si IBAN pamatuje na další faktury.',
    ctaPrimary: { href: '/faktura-online-zdarma', label: 'Vystavit fakturu zdarma' },
    ctaSecondary: { href: '/sign-up', label: 'Založit účet zdarma' },
    related: [
      { href: QR_BLOG, label: 'Jak QR platba funguje' },
      { href: '/generator-qr-platby', label: 'Generátor QR platby' },
      { href: '/faktura-online-zdarma', label: 'Faktura online zdarma' },
      { href: '/blog/variabilni-symbol', label: 'Variabilní symbol' },
      { href: '/alternativa-k-fakturoidu', label: 'Alternativa k Fakturoidu' },
    ],
  },
}

export function getPrechodPage(slug: string): GuidePage | undefined {
  if ((PRECHOD_PATHS as readonly string[]).includes(slug)) {
    return PRECHOD_PAGES[slug as (typeof PRECHOD_PATHS)[number]]
  }
  return undefined
}
