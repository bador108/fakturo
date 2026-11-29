import type { ArticleSource } from './types'

// Odkazy na předpisy; samy o sobě nedokládají odbornou revizi článku.
export const VAT_ACT: ArticleSource = {
  title: 'Zákon č. 235/2004 Sb., o dani z přidané hodnoty',
  url: 'https://www.e-sbirka.cz/sb/2004/235',
  detail: '§ 28–30a: vystavování a náležitosti daňových dokladů. § 35: uchovávání dokladů.',
}
export const ACCOUNTING_ACT: ArticleSource = {
  title: 'Zákon č. 563/1991 Sb., o účetnictví',
  url: 'https://www.e-sbirka.cz/sb/1991/563',
  detail: '§ 11: náležitosti účetního dokladu. § 31: úschova účetních záznamů.',
}
export const CIVIL_CODE: ArticleSource = {
  title: 'Zákon č. 89/2012 Sb., občanský zákoník',
  url: 'https://www.e-sbirka.cz/sb/2012/89',
  detail: '§ 435: identifikační údaje podnikatele na obchodních listinách.',
}
export const VAT_REGISTRATION: ArticleSource = {
  ...VAT_ACT,
  detail: '§ 4a: obrat v tuzemsku. § 6: vznik plátcovství. § 94: registrace plátce.',
}
export const VAT_RATES: ArticleSource = {
  ...VAT_ACT,
  detail: '§ 36–37: základ a výpočet daně. § 47 a přílohy: sazby daně.',
}
export const TAX_RECORDS: ArticleSource = {
  title: 'Zákon č. 586/1992 Sb., o daních z příjmů',
  url: 'https://www.e-sbirka.cz/sb/1992/586',
  detail: '§ 7b: daňová evidence a její uchovávání.',
}
export const TAX_ASSESSMENT: ArticleSource = {
  title: 'Zákon č. 280/2009 Sb., daňový řád',
  url: 'https://www.e-sbirka.cz/sb/2009/280',
  detail: '§ 148: lhůta pro stanovení daně a důvody jejího prodloužení.',
}

export const VAT_ADVANCES: ArticleSource = {
  ...VAT_ACT,
  detail: '§ 20a: vznik povinnosti přiznat daň z přijaté úplaty. § 28–29: vystavení a náležitosti dokladu. § 37a: základ a výše daně při vyúčtování.',
}
export const VAT_WITHOUT_TAX: ArticleSource = {
  ...VAT_ACT,
  detail: '§ 9: základní pravidlo místa plnění u služeb a navazující výjimky. § 29: údaje na dokladu. § 51 a násl., § 63 a násl.: osvobození. § 92a a násl.: tuzemské přenesení daňové povinnosti.',
}

export const FLAT_TAX_2026: ArticleSource = {
  title: 'Finanční správa: informace k paušálnímu režimu 2025 a 2026',
  url: 'https://financnisprava.gov.cz/cs/dane/dane/dan-z-prijmu/pausalni-dan/informace-k-institutu-pausalni-dane-pro-rok-2025',
  detail: 'Částky pro rok 2026, snížení prvního pásma od července se zpětnou účinností a postup při překročení zvoleného pásma.',
  checked: '2026-10-22',
}

export const FLAT_TAX_ENTRY: ArticleSource = {
  title: 'Finanční správa: paušální daň 2026 — podmínky a termíny',
  url: 'https://financnisprava.gov.cz/cs/financni-sprava/media-a-verejnost/tiskove-zpravy-gfr/tiskove-zpravy-2025/pausalni-dan-2026-novinky-terminy',
  detail: 'Podmínky vstupu, lhůta v lednu 2026 a splatnost záloh. Původní částku prvního pásma v této zprávě později změnila červencová úprava.',
  checked: '2026-10-22',
}

export const LATE_PAYMENT_RULES: ArticleSource = {
  ...CIVIL_CODE,
  detail: '§ 1957: splnění peněžitého dluhu. § 1963–1965: splatnost při dodání zboží či služby mezi podnikateli a veřejnému zadavateli. § 1970: úrok z prodlení.',
}

export const LATE_PAYMENT_INTEREST: ArticleSource = {
  title: 'Česká národní banka: výpočet úroků z prodlení',
  url: 'https://www.cnb.cz/cs/casto-kladene-dotazy/Vypocet-uroku-z-prodleni/',
  detail: 'Pro současnou úpravu se použije 2T repo sazba k prvnímu dni pololetí, v němž prodlení začalo, zvýšená o 8 procentních bodů.',
  checked: '2026-10-22',
}

