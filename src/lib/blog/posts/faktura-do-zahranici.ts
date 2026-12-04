import type { Post } from '../types'
import { VAT_ACT, CROSS_BORDER_VAT, IDENTIFIED_PERSON_ADVANCES, VAT_IDENTIFICATION_DEADLINE, VIES_CHECK } from '../sources'

export const fakturaDoZahranici: Post = {
  slug: 'faktura-do-zahranici',
  title: 'Faktura do zahraničí v EU i mimo EU',
  seoTitle: 'Faktura do zahraničí: EU, mimo EU a reverse charge – Fakturo',
  description:
    'Jak vystavit fakturu do zahraničí jako plátce i neplátce DPH. Faktura do EU s reverse charge, služby mimo EU, ověření DIČ ve VIES a co napsat na fakturu.',
  answer:
    'Postup u faktury do zahraničí závisí na tom, zda je odběratel firma nebo soukromá osoba, zda sídlí v EU a zda jde o službu, nebo zboží. U služby podle základního pravidla § 9 odst. 1 zákona o DPH pro podnikatelského příjemce v EU zpravidla neúčtuješ českou DPH a daň odvede zákazník. Neplatí to pro každou službu; nejprve urči druh plnění a ověř DIČ.',
  category: 'DPH',
  published: '2026-10-13',
  updated: '2026-11-29',
  related: ['identifikovana-osoba-dph', 'prenesena-danova-povinnost', 'faktura-v-eurech', 'kdy-se-stat-platcem-dph'],
  sources: [
    { ...VAT_ACT, detail: '§ 6i a § 97: identifikovaná osoba. § 9 a násl.: místo plnění služeb a výjimky. § 28–29: doklady. § 64 a § 66: dodání zboží do EU a vývoz. § 102: souhrnné hlášení.' },
    CROSS_BORDER_VAT, IDENTIFIED_PERSON_ADVANCES, VAT_IDENTIFICATION_DEADLINE, VIES_CHECK,
  ],
  blocks: [
    {
      t: 'p',
      text: 'Fakturuješ klientovi ze Slovenska, Německa nebo USA? Postup závisí na třech věcech: jestli je odběratel firma, nebo soukromá osoba, jestli sídlí v EU a jestli dodáváš službu, nebo zboží. Tenhle článek se věnuje nejčastějšímu případu freelancerů, tedy **službám pro firmy**.',
    },
    { t: 'h2', text: 'Tři rozhodující otázky' },
    {
      t: 'ol',
      items: [
        '**Jedná klient jako podnikatel?** Ověř jeho postavení a provozovnu, které službu poskytuješ; samotné chybějící DIČ z něj ještě nedělá spotřebitele.',
        '**Sídlí v EU, nebo mimo ni?** Uvnitř EU se podává souhrnné hlášení, mimo EU ne.',
        '**Je to služba, nebo zboží?** U zboží rozhoduje, kam fyzicky putuje, a potřebuješ doklad o přepravě.',
      ],
    },
    { t: 'h2', text: 'Služba firmě v EU pro plátce DPH' },
    {
      t: 'p',
      text: 'U služby spadající pod základní pravidlo **§ 9 odst. 1 zákona o DPH** je místo plnění u podnikatelského příjemce, případně jeho přijímající provozovny. Českou DPH neúčtuješ a daň zpravidla přizná zákazník. To je **reverse charge**, česky [přenesení daňové povinnosti](/blog/prenesena-danova-povinnost). Neplatí to pro každou službu: vlastní pravidla mají například služby k nemovitostem nebo vstup na některé akce. Nejprve urči druh plnění.',
    },
    {
      t: 'ul',
      items: [
        'Ověř DIČ odběratele v systému [VIES Evropské komise](https://ec.europa.eu/taxation_customs/vies/). Neplatný výsledek může mít více příčin; vyžádej si vysvětlení a podklady. Není automatickým důkazem, že klient nepodniká.',
        'Na fakturu napiš své DIČ i DIČ odběratele.',
        'DPH nevyčísluj a uveď text **„daň odvede zákazník“**, u zahraničního klienta i anglicky „Reverse charge“.',
        'Daňový doklad vystav **do 15. dne měsíce** následujícího po měsíci, kdy jsi službu poskytl.',
        'Plnění uveď v přiznání k DPH a v **souhrnném hlášení**, které se podává do 25. dne následujícího měsíce.',
      ],
    },
    { t: 'h2', text: 'Služba firmě v EU pro neplátce' },
    {
      t: 'p',
      text: 'Český neplátce se stává **identifikovanou osobou** při službě s místem plnění v jiném státě EU podle § 9 odst. 1, pokud tam není osvobozena od daně. Povinnost může vzniknout už **přijetím zálohy** na dostatečně určitě známou službu, tedy před jejím dodáním. Přihláška k registraci se podává do **15 dnů** od vzniku tohoto postavení. Za příslušné měsíce se podává souhrnné hlášení. Stejné postavení ti vznikne i při přijetí služby ze zahraničí, třeba reklamy od Google Ireland; podrobnosti jsou v článku [identifikovaná osoba k DPH](/blog/identifikovana-osoba-dph).',
    },
    {
      t: 'p',
      text: 'Plátcem DPH se tím nestáváš. Českým klientům dál fakturuješ bez DPH a na faktuře do EU uvedeš své DIČ, DIČ odběratele a poznámku, že daň odvede zákazník. Víc o limitech pro plátce v článku [Kdy se OSVČ musí stát plátcem DPH](/blog/kdy-se-stat-platcem-dph).',
    },
    { t: 'h2', text: 'Služba firmě mimo EU' },
    {
      t: 'p',
      text: 'U podnikatelského zákazníka v USA, Velké Británii nebo Švýcarsku a služby podle základního pravidla § 9 odst. 1 je místo plnění mimo Česko. Fakturuješ **bez české DPH**; jen toto poskytnutí služby nezakládá neplátci postavení identifikované osoby ani souhrnné hlášení. Plátce plnění vykáže v přiznání. Prověř také případné místní povinnosti a výjimky pro danou službu.',
    },
    { t: 'h2', text: 'Když je zákazník soukromá osoba' },
    {
      t: 'p',
      text: 'U skutečného spotřebitele se nepoužije základní pravidlo pro B2B služby. Často se uplatní česká DPH, ale existují výjimky, například elektronicky poskytované služby nebo některé virtuální akce. Společný limit **10 000 eur** pro vybrané elektronické služby a prodej zboží na dálku v EU má další podmínky. **OSS je možnost zjednodušeného odvodu, nikoli automatická povinnost použít právě tento režim.** Individuální živá výuka nemusí být elektronickou službou. Konkrétní plnění a případný režim pro malé podniky ověř s účetní.',
    },
    { t: 'h2', text: 'Zboží do zahraničí' },
    {
      t: 'p',
      text: 'U dodání zboží do jiného členského státu může plátce použít osvobození podle § 64, pokud splní všechny podmínky, včetně postavení odběratele, přepravy a vykázání. Samotné zahraniční DIČ nestačí. Vývoz mimo EU má vlastní podmínky a důkazy podle § 66. Nezaměňuj dodání zboží se službou v reverse charge.',
    },
    { t: 'h2', text: 'V jaké měně a jazyce' },
    {
      t: 'p',
      text: 'Měnu si sjednej s klientem. Pokud na daňovém dokladu vyčísluješ českou DPH, musí být daň v české měně; kurz vyber podle použitelných účetních a daňových pravidel. U služby mimo tuzemské místo plnění českou daň nevypočítáváš jen proto, že vystavuješ v eurech. Více v článcích [faktura v eurech](/blog/faktura-v-eurech) a [faktura v angličtině](/blog/faktura-anglicky).',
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
        { q: 'Účtuju DPH na faktuře slovenské firmě?', a: 'U služby podle základního pravidla § 9 odst. 1 pro podnikatelského příjemce na Slovensku zpravidla neúčtuješ českou DPH a daň odvede zákazník. Ověř DIČ, postavení příjemce, provozovnu a druh služby. Zboží a služby s výjimkou mají jiná pravidla.' },
        { q: 'Jak ověřím DIČ zahraničního odběratele?', a: 'V systému VIES na webu Evropské komise. Stačí zadat stát a DIČ a hned vidíš, jestli je registrace platná. Výsledek si ulož jako doklad.' },
        { q: 'Stanu se plátcem DPH, když fakturuju do EU?', a: 'Samotná B2B služba podle § 9 odst. 1 do jiného státu EU obvykle zakládá identifikovanou osobu, nikoli plátcovství. To může nastat už z dostatečně určité přijaté zálohy. Přihláška má lhůtu 15 dnů; tuzemská plnění dál řešíš jako neplátce.' },
        { q: 'Jak fakturovat klientovi z USA?', a: 'U služby podle základního B2B pravidla je místo plnění u příjemce mimo Česko a českou DPH neúčtuješ. Souhrnné hlášení se nepodává, plátce plnění vykáže v přiznání. U výjimek a místních povinností záleží na konkrétní službě.' },
        { q: 'Musí být faktura do zahraničí v angličtině?', a: 'Nemusí, ale klientovi to usnadní práci. Nejpraktičtější je dvojjazyčná faktura. Finanční úřad si u cizojazyčného dokladu může vyžádat překlad.' },
      ],
    },
    {
      t: 'tip',
      title: 'Faktury do zahraničí ve Fakturu',
      text: 'U faktury zaškrtneš přenesenou daňovou povinnost a na dokladu se objeví text „Daň odvede zákazník“. V [plánu Start](/cenik) fakturuješ i v eurech a dolarech, kurz ČNB se načte sám a DPH se přepočte na koruny. [Vyzkoušej to zdarma](/sign-up).',
    },
  ],
}
