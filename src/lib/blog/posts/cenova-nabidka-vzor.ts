import type { Post } from '../types'

export const cenovaNabidka: Post = {
  slug: 'cenova-nabidka-vzor',
  title: 'Cenová nabídka se vzorem a jak ji napsat',
  seoTitle: 'Cenová nabídka: vzor ke zkopírování a návod – Fakturo',
  description:
    'Co má obsahovat cenová nabídka, jestli je závazná, jak dlouho platí a jak ji nacenit. Vzor nabídky i průvodního e-mailu ke zkopírování.',
  answer:
    'Cenová nabídka s jasnou cenou a rozsahem je podle občanského zákoníku návrhem na uzavření smlouvy. Když ji klient v době platnosti přijme, smlouva vznikne a cena tě váže. Pokud má zůstat nezávazná, napiš to do ní výslovně a vždy uveď platnost, obvykle 14 až 30 dní.',
  category: 'Zakázky a klienti',
  published: '2026-10-13',
  related: ['zalohova-faktura-nebo-danovy-doklad', 'jak-vystavit-fakturu', 'splatnost-faktury'],
  blocks: [
    {
      t: 'p',
      text: 'Dobrá cenová nabídka ušetří spoustu dohadování. Klient v ní vidí, co přesně dostane, kolik to bude stát a dokdy. Ty máš písemně, na čem jste se domluvili, až budeš vystavovat fakturu.',
    },
    { t: 'h2', text: 'Co má cenová nabídka obsahovat' },
    {
      t: 'ul',
      items: [
        '**Kdo nabízí** – tvoje jméno nebo firma, IČO a kontakt',
        '**Komu** – název klienta, případně kontaktní osoba',
        '**Číslo a datum** nabídky, ať se na ni dá odkázat',
        '**Předmět a rozsah** – co je v ceně a co už ne, třeba počet kol úprav',
        '**Cena** – po položkách, u plátce DPH bez DPH i s DPH',
        '**Termín dodání** nebo harmonogram',
        '**Platnost nabídky**, například 30 dní',
        '**Platební podmínky** – záloha, splatnost faktury, měna',
      ],
    },
    { t: 'h2', text: 'Je cenová nabídka závazná?' },
    {
      t: 'p',
      text: 'Podle občanského zákoníku je nabídka s jasnou cenou a rozsahem návrhem na uzavření smlouvy. Když ji klient v době platnosti přijme, smlouva vznikne a cena tě váže. Pokud chceš mít volnost, napiš do ní výslovně **„nezávazná cenová nabídka“** nebo že jde o orientační cenu. Platnost vždy uveď. Bez ní nabídka platí po dobu přiměřenou povaze zakázky, a to je zbytečně vágní.',
    },
    { t: 'h2', text: 'Jak nabídku nacenit' },
    {
      t: 'ol',
      items: [
        'Rozepiš práci na menší kroky a u každého odhadni čas.',
        'Vynásob hodinovou sazbou a přidej rezervu 10 až 20 % na komunikaci a nečekané úpravy.',
        'Nabídni dvě nebo tři varianty, třeba základní a rozšířenou. Klient se pak rozhoduje mezi nimi, ne jestli vůbec.',
        'Slevu napiš jako samostatnou položku, ať je vidět její hodnota.',
      ],
    },
    { t: 'h2', text: 'Vzor cenové nabídky' },
    {
      t: 'template',
      title: 'Text cenové nabídky',
      text: 'Cenová nabídka č. N2026014 ze dne 13. 10. 2026\n\nDodavatel: Jana Nováková, IČO 12345678, jana@example.cz\nOdběratel: Studio Pixel s.r.o., IČO 87654321\n\nPředmět: Redesign webových stránek studiopixel.cz\nRozsah: návrh 5 podstránek, 2 kola připomínek, předání podkladů pro vývoj\n\nCena:\n– Návrh grafiky webu (5 podstránek): 24 000 Kč\n– Mobilní verze: 6 000 Kč\nCelkem: 30 000 Kč (nejsem plátce DPH)\n\nTermín dodání: do 4 týdnů od přijetí nabídky\nPlatební podmínky: záloha 50 % před zahájením, zbytek po předání, splatnost 14 dní\nPlatnost nabídky: 30 dní od data vystavení',
    },
    { t: 'h2', text: 'Vzor průvodního e-mailu' },
    {
      t: 'template',
      title: 'E-mail s cenovou nabídkou',
      text: 'Dobrý den,\n\nděkuji za poptávku. V příloze posílám cenovou nabídku na redesign webu. Najdete v ní rozsah práce, cenu a termín.\n\nPokud vám nabídka vyhovuje, stačí odpovědět na tento e-mail a pošlu zálohovou fakturu. Ráda cokoli upravím nebo probereme po telefonu.\n\nNabídka platí do 12. 11. 2026.\n\nS pozdravem\nJana Nováková',
    },
    { t: 'h2', text: 'Po přijetí nabídky' },
    {
      t: 'ol',
      items: [
        'Nech si přijetí potvrdit písemně, stačí e-mail.',
        'Pošli [zálohovou fakturu](/blog/zalohova-faktura-nebo-danovy-doklad), pokud jste se na záloze domluvili.',
        'Po dodání vystav fakturu se stejnými položkami a cenou. Jak na to, popisuje [návod k vystavení faktury](/blog/jak-vystavit-fakturu).',
      ],
    },
    {
      t: 'faq',
      items: [
        { q: 'Je cenová nabídka závazná?', a: 'Pokud obsahuje jasnou cenu a rozsah a klient ji v době platnosti přijme, vzniká smlouva a cena tě váže. Když ji chceš mít nezávaznou, napiš to do ní výslovně.' },
        { q: 'Jak dlouho platí cenová nabídka?', a: 'Tak dlouho, jak v ní uvedeš, obvykle 14 až 30 dní. Bez uvedené platnosti platí po dobu přiměřenou povaze zakázky.' },
        { q: 'Musí být v nabídce cena s DPH?', a: 'Plátce DPH by měl uvést cenu bez DPH i s DPH, aby bylo jasné, kolik klient zaplatí. Neplátce uvede jen jednu cenu a může připsat, že není plátce DPH.' },
        { q: 'Je cenová nabídka účetní doklad?', a: 'Ne. Do účetnictví ani daňové evidence se nezapisuje. Doklad vzniká až fakturou nebo přijatou platbou.' },
        { q: 'Jak z nabídky udělat fakturu?', a: 'Zkopíruj položky a ceny do faktury a doplň datum dodání a splatnost. Ve Fakturu na to stačí jedno tlačítko.' },
      ],
    },
    {
      t: 'tip',
      title: 'Nabídka a faktura v jednom',
      text: 'V plánu Start vystavíš cenovou nabídku stejně jako fakturu, pošleš ji e-mailem a po schválení ji jedním tlačítkem převedeš na fakturu se stejnými položkami. Nabídku si nejdřív můžeš vyzkoušet v [generátoru zdarma](/faktura-online-zdarma). Podívej se na [ceník](/cenik).',
    },
  ],
}