export const REPO_RATE_HISTORY: ArticleSource = {
  title: 'Česká národní banka: historie dvoutýdenní repo sazby',
  url: 'https://www.cnb.cz/cs/casto-kladene-dotazy/Jak-se-vyvijela-dvoutydenni-repo-sazba-CNB/',
  detail: 'Historie sazeb: 3,50 % od 9. května 2025, 3,75 % od 19. června 2026 a 4,00 % od 6. listopadu 2026. Pro úrok z prodlení ve 2. pololetí 2026 rozhoduje sazba k 1. 7. 2026 (3,75 %). Zvýšení z listopadu 2026 začaté prodlení v roce 2026 nemění.',
  checked: '2026-11-29',
}

export const LATE_PAYMENT_DECREE: ArticleSource = {
  title: 'Nařízení vlády č. 351/2013 Sb.',
  url: 'https://www.e-sbirka.cz/sb/2013/351',
  detail: '§ 2: výše zákonného úroku z prodlení. § 3: minimální náklady spojené s uplatněním pohledávky ve vymezených obchodních vztazích.',
}

export const INVOICE_IDENTIFICATION: ArticleSource = {
  title: 'Finanční správa: identifikace odběratelů na účetních a daňových dokladech',
  url: 'https://app.fs.gov.cz/dotazy-verejnosti/dotaz/zadost-o-metodicke-stanovisko-k-rozsahu-identifikacnich-udaju-odberatelu-na-ucetnich-dokladech-4929',
  detail: 'Rozdíl mezi účetním a daňovým dokladem, identifikace zákazníka a dostatečně konkrétní popis plnění; zjednodušené doklady do 10 000 Kč.',
  checked: '2026-10-22',
}

export const CROSS_BORDER_VAT: ArticleSource = {
  title: 'Evropská komise: přeshraniční DPH',
  url: 'https://europa.eu/youreurope/business/finance-and-tax/vat/cross-border-vat/index_en.htm',
  detail: 'Rozlišuje služby a zboží, podnikatele a spotřebitele, země EU a třetí země; upozorňuje na výjimky z obecných pravidel.',
  checked: '2026-10-22',
}

export const IDENTIFIED_PERSON_ADVANCES: ArticleSource = {
  title: 'Finanční správa: změny DPH od 1. ledna 2025',
  url: 'https://financnisprava.gov.cz/assets/cs/prilohy/d-seznam-dani/82973_Souhrnna-informace-k-novele-DPH-2025.pdf',
  detail: 'Oddíl 4 (strany 3–4): vznik identifikované osoby také z dostatečně určité zálohy na službu do jiného členského státu; souhrnné hlášení.',
  checked: '2026-10-22',
}

export const VAT_IDENTIFICATION_DEADLINE: ArticleSource = {
  title: 'Portál veřejné správy: registrace k DPH',
  url: 'https://portal.gov.cz/sluzby-vs/registrace-k-dani-z-pridane-hodnoty-S20049',
  detail: 'Přihláška k registraci identifikované osoby do 15 dnů ode dne vzniku tohoto postavení.',
  checked: '2026-10-22',
}

export const VIES_CHECK: ArticleSource = {
  title: 'Evropská komise: ověření DIČ v systému VIES',
  url: 'https://europa.eu/youreurope/business/finance-and-tax/vat/check-vat-number-vies/index_cs.htm',
  detail: 'Význam platného a neplatného výsledku, ověření u národních úřadů a uchování výsledku kontroly.',
  checked: '2026-10-22',
}

export const FAKTURO_PRICING: ArticleSource = {
  title: 'Fakturo: ceník',
  url: 'https://fakturo.online/cenik',
  detail: 'Vlastní ceny a rozsah plánů ze společné konfigurace produktu. Provozovatel není plátce DPH, uvedené ceny jsou konečné. Zdarma: neomezené faktury až pro 5 klientů. Start 99 Kč měsíčně, při roční platbě 79 Kč měsíčně.',
  checked: '2026-11-16',
}

export const FAKTUROID_PRICING: ArticleSource = {
  title: 'Fakturoid: oficiální ceník',
  url: 'https://www.fakturoid.cz/cenik',
  detail: 'Ceník otevřený 24. 11. 2026: tarif Zdarma 0 Kč, neomezené faktury až pro 5 odběratelů. U Zdarma ceník uvádí profi fakturu s QR kódem, mobilní aplikaci pro iOS i Android a 1 500 API požadavků měsíčně. Automatické párování plateb je u tarifu Na každý den. U tarifu Na lehko jsou v HTML částky 151, 182, 164, 199, 82 a 99 Kč; výklad měsíčně 164 Kč bez DPH / 199 Kč s DPH a při roční platbě 151 / 182 se s tím shoduje. Částky 82 a 99 Kč jsou na stejné stránce vedle nabídky 50 % slevy pro IČO mladší 12 měsíců — přepínač jsme znovu neklikli, jako běžnou cenu je v textu neuvádíme. Časově omezené vyzkoušení (30 dní / měsíc zdarma) není totéž co trvalý tarif Zdarma.',
  checked: '2026-11-24',
}

