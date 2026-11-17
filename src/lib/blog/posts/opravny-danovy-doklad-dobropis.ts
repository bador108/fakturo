import type { Post } from '../types'

export const opravnyDoklad: Post = {
  slug: 'opravny-danovy-doklad-dobropis',
  title: 'Opravný daňový doklad a dobropis',
  seoTitle: 'Opravný daňový doklad a dobropis: jak opravit nebo stornovat fakturu – Fakturo',
  description:
    'Jak opravit vystavenou fakturu, kdy vystavit dobropis a co musí obsahovat opravný daňový doklad podle zákona o DPH. Včetně storna celé faktury.',
  answer:
    'Vystavenou fakturu nepřepisuješ ani nemažeš; chyba, sleva nebo zrušená zakázka se řeší novým dokladem, který na původní fakturu odkazuje. Opravný daňový doklad vystavuje plátce DPH, když se mění základ daně. Dobropis částku snižuje, storno je dobropis na celou částku faktury.',
  category: 'DPH',
  published: '2026-10-12',
  related: ['jak-vystavit-fakturu', 'nalezitosti-faktury', 'zalohova-faktura-nebo-danovy-doklad'],
  blocks: [
    {
      t: 'p',
      text: 'Vystavenou fakturu nepřepisuješ ani nemažeš. Číselná řada musí navazovat a klient už ji může mít v účetnictví. Chyba, sleva nebo zrušená zakázka se řeší novým dokladem, který na původní fakturu odkazuje.',
    },
    { t: 'h2', text: 'Dobropis nebo opravný daňový doklad' },
    {
      t: 'p',
      text: 'Opravný daňový doklad je pojem ze zákona o DPH. Plátce ho vystavuje, když se mění základ daně, třeba kvůli slevě, vrácení zboží nebo chybě v ceně. Dobropis je běžný název pro doklad, který částku snižuje, a vrubopis pro ten, který ji zvyšuje. U neplátce zákon formu neupravuje, princip je ale stejný: nový doklad s rozdílem a odkazem na původní fakturu.',
    },
    { t: 'h2', text: 'Co musí obsahovat opravný daňový doklad' },
    {
      t: 'ul',
      items: [
        'Označení dodavatele a odběratele včetně DIČ',
        'Evidenční číslo opravného daňového dokladu',
        '**Číslo původního daňového dokladu**, který opravuješ',
        '**Důvod opravy**, například sleva po reklamaci',
        'Rozdíl mezi opraveným a původním základem daně',
        'Rozdíl mezi opravenou a původní výší daně',
        'Rozdíl mezi opravenou a původní celkovou částkou',
      ],
    },
    {
      t: 'p',
      text: 'Tyto náležitosti stanoví § 45 zákona o DPH. Doklad bývá nadepsaný „Opravný daňový doklad“, aby si ho odběratel nespletl s novou fakturou.',
    },
    { t: 'h2', text: 'Do kdy opravu udělat' },
    {
      t: 'p',
      text: 'Plátce vystaví opravný daňový doklad do 15 dnů ode dne, kdy zjistí důvod opravy. Opravit základ daně jde nejpozději do 3 let od konce zdaňovacího období, ve kterém se původní plnění uskutečnilo.',
    },
    { t: 'h2', text: 'Storno faktury' },
    {
      t: 'p',
      text: 'Když se zakázka zruší celá, vystav dobropis na plnou částku. Původní faktura i dobropis zůstanou v evidenci a dohromady dají nulu. Fakturu, kterou už klient dostal, nemaž, v číselné řadě by vznikla díra. Smazat můžeš jen koncept, který jsi ještě nevystavil.',
    },
    {
      t: 'faq',
      items: [
        { q: 'Jaký je rozdíl mezi stornem a dobropisem?', a: 'Storno je dobropis na celou částku faktury. Dobropis může snížit i jen část, třeba o slevu.' },
        { q: 'Může dobropis vystavit neplátce DPH?', a: 'Ano. Náležitosti podle zákona o DPH jsou povinné jen pro plátce, ale stejné údaje se hodí i neplátci: číslo původní faktury, důvod a rozdíl v částce.' },
        { q: 'Můžu vystavenou fakturu jen přepsat?', a: 'Ne. Klient už může mít původní verzi a obě strany by evidovaly jiný doklad se stejným číslem. Oprava se dělá vždy novým dokladem.' },
        { q: 'Jak se dobropis zaplatí?', a: 'Pokud klient původní fakturu už zaplatil, vrátíš mu rozdíl. Pokud ne, zaplatí jen částku sníženou o dobropis.' },
      ],
    },
    {
      t: 'tip',
      title: 'Oprava a storno ve Fakturu',
      text: 'Vystavenou fakturu Fakturo zamkne, aby ji nikdo omylem nepřepsal. Opravný doklad nebo storno vytvoříš jedním tlačítkem a číslo, odkaz na původní fakturu i záporné položky se doplní samy. V historii dokladu je pak vidět každá změna. Vyzkoušej to [zdarma](/sign-up).',
    },
  ],
}
