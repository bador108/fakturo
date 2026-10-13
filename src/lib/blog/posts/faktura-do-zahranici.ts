import type { Post } from '../types'

export const fakturaDoZahranici: Post = {
  slug: 'faktura-do-zahranici',
  title: 'Faktura do zahraničí: do EU, na Slovensko i mimo EU',
  seoTitle: 'Faktura do zahraničí: do EU i mimo EU, reverse charge a vzor – Fakturo',
  description:
    'Jak vystavit fakturu do zahraničí jako plátce i neplátce DPH. Faktura do EU s reverse charge, služby mimo EU, ověření DIČ ve VIES a co napsat na fakturu.',
  category: 'DPH',
  published: '2026-10-13',
  updated: '2026-10-13',
  related: ['prenesena-danova-povinnost', 'faktura-v-eurech', 'kdy-se-stat-platcem-dph'],
  blocks: [
    {
      t: 'p',
      text: 'Fakturuješ klientovi ze Slovenska, Německa nebo USA? Postup závisí na třech věcech: jestli je odběratel firma, nebo soukromá osoba, jestli sídlí v EU a jestli dodáváš službu, nebo zboží. Tenhle článek se věnuje nejčastějšímu případu freelancerů, tedy **službám pro firmy**.',
    },
    { t: 'h2', text: 'Tři otázky, které rozhodují' },
    {
      t: 'ol',
      items: [
        '**Je klient podnikatel?** Firma s DIČ (VAT ID) si DPH ze služby obvykle přizná sama. U soukromé osoby platí jiná pravidla.',
        '**Sídlí v EU, nebo mimo ni?** Uvnitř EU se podává souhrnné hlášení, mimo EU ne.',
        '**Je to služba, nebo zboží?** U zboží rozhoduje, kam fyzicky putuje, a potřebuješ doklad o přepravě.',
      ],
    },
    { t: 'h2', text: 'Služba firmě v EU, když jsi plátce DPH' },
    {
      t: 'p',
      text: 'U většiny služeb pro firmy je místo plnění tam, kde sídlí odběratel. Českou DPH proto neúčtuješ a daň v zemi odběratele přizná on. Tomu se říká **reverse charge**, česky [přenesení daňové povinnosti](/blog/prenesena-danova-povinnost).',
    },
    {
      t: 'ul',
      items: [
        'Ověř DIČ odběratele v systému **VIES** na webu Evropské komise. Neplatné DIČ znamená, že reverse charge použít nemůžeš.',
        'Na fakturu napiš své DIČ i DIČ odběratele.',
        'DPH nevyčísluj a uveď text **„daň odvede zákazník“**, u zahraničního klienta i anglicky „Reverse charge“.',
        'Daňový doklad vystav **do 15. dne měsíce** následujícího po měsíci, kdy jsi službu poskytl.',
        'Plnění uveď v přiznání k DPH a v **souhrnném hlášení**, které se podává do 25. dne následujícího měsíce.',
      ],
    },
    { t: 'h2', text: 'Služba firmě v EU, když jsi neplátce' },
    {
      t: 'p',
      text: 'Tady se dělá nejvíc chyb. Neplátce, který poskytne službu firmě z jiného státu EU, se tím dnem stává **identifikovanou osobou**. Musí se do 15 dnů přihlásit k registraci na finančním úřadu a za měsíce, kdy takovou službu poskytl, podávat souhrnné hlášení.',
    },
    {
      t: 'p',
      text: 'Plátcem DPH se tím nestáváš. Českým klientům dál fakturuješ bez DPH a na faktuře do EU uvedeš své DIČ, DIČ odběratele a poznámku, že daň odvede zákazník. Víc o limitech pro plátce v článku [Kdy se OSVČ musí stát plátcem DPH](/blog/kdy-se-stat-platcem-dph).',
    },
    { t: 'h2', text: 'Služba firmě mimo EU' },
    {
      t: 'p',
      text: 'Fakturuješ firmě v USA, Velké Británii nebo Švýcarsku? Místo plnění je i tady u odběratele, takže fakturuješ **bez české DPH**. Souhrnné hlášení se nepodává a neplátce se identifikovanou osobou nestává. Plátce takové plnění uvede v přiznání k DPH. Na fakturu se hodí poznámka, že plnění nepodléhá české DPH, protože místo plnění je mimo tuzemsko.',
    },
    { t: 'h2', text: 'Když je zákazník soukromá osoba' },
    {
      t: 'p',
      text: 'Pokud odběratel nemá DIČ, reverse charge nepoužiješ. Plátce u většiny služeb účtuje českou DPH, jako by fakturoval doma. Výjimkou jsou například elektronicky poskytované služby, jako je prodej softwaru nebo online kurzů lidem v jiných státech EU. Nad limit 10 000 eur ročně se z nich odvádí DPH podle země zákazníka přes režim OSS. Tady se vyplatí poradit s účetní.',
    },
    { t: 'h2', text: 'Zboží do zahraničí' },
    {
      t: 'p',
      text: 'Plátce, který dodá zboží firmě s platným DIČ v jiném státě EU, fakturuje bez DPH jako **osvobozené dodání do jiného členského státu**. Musí ale doložit, že zboží opravdu odjelo, například přepravním dokladem. Vývoz mimo EU je také osvobozený a dokládá se vývozním dokladem od celníků.',
    },
    { t: 'h2', text: 'V jaké měně a jazyce' },
    {
      t: 'p',
      text: 'Měnu si domluvíš s klientem, nejčastěji eura. Plátce DPH ale musí na daňovém dokladu uvést daň i v korunách, přepočtenou kurzem ČNB. Podrobně to popisuje článek [Faktura v eurech a jiné cizí měně](/blog/faktura-v-eurech). Fakturu můžeš vystavit dvojjazyčně, třeba česky a anglicky, překlady pojmů najdeš v článku [faktura v angličtině](/blog/faktura-anglicky). Finanční úřad si u cizojazyčného dokladu může vyžádat překlad.',
    },
    { t: 'h2', text: 'Co napsat na fakturu do EU' },
    {
      t: 'template',
      title: 'Poznámka na faktuře do EU (služba pro firmu)',
      text: 'Daň odvede zákazník.\nReverse charge – VAT to be accounted for by the recipient (Article 196 of Council Directive 2006/112/EC).',
    },
    {
      t: 'faq',
      items: [
        { q: 'Účtuju DPH na faktuře slovenské firmě?', a: 'Pokud jsi plátce a slovenská firma má platné IČ DPH, tak ne. Fakturuješ bez DPH s poznámkou, že daň odvede zákazník, a podáš souhrnné hlášení.' },
        { q: 'Jak ověřím DIČ zahraničního odběratele?', a: 'V systému VIES na webu Evropské komise. Stačí zadat stát a DIČ a hned vidíš, jestli je registrace platná. Výsledek si ulož jako doklad.' },
        { q: 'Stanu se plátcem DPH, když fakturuju do EU?', a: 'Ne. Neplátce, který poskytne službu firmě v jiném státě EU, se stává identifikovanou osobou. Musí se do 15 dnů registrovat a podávat souhrnné hlášení, ale doma dál fakturuje bez DPH.' },
        { q: 'Jak fakturovat klientovi z USA?', a: 'Službu firmě mimo EU fakturuješ bez české DPH, protože místo plnění je u odběratele. Souhrnné hlášení se nepodává. Plátce plnění uvede v přiznání k DPH.' },
        { q: 'Musí být faktura do zahraničí v angličtině?', a: 'Nemusí, ale klientovi to usnadní práci. Nejpraktičtější je dvojjazyčná faktura. Finanční úřad si u cizojazyčného dokladu může vyžádat překlad.' },
      ],
    },
    {
      t: 'tip',
      title: 'Faktury do zahraničí ve Fakturu',
      text: 'U faktury zaškrtneš přenesenou daňovou povinnost a na dokladu se objeví text „Daň odvede zákazník“. V plánu Start fakturuješ i v eurech a dolarech, kurz ČNB se načte sám a DPH se přepočte na koruny. [Vyzkoušej to zdarma](/sign-up).',
    },
  ],
}
