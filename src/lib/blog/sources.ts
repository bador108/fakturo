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
  detail: 'Historie sazeb: 3,50 % od 9. května 2025 a 3,75 % od 19. června 2026; podklad pro obě pololetí roku 2026.',
  checked: '2026-10-22',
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

export const FAKTUROID_PRICING: ArticleSource = {
  title: 'Fakturoid: oficiální ceník',
  url: 'https://www.fakturoid.cz/cenik',
  detail: 'Tarif Zdarma: neomezeně faktur nejvýše pěti různým odběratelům; QR faktura a mobilní aplikace. Podmínky dalších funkcí závisejí na tarifu.',
  checked: '2026-10-22',
}

export const IDOKLAD_PRICING: ArticleSource = {
  title: 'iDoklad: oficiální ceník',
  url: 'https://www.idoklad.cz/cenik',
  detail: 'Tarif Zdarma pro pět kontaktů je odlišný od 60denního vyzkoušení Prémiového předplatného. Ceník placených plánů uvádí ceny bez DPH.',
  checked: '2026-10-22',
}