export const IDOKLAD_PRICING: ArticleSource = {
  title: 'iDoklad: oficiální ceník',
  url: 'https://www.idoklad.cz/cenik',
  detail: 'Tarif Zdarma: adresář s 5 kontakty, 1 uživatel, mobilní aplikace. Ceny placených plánů jsou bez DPH. Základní při měsíční platbě 240 Kč, při roční 187 Kč/měsíc. Automatické párování plateb je u tarifu Oblíbený. 60denní vyzkoušení Prémiového předplatného je odlišné od trvalého tarifu Zdarma. Našeptávač z ARESu je v podrobném srovnání na ceníku.',
  checked: '2026-11-16',
}

export const VYFAKTURUJ_PRICING: ArticleSource = {
  title: 'Vyfakturuj.cz: oficiální ceník',
  url: 'https://www.vyfakturuj.cz/cenik/',
  detail: 'Tarif Zdarma: adresář s 5 kontakty. Mini byl 16. 11. 2026 na ceníku zobrazen jako 175 Kč/měsíc; ceník přepíná měsíční a roční platbu a zobrazení s DPH / bez DPH, výchozí zobrazení bylo bez DPH. Ceník uvádí načtení údajů podle IČO, QR kód, fakturu v ISDOC a mobilní aplikaci pro Android a iOS. Párování s bankovním účtem je u tarifu Mini.',
  checked: '2026-11-16',
}

export const SUPERFAKTURA_PRICING: ArticleSource = {
  title: 'SuperFaktura.cz: oficiální ceník',
  url: 'https://www.superfaktura.cz/cenik/',
  detail: 'Uvedené ceny jsou bez DPH. Zadarmo balík: 0 Kč, maximálně 5 kontaktů, mobilní aplikace. Základní balík byl 16. 11. 2026 zobrazen jako 129 Kč/měsíc se slevou 480 Kč (ceník přepíná délku platby). Automatické párování plateb je od Základního balíku. ARES, QR a ISDOC ceník výslovně neuvádí.',
  checked: '2026-11-16',
}

export const MPOHODA_PRICING: ArticleSource = {
  title: 'mPohoda: oficiální ceník',
  url: 'https://www.mpohoda.cz/cenik/',
  detail: 'Verze Start zdarma do vyčerpání limitů: 5 kontaktů, 100 vydaných faktur, web i mobilní aplikace. Basic 1 990 Kč/rok, na ceníku zobrazeno také jako 166 Kč/měsíc. Fakturace na ceníku zmiňuje napojení na ARES. Ceník u Basic neuvádí, zda je částka s DPH, nebo bez DPH.',
  checked: '2026-11-16',
}

export const TAXORIO_PRICING: ArticleSource = {
  title: 'Taxorio: oficiální ceník',
  url: 'https://www.taxorio.cz/cenik',
  detail: 'FREE: neomezené faktury pro 5 klientů, QR platba, ARES. PRO 69 Kč měsíčně bez DPH (83,49 Kč s DPH); při roční platbě 690 Kč bez DPH. Párování plateb z banky a export do Pohody / Money S3 jsou v PRO. ISDOC ceník výslovně neuvádí.',
  checked: '2026-11-16',
}

export const FAKTURYON_PRICING: ArticleSource = {
  title: 'Fakturyon: oficiální web a ceník',
  url: 'https://www.fakturyon.cz/',
  detail: 'Jeden tarif: 70 Kč s DPH měsíčně, při roční platbě 60 Kč s DPH / měsíc (720 Kč za rok). 30 dní zdarma bez platební karty; trvalý bezplatný tarif pro vystavování faktur web neuvádí. Web uvádí ARES, QR platby, export do ISDOC, párování plateb z banky a mobilní aplikaci iOS i Android.',
  checked: '2026-11-16',
}

export const ARES_REGISTER: ArticleSource = {
  title: 'Administrativní registr ekonomických subjektů (ARES)',
  url: 'https://ares.gov.cz/',
  detail: 'Veřejný registr údajů o ekonomických subjektech. Nástroj čte název, sídlo, DIČ a právní formu podle IČO.',
  checked: '2026-11-24',
}

export const QR_PLATBA_STANDARD: ArticleSource = {
  title: 'Česká bankovní asociace: standard QR Platba (SPAYD)',
  url: 'https://qr-platba.cz/',
  detail: 'Formát QR kódu pro tuzemskou platbu: účet v IBAN, částka, měna, variabilní symbol, zpráva a datum splatnosti.',
  checked: '2026-11-24',
}
