import type { Post } from '../types'

// Text je návrh k lidské kontrole řádek po řádku. Dvě daňové věty níže musí před zveřejněním zkontrolovat účetní nebo majitel.
export const fakturaMeziPlatcemANeplatcem: Post = {
  slug: 'faktura-mezi-platcem-a-neplatcem-dph',
  title: 'Faktura mezi plátcem a neplátcem DPH',
  seoTitle: 'Faktura mezi plátcem a neplátcem DPH: kdo co odečte',
  description: 'Jak fakturovat mezi plátcem a neplátcem DPH: kdo uvádí daň, kdo ji odečte a co s fakturou. Příklad na 30 000 Kč a ověření dodavatele v registru.',
  answer: 'Plátce DPH fakturuje vždy s daní (21 % nebo 12 %), i když je odběratel neplátce. Neplátce fakturuje bez DPH a daň na dokladu uvádět nesmí, jinak mu vznikne povinnost ji přiznat. Odběratel plátce si odečte jen DPH z daňového dokladu od jiného plátce, z faktury neplátce tedy nic, a neplátce mu nevadí, pokud drží stejnou cenu bez DPH.',
  category: 'DPH',
  published: '2026-11-29',
  related: [
    'faktura-neplatce-dph',
    'faktura-bez-dph',
    'kdy-se-stat-platcem-dph',
    'identifikovana-osoba-dph'
  ],
  blocks: [
    {
      t: 'p',
      text: 'Fakturuješ jako neplátce firmě, která je plátcem DPH? Nebo jsi plátce a zákazník ne? Pokaždé se řeší totéž: kdo smí na faktuře uvést daň a kdo si ji může odečíst. Odpověď je pro každou stranu jiná a často rozhoduje o ceně, kterou nabídneš.'
    },
    {
      t: 'h2',
      text: 'Čtyři kombinace na jednom místě'
    },
    {
      t: 'table',
      caption: 'Co je na faktuře a co s DPH dělá odběratel',
      headers: [
        'Dodavatel',
        'Odběratel',
        'Na faktuře',
        'DPH u odběratele'
      ],
      rows: [
        [
          'Plátce',
          'Plátce',
          'Daňový doklad s DPH 21 % nebo 12 %',
          'Odečte si ji, pokud má daňový doklad a plnění použije pro zdanitelnou činnost'
        ],
        [
          'Plátce',
          'Neplátce',
          'Daňový doklad s DPH 21 % nebo 12 %',
          'Neodečte nic, DPH je součást jeho nákladu'
        ],
        [
          'Neplátce',
          'Plátce',
          'Faktura bez DPH',
          'Není co odečítat, celá částka je jeho náklad'
        ],
        [
          'Neplátce',
          'Neplátce',
          'Faktura bez DPH',
          'Nic se neřeší'
        ]
      ]
    },
    {
      t: 'p',
      text: 'Rozhoduje tedy dodavatel. **DPH na faktuře uvádí jen plátce.** Z toho, jestli je plátcem odběratel, se mění jen to, co s daní udělá dál.'
    },
    {
      t: 'h2',
      text: 'Neplátce fakturuje plátci DPH'
    },
    {
      t: 'p',
      text: 'Faktura neplátce nemá žádnou daň. Odběratel plátce ji zaúčtuje jako běžný náklad v plné výši, pokud jde o daňově uznatelný výdaj, a nic z ní neodečítá. Nárok na odpočet totiž vzniká z daně, kterou vůči němu **uplatnil jiný plátce**, a podmínkou je daňový doklad (§ 72 a § 73 odst. 1 písm. a) zákona o DPH).'
    },
    {
      t: 'p',
      text: 'Faktura vypadá jako každá jiná faktura neplátce. Úplný seznam údajů najdeš v článku [faktura neplátce DPH](/blog/faktura-neplatce-dph) a v [náležitostech faktury](/blog/nalezitosti-faktury). Hodí se jedna věta navíc, třeba „Dodavatel není plátcem DPH.“ Účetní odběratele pak hned ví, proč je DPH nulová.'
    },
    // KONTROLA ÚČETNÍ: odpočet DPH, kterou neoprávněně uvedl neplátce.
    // Výklad opíráme o § 72 odst. 2 („daň uplatněná podle tohoto zákona“) a § 73 odst. 1 písm. a)
    // (odpočet daně, „kterou vůči němu uplatnil jiný plátce“). § 101 odst. 1 písm. c) je citován doslova
    // (lhůta k podání přiznání). Povinnost daň přiznat vyplývá i z § 108 odst. 4 písm. g). Formulaci
    // „spoléhat neměl“ nechceme zpřísňovat ani oslabovat bez odborné kontroly.
    {
      t: 'tip',
      title: 'Neplátce DPH na fakturu nepíše',
      text: 'Pokud neplátce uvede daň na vystaveném dokladu, vznikne mu povinnost ji přiznat a podat daňové přiznání do 25 dnů po skončení měsíce, ve kterém doklad vystavil (§ 101 odst. 1 písm. c) zákona o DPH). Odběratel plátce by na odpočet z takové daně spoléhat neměl, protože neplátce daň podle zákona o DPH neuplatňuje. Takovou fakturu nech opravit [opravným dokladem](/blog/opravny-danovy-doklad-dobropis).'
    },
    // SNÍMEK (doplní majitel, fiktivní údaje, ne cizí firmu): PDF faktury neplátce
    // s textem „Dodavatel není plátcem DPH.“ Pod H2 „Neplátce fakturuje plátci DPH“.
    {
      t: 'h2',
      text: 'Plátce fakturuje neplátci'
    },
    {
      t: 'p',
      text: 'U běžného tuzemského plnění účtuje plátce DPH vždycky, i když zákazník plátce není. Cena pro neplátce je proto cena včetně daně a žádný odpočet ji nesníží. Neplátce jen zaplatí celou částku. Výjimky, jako přenesená daňová povinnost, zahraničí nebo osvobozené plnění, popisuje článek [faktura bez DPH](/blog/faktura-bez-dph).'
    },
    // KONTROLA ÚČETNÍ: formulace u soukromé osoby jako odběratele.
    // § 28 odst. 1 písm. a) ukládá daňový doklad jen při dodání osobě povinné k dani
    // nebo právnické osobě nepovinné k dani. Soukromá osoba (spotřebitel) v tomto výčtu není.
    // V příkladu níže je „neplátce nebo soukromá osoba“ jen u porovnání ceny, ne u povinnosti vystavit daňový doklad.
    {
      t: 'ul',
      items: [
        'Plátce musí vystavit **daňový doklad** při dodání zboží nebo službě osobě povinné k dani nebo právnické osobě nepovinné k dani (§ 28 odst. 1 písm. a)). Typicky firmě nebo živnostníkovi',
        'Doklad se vystavuje **do 15 dnů** ode dne, kdy vznikla povinnost přiznat daň (§ 28 odst. 8)',
        'Sazby jsou **21 %** a snížená **12 %** (§ 47 odst. 1)',
        'DIČ odběratele neplátce na dokladu být nemusí, pokud mu nebylo přiděleno (§ 29 odst. 3 písm. b))',
        'Při celkové částce do **10 000 Kč** stačí zjednodušený daňový doklad (§ 30 odst. 1)'
      ]
    },
    {
      t: 'p',
      text: 'Co všechno doklad musí obsahovat, popisují články [daňový doklad](/blog/danovy-doklad) a [náležitosti faktury](/blog/nalezitosti-faktury). Částku s DPH a bez ní spočítáš v [kalkulačce DPH](/kalkulacka-dph).'
    },
    // SNÍMEK (doplní majitel): formulář faktury ve Fakturu s přepínačem plátce / neplátce
    // a sazbou DPH. Pod H2 „Plátce fakturuje neplátci“.
    {
      t: 'h2',
      text: 'Příklad: grafik za 30 000 Kč'
    },
    {
      t: 'p',
      text: 'Grafik udělá firmě web a chce 30 000 Kč bez DPH. Jednou je neplátce, podruhé plátce s 21 % DPH. Odběratel je buď firma plátce s plným nárokem na odpočet, nebo neplátce.'
    },
    {
      t: 'table',
      caption: 'Stejná práce za 30 000 Kč bez DPH',
      headers: [
        'Dodavatel',
        'Faktura',
        'Zaplatí odběratel plátce',
        'Jeho náklad po odpočtu',
        'Zaplatí odběratel neplátce'
      ],
      rows: [
        [
          'Neplátce',
          '30 000 Kč',
          '30 000 Kč',
          '30 000 Kč',
          '30 000 Kč'
        ],
        [
          'Plátce, 21 %',
          '30 000 + 6 300 = 36 300 Kč',
          '36 300 Kč',
          '30 000 Kč',
          '36 300 Kč'
        ]
      ]
    },
    {
      t: 'p',
      // KONTROLA ÚČETNÍ: stejná formulace o soukromé osobě jako odběrateli (cena, ne povinnost daňového dokladu).
      text: 'Pro firmu, která je plátcem, je výsledek stejný: 30 000 Kč. Neplátce jí proto nevadí, když drží cenu bez DPH. Pro neplátce nebo soukromou osobu je neplátce o 6 300 Kč levnější. Příklad počítá s plným nárokem na odpočet. Pokud odběratel DPH odečíst nemůže, třeba u reprezentace (§ 72 odst. 6), nese ji jako náklad.'
    },
    // SNÍMEK (doplní majitel, fiktivní údaje): PDF faktury plátce s rozpisem základ / DPH 21 % / celkem. Pod H2 „Příklad“.
    {
      t: 'h2',
      text: 'Dodavatel napsal DPH, ale je neplátce'
    },
    {
      t: 'p',
      text: 'Tohle se stává. Než jako plátce uplatníš odpočet, zkontroluj dodavatele v **Registru DPH** na portálu MOJE daně. Najdeš tam, jestli je plátcem nebo identifikovanou osobou, jestli není nespolehlivý a které bankovní účty zveřejnil.'
    },
    {
      t: 'ol',
      items: [
        'Otevři [Registr DPH](https://financnisprava.gov.cz/cs/dane/dane-elektronicky/danovy-portal/registr-dph) a přejdi do webové aplikace na portálu MOJE daně.',
        'Zadej DIČ dodavatele bez předpony CZ.',
        'Zkontroluj, že je veden jako plátce a že není nespolehlivý.',
        'Porovnej číslo účtu na faktuře se zveřejněným účtem.'
      ]
    },
    {
      t: 'p',
      text: 'Má to i právní důvod. Plátce, který přijme plnění od jiného plátce, ručí za jeho nezaplacenou daň, pokud věděl nebo vědět měl a mohl, že daň nebude úmyslně uhrazena. Podezřelé je mimo jiné to, že je dodavatel zveřejněný jako nespolehlivý plátce, nebo že platíš na jiný než zveřejněný účet (§ 109 odst. 1 a 2).'
    },
    // SNÍMEK (doplní majitel): Registr DPH na portálu MOJE daně s výsledkem vyhledání.
    // Použít vlastní DIČ nebo testovací údaje, nezobrazovat cizí firmu. Pod H2 „Dodavatel napsal DPH, ale je neplátce“.
    {
      t: 'h2',
      text: 'Nejčastější chyby'
    },
    {
      t: 'ul',
      items: [
        'Neplátce napíše na fakturu DPH nebo „cena s DPH“. Vzniká mu povinnost daň přiznat',
        'Plátce vystaví fakturu bez DPH jen proto, že odběratel je neplátce',
        'Odběratel plátce chce odpočet z faktury neplátce, kde žádná daň není',
        'Dodavatel se stal plátcem, ale fakturuje dál bez DPH. Podívej se na [kdy se stát plátcem](/blog/kdy-se-stat-platcem-dph)',
        'Do cenové nabídky se napíše cena bez DPH a odběratel neplátce čeká stejnou cenu na faktuře'
      ]
    },
    {
      t: 'h2',
      text: 'Když se z neplátce stane plátce'
    },
    {
      t: 'p',
      text: 'Obrat v tuzemsku nad **2 000 000 Kč** za kalendářní rok znamená, že se plátcem stáváš od 1. ledna dalšího roku. Přesáhne-li obrat **2 536 500 Kč**, jsi plátcem už od následujícího dne (§ 6 odst. 1 a 2). Od té chvíle fakturuješ s DPH i neplátcům a firmy plátci ti odpočet spočítají. Podrobnosti a lhůty najdeš v článku [kdy se OSVČ musí stát plátcem DPH](/blog/kdy-se-stat-platcem-dph). Jiná věc je přijetí služby ze zahraničí, třeba reklamy od Google Ireland: z toho se neplátce stává [identifikovanou osobou k DPH](/blog/identifikovana-osoba-dph), ne plátcem.'
    },
    {
      t: 'faq',
      items: [
        {
          q: 'Může neplátce vystavit fakturu plátci DPH?',
          a: 'Ano. Vystaví běžnou fakturu bez DPH. Plátce ji zaúčtuje jako náklad v plné výši, DPH si z ní neodečte.'
        },
        {
          q: 'Musí plátce účtovat DPH neplátci?',
          a: 'Ano. U běžného tuzemského zdanitelného plnění plátce daň účtuje vždycky, ať je odběratel plátce, nebo ne. Výjimkou jsou třeba osvobozená plnění a přenesená daňová povinnost. Sazba je 21 % nebo 12 %.'
        },
        {
          q: 'Odečte si plátce DPH z faktury neplátce?',
          a: 'Ne. Nárok na odpočet vzniká z daně, kterou uplatnil jiný plátce na daňovém dokladu. Neplátce žádnou daň neuplatňuje.'
        },
        {
          q: 'Je pro plátce horší spolupracovat s neplátcem?',
          a: 'Obvykle ne, pokud neplátce drží stejnou cenu bez DPH a plátce má plný nárok na odpočet. Jeho náklad je pak stejný. Rozdíl pocítí jen odběratel, který DPH odečíst nemůže.'
        },
        {
          q: 'Co se stane, když neplátce napíše na fakturu DPH?',
          a: 'Vznikne mu povinnost uvedenou daň přiznat a podat daňové přiznání do 25 dnů po skončení měsíce, ve kterém doklad vystavil. Odběratel plátce se na odpočet z ní spoléhat nemá. Fakturu je lepší opravit.'
        },
        {
          q: 'Jak zjistím, jestli je dodavatel plátce DPH?',
          a: 'V Registru DPH na portálu MOJE daně. Zadáš DIČ a uvidíš, jestli je plátcem, jestli není nespolehlivý a které účty zveřejnil.'
        }
      ]
    },
    {
      t: 'tip',
      title: 'Plátce i neplátce ve Fakturu',
      text: 'U každé faktury si přepneš, jestli jsi plátce DPH, a doklad se podle toho vystaví. Vyzkoušej [generátor faktur pro neplátce](/faktura-online-zdarma?neplatce=1) nebo si [založ účet zdarma](/sign-up).'
    }
  ],
  sources: [
    {
      title: 'Zákon č. 235/2004 Sb., o dani z přidané hodnoty',
      url: 'https://www.zakonyprolidi.cz/cs/2004-235',
      detail: '§ 6 (limity), § 28–30 (daňový doklad), § 47 (sazby), § 72–73 (odpočet), § 101 odst. 1 písm. c) (přiznání neplátce, který uvedl daň), § 108 odst. 4 písm. g) (povinnost daň přiznat), § 109 (ručení příjemce plnění).',
      checked: '2026-11-29'
    },
    {
      title: 'Finanční správa: Registr DPH (portál MOJE daně)',
      url: 'https://financnisprava.gov.cz/cs/dane/dane-elektronicky/danovy-portal/registr-dph',
      detail: 'Registr plátců, identifikovaných osob a nespolehlivých plátců.',
      checked: '2026-11-29'
    }
  ]
}
