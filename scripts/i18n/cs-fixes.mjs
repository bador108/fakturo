// Jazyková korektura cs.json: pády, hovorové tvary, anglicismy, nepravdivá tvrzení a jednotné tykání v appce.
// E-maily a upomínky pro klienty (invoiceDoc, reminders) zůstávají vykané.
import { readFileSync, writeFileSync } from 'node:fs'

const file = 'src/i18n/messages/cs.json'
const m = JSON.parse(readFileSync(file, 'utf8'))

const FIX = {
  // Web
  'home.featuresTitle': 'Méně klikání a víc času na práci',
  'home.highlights.2.text': 'Opakující se faktury a upomínky odejdou samy, přesně podle rozvrhu, který si jednou nastavíš.',
  'home.rowSpeedText': 'Šablony, doplnění firmy podle IČO a našeptávání klientů i sazeb. Co fakturuješ nejčastěji, máš po ruce jako první.',
  'home.grid.1.text': 'CZK, EUR a USD s aktuálním kurzem ČNB. Sazby DPH 0, 12 i 21 %.',
  'home.grid.2.title': 'Faktury do EU',
  'home.grid.2.text': 'Přenesená daňová povinnost (reverse charge) a faktury v cizí měně. S DPH i bez.',
  'home.faq.2.a': 'Ano. Faktury pro plátce i neplátce DPH, přenesená daňová povinnost a všechny povinné náležitosti. Vše, co OSVČ v Česku potřebuje.',
  'home.faq.7.a': 'Ano. Faktury v eurech i dolarech, přenesená daňová povinnost pro odběratele z EU a faktury v deseti jazycích.',
  'home.useCases.0.text': 'Fakturuješ klientům za hodiny nebo hotové dodávky. Šablona položek a opakující se faktura na měsíční retainer ti ušetří opakované vyplňování.',
  'home.useCases.2.text': 'Vystavíš fakturu z mobilu hned u zákazníka a klient zaplatí přes QR kód v bankovní appce. Žádné papírování večer doma.',
  'home.trustB': 'A kdyby ti to nesedlo: tvoje data jsou tvoje. Export do PDF i CSV kdykoliv, jedním kliknutím. Nic tě nedrží.',
  'home.pricingText': 'Začni zdarma a plať, až appku opravdu začneš využívat.',
  'plans.start.description': 'Pro každého, kdo fakturuje pravidelně. Neomezené faktury a klienti, cizí měny, cenové nabídky a výdaje s přehledem cashflow — víš přesně, na čem jsi.',
  'plans.pro.description': 'Fakturace na autopilota. Pravidelné faktury se vystaví samy, upomínky klientům odejdou samy a účetní dostane export do Pohody. Appka pracuje za tebe.',
  'featuresPage.groups.0.items.0': 'Doplnění firmy z ARESu podle IČO',
  'featuresPage.groups.0.items.1': 'Našeptávání klientů a položek z adresáře',
  'featuresPage.groups.0.items.3': 'Automatický výpočet DPH (0 %, 12 %, 21 %)',
  'featuresPage.groups.1.items.1': 'Doplnění údajů z ARESu podle IČO',
  'featuresPage.groups.1.items.2': 'Historie faktur u každého klienta',
  'featuresPage.groups.1.items.3': 'Rychlý výběr klienta přímo ve faktuře',
  'featuresPage.groups.1.items.4': 'Export klientů do CSV',
  'featuresPage.groups.2.items.0': 'Odkaz na fakturu, kde klient rovnou zaplatí',
  'featuresPage.groups.2.items.4': 'Export faktur a výdajů do CSV, faktury i v PDF',
  'featuresPage.groups.3.items.0': 'Faktury v PDF ke stažení',
  'featuresPage.groups.3.items.1': 'Export do Pohody (XML)',
  'featuresPage.groups.3.items.3': 'Faktury pro plátce i neplátce DPH',
  'featuresPage.groups.3.items.4': 'Přenesená daňová povinnost a cizí měny',
  'featuresPage.groups.4.items.2': 'Přidání na plochu telefonu jako aplikace',
  'featuresPage.groups.4.items.3': 'Funguje na iOS i Androidu',
  'recurringPage.canTitle': 'Pravidelné fakturace ve Fakturu',
  'recurringPage.capabilities.1': 'Automatické odeslání faktury e-mailem',
  'recurringPage.capabilities.4': 'Faktury v CZK, EUR i USD',
  'recurringPage.capabilities.6': 'Pozastavení nebo zrušení kdykoliv jedním kliknutím',
  'recurringPage.ctaText': '5 faktur měsíčně zdarma, bez kreditní karty. Pravidelné faktury najdeš v menu aplikace.',
  'aboutPage.principles.2.text': 'IČO, DIČ, DPH, OSVČ — česká realita na prvním místě. Nejde o předělávku zahraniční aplikace, ale o produkt postavený pro českou legislativu.',
  'contactPage.email': 'E-mail',
  'contactPage.sendFailed': 'Zprávu se nepodařilo odeslat. Zkus to prosím znovu.',

  // Společné a přihlášení — tykání jako na webu
  'common.pickDate': 'Vyber datum',
  'common.redirectingStripe': 'Za chvíli tě přesměrujeme do Stripe',
  'auth.genericError': 'Něco se nepovedlo. Zkus to znovu.',
  'auth.unsupportedStep': 'Přihlášení vyžaduje další krok ({status}), který zatím neumíme. Napiš prosím podpoře.',
  'auth.verifyFailed': 'Ověření se nepodařilo dokončit. Zkus to znovu.',
  'auth.resetFailed': 'Heslo se nepodařilo obnovit. Zkus to znovu.',
  'auth.welcomeBack': 'Vítej zpět',
  'auth.signInSubtitle': 'Přihlas se ke svému účtu',
  'auth.noAccount': 'Nemáš účet?',
  'auth.signUpFree': 'Zaregistruj se zdarma',
  'auth.resetSubtitle': 'Pošleme ti ověřovací kód na e-mail',
  'auth.twoFactorUnsupported': 'Tenhle účet používá dvoufázové ověření, které naše přihlášení zatím neumí. Napiš prosím podpoře.',
  'auth.signUpHeading': 'Vytvoř si účet',
  'auth.consent': 'Registrací souhlasíš s <terms>obchodními podmínkami</terms> a bereš na vědomí <privacy>zásady ochrany osobních údajů</privacy>.',
  'auth.haveAccount': 'Už máš účet?',
  'auth.signInLink': 'Přihlas se',
  'auth.verifyCheckCode': 'Ověření se nepodařilo dokončit. Zkontroluj kód.',

  // Appka
  'dashboard.emptyText': 'Vytvoř svou první fakturu',
  'invoiceForm.subtitle': 'Vyplň údaje níže',
  'invoiceForm.copyLinkPrompt': 'Zkopíruj odkaz na fakturu:',
  'invoiceForm.qrHint': 'Naskenuj kód v mobilní bance',
  'invoiceForm.sendFailed': 'Nepodařilo se odeslat. Zkus to znovu.',
  'invoiceForm.duplicateNumber': 'Tohle číslo faktury už používáš. Zkus to prosím znovu.',
  'invoiceForm.saveFailed': 'Fakturu se nepodařilo uložit. Zkus to prosím znovu.',
  'recurringForm.noProfile': 'Nemáš žádný profil dodavatele — vytvoř si ho v Nastavení, ať má faktura odkud vzít tvoje údaje.',
  'recurringForm.errNoProfile': 'Nejdřív si v Nastavení vytvoř profil dodavatele.',
  'recurringForm.errNoClient': 'Vyplň odběratele.',
  'recurringForm.errNoItems': 'Přidej alespoň jednu položku.',
  'recurringList.emptyText': 'Vytvoř šablonu a Fakturo podle ní samo vystaví a odešle fakturu.',
  'itemTemplates.empty': 'Žádné šablony. Přidej si oblíbené položky, ať fakturu vyplníš rychleji.',
  'itemTemplates.emptyShort': 'Žádné šablony. Přidej si oblíbené položky.',
  'password.text': 'Účet je zatím jen přes Google. Nastav si heslo, ať se můžeš přihlásit i bez Google účtu.',
  'password.done': 'Heslo je nastavené. Od teď se můžeš přihlásit i e-mailem a heslem.',
  'cursor.hint': 'Kurzor se mění hned — přejeď myší po stránce a uvidíš.',
  'upgrade.subtitle': 'Zvol plán a způsob platby',
  'bankUpload.intro': 'Vyexportuj výpis z internetového bankovnictví (CSV nebo ABO) a nahraj ho sem. Fakturo najde platby k fakturám a po potvrzení je označí jako zaplacené.',
  'bankUpload.drop': 'Přetáhni výpis sem nebo klikni a vyber soubor',
  'bankUpload.loaded': 'Načteno transakcí: <b>{count}</b>',
  'bankUpload.markedPaid': '{count, plural, one {# faktura označena jako zaplacená} few {# faktury označeny jako zaplacené} other {# faktur označeno jako zaplacené}}.',
  'bankUpload.markPaid': 'Označit {count, plural, one {# fakturu} few {# faktury} other {# faktur}} jako zaplacené',
  'support.types.support.placeholder': 'Popiš problém co nejpodrobněji…',
  'support.types.idea.placeholder': 'Popiš svůj nápad…',
  'support.types.idea.sub': 'Tvůj nápad nás posune dál',
  'support.types.feedback.placeholder': 'Řekni nám, co si myslíš…',
  'support.types.feedback.sub': 'Řekni nám, co si myslíš',
  'support.fillBoth': 'Vyplň předmět i zprávu.',
  'generator.subtitle': 'Vytvoř fakturu bez registrace · PDF ke stažení zdarma',
  'generator.ctaTitle': 'Chceš ukládat faktury a sledovat platby?',
  'expenses.quickText': 'Vlož text z účtenky nebo e-mailu (třeba „Adobe předplatné 599 Kč včera“) a pole doplníme za tebe.',
  'expenses.parseFailed': 'Text se nepodařilo rozpoznat, doplň údaje ručně.',
  'expenses.amountMissing': 'Částku se nepodařilo najít, doplň ji ručně.',
  'expenses.emptyText': 'Eviduj náklady pro přehled i daně',

  // Hlášky API
  'api.contactTooMany': 'Příliš mnoho zpráv, zkus to prosím za chvíli.',
  'api.contactMissing': 'Vyplň prosím všechna pole.',
  'api.tooManyRequests': 'Příliš mnoho požadavků, zkus to prosím za chvíli.',
  'api.tooManyDownloads': 'Příliš mnoho stažení, zkus to prosím za chvíli.',
  'api.recurringMailFailed': 'Pravidelná faktura č. {number} ({client}) byla vystavena, ale automatické odeslání e-mailem selhalo. Odešli ji prosím ručně.',
  'api.limitReached': 'Free plán má limit {limit} faktur za měsíc a ten je vyčerpaný. Přejdi na Start nebo Pro.',
  'api.duplicateNumber': 'Tohle číslo faktury už používáš.',
  'api.noTransactions': 'Z výpisu se nepodařilo načíst žádné transakce. Zkontroluj formát souboru.',
  'api.clientLimit': 'Free plán má limit {limit} klientů. Přejdi na Start nebo Pro.',
}

let changed = 0
for (const [path, value] of Object.entries(FIX)) {
  const keys = path.split('.')
  let o = m
  for (const k of keys.slice(0, -1)) {
    if (o[k] === undefined) throw new Error(`Chybí ${path}`)
    o = o[k]
  }
  const last = keys[keys.length - 1]
  if (o[last] === undefined) throw new Error(`Chybí ${path}`)
  if (o[last] !== value) { o[last] = value; changed++ }
}
writeFileSync(file, JSON.stringify(m, null, 2) + '\n')
console.log(`✓ upraveno ${changed} textů`)
