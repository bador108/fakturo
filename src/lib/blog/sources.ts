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
