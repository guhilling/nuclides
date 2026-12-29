import type { Lang } from '../model/format.ts';
import type { Settings } from '../settings.ts';

export type Link = [name: string, url: string];
export type Video = [name: string, url: string, minutes: number];

/** One thought, which the visitor calls up with *Next*. Together with those that go on from it, it is a stop. */
export interface Step {
  /** The nuclide it is about. */
  id: string;
  /** Belongs to the stop of the step before: its text is added there, and whatever it does not name stays. */
  goesOn?: true;
  /** What else to change; a stop without it goes back to the chain below the chart. */
  settings?: Partial<Pick<Settings, 'strip' | 'view' | 'colour' | 'height'>>;
  play?: true;
  /** What to highlight: nuclides such as C-14, elements such as Na, or all that are `stable`. */
  mark?: string[];
  /** A part of the page to point at. */
  point?: 'strip' | 'views';
  /** Shows the whole chart instead of moving closer to what is highlighted. */
  whole?: true;
  /** The part of the area's way it is about, by the names of the first and the last nuclide of each arrow. */
  way?: [from: string, to: string][];
  de: string;
  en: string;
}

export interface Tour {
  id: string;
  title: Record<Lang, string>;
  /** The area it leads through. */
  area?: string;
  /** Where the statements come from that the chart's own data does not show: name and address. */
  sources: Link[];
  /** For those who want to know more, in the language of the page and not only on Wikipedia. */
  reading: Record<Lang, Link[]>;
  /** Videos on YouTube: one of the University of Nottingham's series for every tour whose subject it covers, in German also of a series for schools. */
  watch: Record<Lang, Video[]>;
  steps: Step[];
}

/** The first one opens the first visit. */
export const TOURS: Tour[] = [
  {
    id: 'start',
    sources: [
      ['OpenStax: The periodic table', 'https://openstax.org/books/chemistry-2e/pages/2-5-the-periodic-table'],
      ['OpenStax: Nuclear structure and stability', 'https://openstax.org/books/chemistry-2e/pages/21-1-nuclear-structure-and-stability'],
      ['OpenStax: Radioactive decay', 'https://openstax.org/books/chemistry-2e/pages/21-3-radioactive-decay'],
    ],
    reading: {
      de: [
        ['LEIFIphysik: Nuklidkarte', 'https://www.leifiphysik.de/kern-teilchenphysik/radioaktivitaet-einfuehrung/grundwissen/nuklidkarte'],
      ],
      en: [
        ['US Department of Energy: Isotopes', 'https://www.energy.gov/science/doe-explainsisotopes'],
      ],
    },
    watch: {
      de: [
        ['musstewissen Chemie: Periodensystem der Elemente', 'https://www.youtube.com/watch?v=J2KJRRH0E3Y', 8],
        ['Periodic Videos: Blei (Englisch)', 'https://www.youtube.com/watch?v=2ERfPN5JLX8', 8],
      ],
      en: [
        ['Periodic Videos: Lead', 'https://www.youtube.com/watch?v=2ERfPN5JLX8', 8],
      ],
    },
    title: { de: 'Periodensystem und Nuklidkarte: wozu zwei Karten?', en: 'Periodic table and chart of nuclides: why two maps?' },
    steps: [
      {
        id: 'O-16',
        settings: { view: 'table' },
        de: 'Alles um uns besteht aus Atomen. Das Periodensystem ordnet ihre Sorten, die Elemente: Jede große Kachel ist eines.',
        en: 'Everything around us is made of atoms. The periodic table puts their kinds, the elements, in order: each large tile is one.',
      },
      {
        id: 'O-16',
        goesOn: true,
        mark: ['O', 'Pb'],
        de: 'Welches Element ein Atom ist, bestimmt die Zahl der Protonen in seinem Kern: Sauerstoff (O) hat 8, Blei (Pb) hat 82.',
        en: 'Which element an atom is depends on the number of protons in its nucleus: oxygen (O) has 8, lead (Pb) has 82.',
      },
      {
        id: 'O-16',
        goesOn: true,
        mark: ['Li', 'Na', 'K'],
        de: 'Es ist die Karte der Chemie: Was untereinander steht, verhält sich ähnlich, wie Lithium, Natrium und Kalium.',
        en: 'It is the map of chemistry: elements below each other behave alike, such as lithium, sodium and potassium.',
      },
      {
        id: 'Pb-210',
        settings: { view: 'table' },
        mark: ['Pb'],
        de: 'Im Kern stecken auch Neutronen, und ihre Zahl kann verschieden sein. Die kleinen Quadrate in der Kachel sind diese Varianten, die Isotope.',
        en: 'The nucleus also holds neutrons, and their number can differ. The small squares in the tile are these variants, the isotopes.',
      },
      {
        id: 'Pb-210',
        goesOn: true,
        mark: ['Pb-210', 'Pb-206'],
        de: 'Manche Isotope sind stabil, andere zerfallen. Blei-210 wird in drei Zerfällen zu Blei-206, und das ist stabil.',
        en: 'Some isotopes are stable, others decay. Lead-210 turns into lead-206 in three decays, and that one is stable.',
      },
      {
        id: 'Pb-210',
        goesOn: true,
        mark: ['Pb', 'Bi', 'Po'],
        play: true,
        de: 'Im Periodensystem führt der Weg von Blei über Bismut und Polonium zurück zum Blei. Was sich dabei im Kern ändert, ist kaum zu sehen.',
        en: 'In the periodic table, the way leads from lead by bismuth and polonium back to lead. What changes in the nucleus is hard to see.',
      },
      {
        id: 'Pb-210',
        settings: { view: 'flat' },
        whole: true,
        de: 'Dafür gibt es die Nuklidkarte. Hier hat jeder Kern sein eigenes Feld: Nach rechts kommen Neutronen hinzu, nach oben Protonen.',
        en: 'That is what the chart of nuclides is for. Here each nucleus has a tile of its own: neutrons are added to the right, protons upwards.',
      },
      {
        id: 'Pb-210',
        goesOn: true,
        mark: ['Pb-210', 'Bi-210', 'Po-210', 'Pb-206'],
        play: true,
        de: 'Dieselbe Reihe ist hier ein klarer Weg mit einem Anfang und einem Ziel.',
        en: 'Here, the same series is a clear path with a beginning and an end.',
      },
      {
        id: 'Pb-210',
        goesOn: true,
        mark: ['Pb-210', 'Bi-210', 'Po-210'],
        de: 'Zweimal wird aus einem Neutron ein Proton: ein Feld nach links und eines nach oben. Das ist der Beta-minus-Zerfall.',
        en: 'Twice, a neutron turns into a proton: one tile to the left and one up. This is beta minus decay.',
      },
      {
        id: 'Pb-210',
        goesOn: true,
        mark: ['Po-210', 'Pb-206'],
        de: 'Dann verliert der Kern zwei Protonen und zwei Neutronen auf einmal: zwei Felder nach links und zwei nach unten. Das ist der Alphazerfall.',
        en: 'Then the nucleus loses two protons and two neutrons at once: two tiles to the left and two down. This is alpha decay.',
      },
      {
        id: 'Pb-206',
        settings: { view: 'flat' },
        mark: ['stable'],
        whole: true,
        de: 'Die hervorgehobenen Kerne sind stabil. Sie bilden ein schmales Band, und die Zerfälle der übrigen führen zu ihm hin.',
        en: 'The highlighted nuclei are stable. They form a narrow band, and the decays of the others lead towards it.',
      },
      {
        id: 'Pb-206',
        goesOn: true,
        point: 'views',
        whole: true,
        mark: [],
        de: 'Kurz gesagt: Das Periodensystem zeigt, wie sich Stoffe verhalten, die Nuklidkarte, wie sich Kerne verwandeln. Oben kannst du zwischen beiden wechseln.',
        en: 'In short: the periodic table shows how substances behave, the chart of nuclides how nuclei change. You can switch between the two at the top.',
      },
    ],
  },
  {
    id: 'elements',
    sources: [
      ['OpenStax: The periodic table', 'https://openstax.org/books/chemistry-2e/pages/2-5-the-periodic-table'],
      ['OpenStax: Ionic bonding', 'https://openstax.org/books/chemistry-2e/pages/7-1-ionic-bonding'],
      ['OpenStax: Covalent bonding', 'https://openstax.org/books/chemistry-2e/pages/7-2-covalent-bonding'],
      ['OpenStax: Noble gases', 'https://openstax.org/books/chemistry-2e/pages/18-12-occurrence-preparation-and-properties-of-the-noble-gases'],
      ['OpenStax: Hydrocarbons', 'https://openstax.org/books/chemistry-2e/pages/20-1-hydrocarbons'],
    ],
    reading: {
      de: [
        ['LEIFIchemie: Periodensystem', 'https://www.leifichemie.de/periodensystem-der-elemente'],
        ['LEIFIchemie: Kochsalzsynthese', 'https://www.leifichemie.de/anorganische-verbindungen/salze/grundwissen/kochsalzsynthese'],
      ],
      en: [
        ['Purdue University: Mendeleev', 'https://chemed.chem.purdue.edu/genchem/history/mendeleeff.html'],
        ['American Chemical Society: Mendeleev', 'https://www.acs.org/education/whatischemistry/landmarks/mendeleev.html'],
      ],
    },
    watch: {
      de: [
        ['musstewissen Chemie: Ionen und Salze', 'https://www.youtube.com/watch?v=fTcnELa-v88', 11],
        ['Periodic Videos: Natrium (Englisch)', 'https://www.youtube.com/watch?v=7IT2I3LtlNE', 5],
      ],
      en: [
        ['Periodic Videos: Sodium', 'https://www.youtube.com/watch?v=7IT2I3LtlNE', 5],
      ],
    },
    title: { de: 'Was das Periodensystem verrät', en: 'What the periodic table tells you' },
    steps: [
      {
        id: 'H-1',
        settings: { view: 'table' },
        mark: ['H', 'He', 'Og'],
        de: 'Die Elemente sind nach der Zahl ihrer Protonen geordnet: Wasserstoff (H) hat eines, Helium (He) zwei, und so geht es weiter bis 118.',
        en: 'The elements are ordered by the number of their protons: hydrogen (H) has one, helium (He) two, and so on up to 118.',
      },
      {
        id: 'H-1',
        goesOn: true,
        mark: ['F', 'Cl', 'Br', 'I'],
        de: 'Für die Chemie zählen vor allem die äußeren Elektronen. In einer Spalte sind es meist gleich viele, und deshalb ähneln sich die Elemente darin.',
        en: 'What matters most in chemistry are the outer electrons. Within a column there are usually equally many, and so its elements are alike.',
      },
      {
        id: 'Na-23',
        settings: { view: 'table' },
        mark: ['Na'],
        de: 'Natrium (Na) hat nur ein äußeres Elektron und gibt es leicht ab. Das weiche Metall reagiert heftig mit Wasser.',
        en: 'Sodium (Na) has only one outer electron and gives it away easily. The soft metal reacts violently with water.',
      },
      {
        id: 'Na-23',
        goesOn: true,
        mark: ['Cl'],
        de: 'Chlor (Cl) fehlt genau eines, um seine Hülle zu füllen. Es ist ein giftiges Gas.',
        en: 'Chlorine (Cl) lacks just one to fill its shell. It is a poisonous gas.',
      },
      {
        id: 'Na-23',
        goesOn: true,
        mark: ['Na', 'Cl'],
        de: 'Gibt Natrium sein Elektron an Chlor ab, ziehen sich beide an. Aus zwei gefährlichen Stoffen wird Kochsalz.',
        en: 'When sodium gives its electron to chlorine, the two attract each other. Two dangerous substances become table salt.',
      },
      {
        id: 'O-16',
        settings: { view: 'table' },
        mark: ['H', 'O'],
        de: 'Sauerstoff (O) fehlen zwei Elektronen, Wasserstoff (H) eines. Darum teilen sich zwei Atome Wasserstoff Elektronen mit einem Atom Sauerstoff: H₂O, Wasser.',
        en: 'Oxygen (O) lacks two electrons, hydrogen (H) one. So two atoms of hydrogen share electrons with one atom of oxygen: H₂O, water.',
      },
      {
        id: 'O-16',
        goesOn: true,
        mark: ['C'],
        de: 'Kohlenstoff (C) kann sich viermal binden, auch an sich selbst. So entstehen lange Ketten und Ringe, das Gerüst der Stoffe, aus denen Lebewesen bestehen.',
        en: 'Carbon (C) can form four bonds, also with itself. This makes long chains and rings, the framework of the substances living things are made of.',
      },
      {
        id: 'Ne-20',
        settings: { view: 'table' },
        mark: ['He', 'Ne', 'Ar', 'Kr', 'Xe', 'Rn'],
        de: 'Ganz rechts stehen die Edelgase. Ihre äußere Hülle ist voll, und deshalb verbinden sie sich kaum mit anderen Elementen.',
        en: 'At the far right are the noble gases. Their outer shell is full, and so they hardly combine with other elements.',
      },
      {
        id: 'Ge-74',
        settings: { view: 'table' },
        mark: ['Ga', 'Ge'],
        de: 'Die Ordnung sagt sogar etwas voraus: Dmitri Mendelejew beschrieb Elemente, die noch niemand kannte. Gallium (1875) und Germanium (1886) gaben ihm recht.',
        en: 'The order even predicts something: Dmitri Mendeleev described elements that nobody knew yet. Gallium (1875) and germanium (1886) proved him right.',
      },
    ],
  },
  {
    id: 'isotopes',
    sources: [
      ['US Department of Energy: Isotopes', 'https://www.energy.gov/science/doe-explainsisotopes'],
      ['US Department of Energy: Nuclear fission', 'https://www.energy.gov/science/doe-explainsnuclear-fission'],
      ['OpenStax: Transmutation and nuclear energy', 'https://openstax.org/books/chemistry-2e/pages/21-4-transmutation-and-nuclear-energy'],
    ],
    reading: {
      de: [
        ['LEIFIphysik: Kernspaltung', 'https://www.leifiphysik.de/kern-teilchenphysik/kernspaltung-und-kernfusion/grundwissen/kernspaltung'],
        ['LEIFIphysik: Radioaktivität', 'https://www.leifiphysik.de/kern-teilchenphysik/radioaktivitaet-einfuehrung'],
      ],
      en: [
        ['OpenStax: Uses of radioisotopes', 'https://openstax.org/books/chemistry-2e/pages/21-5-uses-of-radioisotopes'],
        ['US Department of Energy: Radioactivity', 'https://www.energy.gov/science/doe-explainsradioactivity'],
      ],
    },
    watch: {
      de: [
        ['musstewissen Chemie: Was sind Isotope?', 'https://www.youtube.com/watch?v=6DqCWFC4o6w', 7],
        ['Periodic Videos: Schweres Wasser (Englisch)', 'https://www.youtube.com/watch?v=hUVzb0fzHsk', 8],
      ],
      en: [
        ['Periodic Videos: Heavy water', 'https://www.youtube.com/watch?v=hUVzb0fzHsk', 8],
      ],
    },
    title: { de: 'Isotope und Kernspaltung, kurz erklärt', en: 'Isotopes and fission in brief' },
    steps: [
      {
        id: 'H-1',
        settings: { view: 'flat' },
        mark: ['H-1', 'H-2', 'H-3'],
        de: 'Wasserstoff kommt in der Natur in drei Sorten vor. Alle haben ein Proton, sonst wären sie kein Wasserstoff.',
        en: 'Hydrogen occurs in nature in three kinds. All have one proton, or they would not be hydrogen.',
      },
      {
        id: 'H-1',
        goesOn: true,
        mark: ['H-1', 'H-2', 'H-3'],
        de: 'Der Unterschied sind die Neutronen: keines, eines oder zwei. Solche Geschwister heißen Isotope.',
        en: 'The difference is the neutrons: none, one or two. Such siblings are called isotopes.',
      },
      {
        id: 'H-1',
        goesOn: true,
        mark: ['H-3'],
        de: 'Chemisch sind sie fast gleich. Aber Wasserstoff-3, auch Tritium genannt, ist radioaktiv: Sein Kern verwandelt sich von selbst und sendet dabei Strahlung aus.',
        en: 'Chemically they are almost the same. But hydrogen-3, also called tritium, is radioactive: its nucleus changes by itself and gives off radiation.',
      },
      {
        id: 'C-14',
        settings: { view: 'flat' },
        mark: ['C-14', 'Tc-99m'],
        whole: true,
        de: 'Das macht Isotope nützlich. Sie zerfallen in einem festen Takt, wie eine Uhr, und ihre Strahlung verrät, wo sie sind.',
        en: 'This makes isotopes useful. They decay at a fixed rate, like a clock, and their radiation gives away where they are.',
      },
      {
        id: 'C-14',
        goesOn: true,
        mark: ['C-14'],
        de: 'Mit Kohlenstoff-14 bestimmt man das Alter von Funden. Dazu gibt es eine eigene Tour.',
        en: 'Carbon-14 tells the age of finds. It has a tour of its own.',
      },
      {
        id: 'C-14',
        goesOn: true,
        mark: ['Tc-99m'],
        de: 'Technetium-99m macht in der Medizin sichtbar, was im Körper geschieht. Auch dazu gibt es eine Tour.',
        en: 'In medicine, technetium-99m shows what happens inside the body. It has a tour, too.',
      },
      {
        id: 'U-235',
        settings: { view: 'flat' },
        mark: ['U-235', 'U-238'],
        de: 'Uran besteht in der Natur fast ganz aus Uran-238. Nur 0,7 Prozent sind Uran-235, und gerade dieses lässt sich von langsamen Neutronen gut spalten.',
        en: 'Natural uranium is almost entirely uranium-238. Only 0.7 per cent is uranium-235, and it is this one that slow neutrons split well.',
      },
      {
        id: 'U-235',
        goesOn: true,
        mark: ['U-235', 'Ba-141', 'Kr-92'],
        whole: true,
        de: 'Trifft ein Neutron darauf, bricht der Kern in zwei Teile, zum Beispiel Barium-141 und Krypton-92. Das ist die Kernspaltung.',
        en: 'When a neutron hits it, the nucleus breaks into two parts, for example barium-141 and krypton-92. This is nuclear fission.',
      },
      {
        id: 'U-235',
        goesOn: true,
        mark: ['U-235'],
        de: 'Dabei wird viel Energie frei, und zwei bis drei Neutronen fliegen heraus. Sie können weitere Kerne spalten: eine Kettenreaktion.',
        en: 'This releases a lot of energy, and two or three neutrons fly out. They can split more nuclei: a chain reaction.',
      },
      {
        id: 'Kr-92',
        settings: { view: 'flat' },
        mark: ['Kr-92'],
        play: true,
        de: 'Die Bruchstücke haben zu viele Neutronen und sind radioaktiv. Schritt für Schritt zerfallen sie, bis sie stabil sind.',
        en: 'The fragments have too many neutrons and are radioactive. Step by step they decay until they are stable.',
      },
    ],
  },
  {
    id: 'carbon',
    sources: [
      ['NOAA: Radioactive decay of 14C', 'https://gml.noaa.gov/ccgg/isotopes/decay.html'],
      ['Wikipedia: Radiocarbon dating', 'https://en.wikipedia.org/wiki/Radiocarbon_dating'],
      ['Südtiroler Archäologiemuseum', 'https://www.iceman.it/en/oetzi/the-iceman'],
    ],
    reading: {
      de: [
        ['LEIFIphysik: Altersbestimmung mit der Radiocarbonmethode', 'https://www.leifiphysik.de/kern-teilchenphysik/anwendungen-der-kernphysik/grundwissen/altersbestimmung-mit-der-radiocarbonmethode'],
      ],
      en: [
        ['American Chemical Society: Radiocarbon dating', 'https://www.acs.org/education/whatischemistry/landmarks/radiocarbon-dating.html'],
        ['Nobel Prize: Willard F. Libby', 'https://www.nobelprize.org/prizes/chemistry/1960/libby/facts/'],
      ],
    },
    watch: {
      de: [
        ['Periodic Videos: Kohlenstoff (Englisch)', 'https://www.youtube.com/watch?v=QuW4_bRHbUk', 10],
      ],
      en: [
        ['Periodic Videos: Carbon', 'https://www.youtube.com/watch?v=QuW4_bRHbUk', 10],
      ],
    },
    title: { de: 'Wie alt ist der Fund? Kohlenstoff-14', en: 'How old is this find? Carbon-14' },
    steps: [
      {
        id: 'C-12',
        mark: ['C-12', 'C-13'],
        de: 'Fast aller Kohlenstoff ist Kohlenstoff-12, gut ein Prozent ist Kohlenstoff-13.',
        en: 'Almost all carbon is carbon-12, and about one per cent is carbon-13.',
      },
      {
        id: 'C-12',
        goesOn: true,
        de: 'Beide sind stabil: Sie bleiben, was sie sind.',
        en: 'Both are stable: they stay what they are.',
      },
      {
        id: 'N-14',
        mark: ['N-14'],
        de: 'Hoch in der Luft treffen Neutronen aus der kosmischen Strahlung auf Stickstoff-14.',
        en: 'High up in the air, neutrons from cosmic rays hit nitrogen-14.',
      },
      {
        id: 'N-14',
        goesOn: true,
        mark: ['N-14', 'C-14'],
        de: 'Dabei fliegt ein Proton heraus, und es entsteht Kohlenstoff-14.',
        en: 'A proton is knocked out, and carbon-14 is left.',
      },
      {
        id: 'C-14',
        mark: ['C-14', 'N-14'],
        play: true,
        de: 'Kohlenstoff-14 zerfällt wieder zu Stickstoff-14, aber langsam: Nach rund 5700 Jahren ist die Hälfte noch da.',
        en: 'Carbon-14 decays back to nitrogen-14, but slowly: after about 5,700 years, half of it is still there.',
      },
      {
        id: 'C-14',
        goesOn: true,
        mark: ['C-14'],
        de: 'Pflanzen nehmen ihn mit der Luft auf, Tiere und Menschen mit der Nahrung.',
        en: 'Plants take it in from the air, animals and people with their food.',
      },
      {
        id: 'C-14',
        settings: { strip: 'amounts' },
        mark: ['C-14'],
        de: 'Stirbt ein Lebewesen, kommt kein neuer Kohlenstoff-14 mehr dazu.',
        en: 'When a living thing dies, no new carbon-14 is added.',
      },
      {
        id: 'C-14',
        goesOn: true,
        point: 'strip',
        de: 'Wer misst, wie viel übrig ist, kann das Alter ablesen: Bei der Gletschermumie Ötzi war es gut die Hälfte, also rund 5300 Jahre.',
        en: 'Whoever measures how much is left can read off the age: for Ötzi, the mummy from the glacier, it was a good half, so about 5,300 years.',
      },
      {
        id: 'C-14',
        settings: { strip: 'amounts' },
        point: 'strip',
        de: 'Schiebe den Regler unter dem Diagramm auf 50.000 Jahre: Es sind nur noch etwa 0,2 Prozent da.',
        en: 'Move the slider below the diagram to 50,000 years: only about 0.2 per cent is left.',
      },
      {
        id: 'C-14',
        goesOn: true,
        de: 'Viel weiter zurück reicht die Methode nicht.',
        en: 'The method does not reach much further back.',
      },
    ],
  },
  {
    id: 'radon',
    sources: [
      ['Bundesamt für Strahlenschutz: Radon', 'https://www.bfs.de/DE/themen/ion/umwelt/radon/radon_node.html'],
      ['WHO: Radon and health', 'https://www.who.int/news-room/fact-sheets/detail/radon-and-health'],
      ['Wikipedia: Radon', 'https://en.wikipedia.org/wiki/Radon'],
    ],
    reading: {
      de: [
        ['LEIFIphysik: Radioaktivität', 'https://www.leifiphysik.de/kern-teilchenphysik/radioaktivitaet-einfuehrung'],
      ],
      en: [
        ['US Environmental Protection Agency: Health risk of radon', 'https://www.epa.gov/radon/health-risk-radon'],
      ],
    },
    watch: {
      de: [
        ['Periodic Videos: Radon (Englisch)', 'https://www.youtube.com/watch?v=mTuC_LrEfbU', 10],
      ],
      en: [
        ['Periodic Videos: Radon', 'https://www.youtube.com/watch?v=mTuC_LrEfbU', 10],
      ],
    },
    title: { de: 'Radon im Keller', en: 'Radon in the cellar' },
    steps: [
      {
        id: 'U-238',
        mark: ['U-238'],
        de: 'In fast jedem Gestein steckt ein wenig Uran.',
        en: 'Almost every rock contains a little uranium.',
      },
      {
        id: 'U-238',
        goesOn: true,
        play: true,
        de: 'Uran-238 zerfällt seit der Entstehung der Erde, und mit ihm eine ganze Reihe anderer Nuklide.',
        en: 'Uranium-238 has been decaying since the Earth was formed, and with it a whole series of other nuclides.',
      },
      {
        id: 'Ra-226',
        mark: ['Ra-226'],
        de: 'Eines davon ist Radium-226.',
        en: 'One of them is radium-226.',
      },
      {
        id: 'Ra-226',
        goesOn: true,
        mark: ['Ra-226', 'Rn-222'],
        de: 'Aus ihm entsteht Radon, und das ist etwas Besonderes: Radon ist ein Gas und kann aus dem Gestein entweichen.',
        en: 'It turns into radon, and that is something special: radon is a gas and can escape from the rock.',
      },
      {
        id: 'Rn-222',
        mark: ['Rn-222'],
        de: 'Radon-222 lebt lange genug, um aus dem Boden durch Risse in Keller zu dringen: Seine Halbwertszeit beträgt knapp vier Tage.',
        en: 'Radon-222 lives long enough to seep from the ground through cracks into cellars: its half-life is just under four days.',
      },
      {
        id: 'Po-218',
        mark: ['Po-218', 'Pb-214', 'Bi-214', 'Po-214'],
        de: 'Atmet man die Folgeprodukte des Radons ein, bleiben sie in der Lunge hängen.',
        en: 'When people breathe in what comes from radon, it stays in the lungs.',
      },
      {
        id: 'Po-218',
        goesOn: true,
        mark: ['Po-218', 'Po-214'],
        play: true,
        de: 'Zwei von ihnen, Polonium-218 und Polonium-214, senden dort Alphateilchen aus.',
        en: 'Two of these nuclides, polonium-218 and polonium-214, emit alpha particles there.',
      },
      {
        id: 'Pb-210',
        mark: ['Rn-222'],
        de: 'Nach dem Rauchen gilt Radon als eine der wichtigsten Ursachen von Lungenkrebs.',
        en: 'After smoking, radon is considered one of the main causes of lung cancer.',
      },
      {
        id: 'Pb-210',
        goesOn: true,
        de: 'Dagegen hilft Einfaches: messen, lüften und Risse im Keller abdichten.',
        en: 'Simple things help: measuring, airing, and sealing cracks in the cellar.',
      },
    ],
  },
  {
    id: 'technetium',
    sources: [
      ['World Nuclear Association: Radioisotopes in medicine', 'https://world-nuclear.org/information-library/non-power-nuclear-applications/radioisotopes-research/radioisotopes-in-medicine'],
    ],
    reading: {
      de: [
        ['LEIFIphysik: Anwendungen der Kernphysik', 'https://www.leifiphysik.de/kern-teilchenphysik/anwendungen-der-kernphysik'],
      ],
      en: [
        ['OpenStax: Uses of radioisotopes', 'https://openstax.org/books/chemistry-2e/pages/21-5-uses-of-radioisotopes'],
      ],
    },
    watch: {
      de: [
        ['Periodic Videos: Technetium (Englisch)', 'https://www.youtube.com/watch?v=ud5c1TVkcnU', 11],
      ],
      en: [
        ['Periodic Videos: Technetium', 'https://www.youtube.com/watch?v=ud5c1TVkcnU', 11],
      ],
    },
    title: { de: 'Ein Blick in den Körper: Technetium', en: 'A look inside the body: technetium' },
    steps: [
      {
        id: 'Mo-99',
        settings: { view: 'flat' },
        mark: ['Tc-99m'],
        de: 'Ärztinnen und Ärzte brauchen ein Nuklid, das sichtbar strahlt und schnell wieder verschwindet.',
        en: 'Doctors need a nuclide whose radiation can be seen and that soon disappears again.',
      },
      {
        id: 'Mo-99',
        goesOn: true,
        mark: ['Mo-99'],
        de: 'Am Anfang steht Molybdän-99, das in Forschungsreaktoren bei der Spaltung von Uran entsteht.',
        en: 'It begins with molybdenum-99, which is made in research reactors by splitting uranium.',
      },
      {
        id: 'Mo-99',
        settings: { view: 'flat', strip: 'amounts' },
        mark: ['Mo-99'],
        point: 'strip',
        de: 'Seine Halbwertszeit von knapp drei Tagen reicht für den Weg ins Krankenhaus.',
        en: 'Its half-life of just under three days is enough for the journey to the hospital.',
      },
      {
        id: 'Mo-99',
        goesOn: true,
        mark: ['Mo-99', 'Tc-99m'],
        de: 'Dort entsteht daraus ständig Technetium-99m, das man immer wieder frisch abzapfen kann.',
        en: 'There it constantly turns into technetium-99m, which can be drawn off fresh again and again.',
      },
      {
        id: 'Tc-99m',
        settings: { view: 'flat' },
        mark: ['Tc-99m'],
        de: 'Das „m“ steht für metastabil: Der Kern hat noch überschüssige Energie.',
        en: 'The “m” stands for metastable: the nucleus still has energy to spare.',
      },
      {
        id: 'Tc-99m',
        goesOn: true,
        play: true,
        de: 'Er gibt sie als Gammastrahlung ab, die eine Kamera außerhalb des Körpers aufnimmt.',
        en: 'It gives it off as gamma rays, which a camera outside the body picks up.',
      },
      {
        id: 'Tc-99m',
        goesOn: true,
        de: 'Nach sechs Stunden ist nur noch die Hälfte da.',
        en: 'After six hours, only half is left.',
      },
      {
        id: 'Tc-99',
        settings: { view: 'flat' },
        mark: ['Tc-99'],
        de: 'Übrig bleibt Technetium-99.',
        en: 'What remains is technetium-99.',
      },
      {
        id: 'Tc-99',
        goesOn: true,
        de: 'Es lebt sehr lange und strahlt deshalb in der winzigen Menge einer Untersuchung kaum.',
        en: 'It lives for a very long time, and so the tiny amount used in an examination hardly radiates.',
      },
    ],
  },
  {
    id: 'actinium',
    sources: [
      ['Karlsruhe Nuclide Chart – a tradition in progress', 'https://doi.org/10.1051/epjn/2024009'],
      ['US Department of Energy: The Journey of Actinium-225', 'https://www.energy.gov/science/articles/journey-actinium-225-how-scientists-discovered-new-way-produce-rare-medical'],
      ['Review in PubMed Central', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11103494/'],
    ],
    reading: {
      de: [
        ['LEIFIphysik: Anwendungen der Kernphysik', 'https://www.leifiphysik.de/kern-teilchenphysik/anwendungen-der-kernphysik'],
      ],
      en: [
        ['National Cancer Institute: Radiopharmaceuticals', 'https://www.cancer.gov/news-events/cancer-currents-blog/2020/radiopharmaceuticals-cancer-radiation-therapy'],
      ],
    },
    watch: {
      de: [
        ['Periodic Videos: Actinium (Englisch)', 'https://www.youtube.com/watch?v=rKm0ShaJNFM', 5],
      ],
      en: [
        ['Periodic Videos: Actinium', 'https://www.youtube.com/watch?v=rKm0ShaJNFM', 5],
      ],
    },
    title: { de: 'Krebszellen gezielt treffen: Actinium-225', en: 'Aiming at cancer cells: actinium-225' },
    steps: [
      {
        id: 'Ac-225',
        settings: { view: 'flat' },
        mark: ['Ac-225'],
        de: 'Actinium-225 soll Krebszellen aus nächster Nähe treffen.',
        en: 'Actinium-225 is meant to hit cancer cells at close range.',
      },
      {
        id: 'Ac-225',
        goesOn: true,
        de: 'Dazu wird es an ein Molekül gebunden, das bestimmte Krebszellen erkennt und sich an sie heftet.',
        en: 'It is bound to a molecule that recognises certain cancer cells and attaches itself to them.',
      },
      {
        id: 'Ac-225',
        settings: { view: 'flat' },
        mark: ['Ac-225', 'Fr-221', 'At-217', 'Po-213'],
        play: true,
        de: 'Die gelben Kacheln zeigen, warum gerade dieses Nuklid: Auf dem Weg zu Bismut-209 sendet die Reihe vier Alphateilchen aus.',
        en: 'The yellow tiles show why this nuclide was chosen: on the way to bismuth-209, the series emits four alpha particles.',
      },
      {
        id: 'Ac-225',
        goesOn: true,
        de: 'Sie kommen im Gewebe höchstens einen Zehntelmillimeter weit und schonen so die Umgebung.',
        en: 'In tissue they travel no more than a tenth of a millimetre, which spares the surroundings.',
      },
      {
        id: 'Bi-213',
        settings: { view: 'flat' },
        mark: ['Bi-213', 'Pb-209'],
        de: 'Nur zwei Schritte der Hauptreihe sind Beta-Zerfälle, dieser hier und der von Blei-209.',
        en: 'Only two steps of the main series are beta decays, this one and that of lead-209.',
      },
      {
        id: 'Bi-213',
        goesOn: true,
        mark: ['Bi-213', 'Po-213'],
        de: 'Nach Bismut-213 folgt Polonium-213: Es zerfällt schon nach Millionstelsekunden.',
        en: 'After bismuth-213 comes polonium-213, which decays within millionths of a second.',
      },
      {
        id: 'Th-229',
        settings: { view: 'flat' },
        mark: ['Ac-225'],
        de: 'Actinium-225 ist knapp.',
        en: 'Actinium-225 is scarce.',
      },
      {
        id: 'Th-229',
        goesOn: true,
        mark: ['Th-229', 'U-233'],
        de: 'Ein großer Teil stammt aus Thorium-229, das aus altem Uran-233 gewonnen wird.',
        en: 'Much of it comes from thorium-229, which is extracted from old uranium-233.',
      },
      {
        id: 'Th-229',
        goesOn: true,
        de: 'Noch werden die Medikamente in Studien erprobt (Stand 2026).',
        en: 'The medicines are still being tested in trials (as of 2026).',
      },
    ],
  },
  {
    id: 'clock',
    sources: [
      ['Karlsruhe Nuclide Chart – a tradition in progress', 'https://doi.org/10.1051/epjn/2024009'],
      ['Physics Magazine 17, 71', 'https://physics.aps.org/articles/v17/71'],
      ['TU Wien: Atomkern mit Laser angeregt', 'https://www.tuwien.at/tu-wien/aktuelles/news/news/lange-erhoffter-durchbruch-erstmals-atomkern-mit-laser-angeregt'],
    ],
    reading: {
      de: [
        ['TU Wien: Die erste selbststabilisierende Atomkernuhr', 'https://www.tuwien.at/tu-wien/aktuelles/news/die-erste-selbststabilisierende-atomkernuhr-tickt-in-wien'],
      ],
      en: [
        ['TU Wien: The first stand-alone nuclear clock', 'https://www.tuwien.at/en/tu-wien/news/news/die-erste-selbststabilisierende-atomkernuhr-tickt-in-wien'],
      ],
    },
    watch: {
      de: [
        ['Breaking Lab: Kernuhr (noch vor der ersten Uhr)', 'https://www.youtube.com/watch?v=yT3fZun6rmo', 10],
      ],
      en: [
        ['PBS Space Time: The first nuclear clocks', 'https://www.youtube.com/watch?v=mkxTZFecvJU', 18],
      ],
    },
    title: { de: 'Die Uhr im Atomkern: Thorium-229', en: 'The clock in the nucleus: thorium-229' },
    steps: [
      {
        id: 'Th-229',
        settings: { view: 'flat' },
        mark: ['Th-229'],
        de: 'Thorium-229 zerfällt gemächlich, mit einer Halbwertszeit von rund 7900 Jahren.',
        en: 'Thorium-229 decays at a leisurely pace, with a half-life of about 7,900 years.',
      },
      {
        id: 'Th-229',
        goesOn: true,
        de: 'Berühmt ist es für etwas anderes: einen zweiten Zustand seines Kerns, der fast dieselbe Energie hat.',
        en: 'It is famous for something else: a second state of its nucleus with almost the same energy.',
      },
      {
        id: 'Th-229m',
        settings: { view: 'flat' },
        mark: ['Th-229'],
        de: 'Dieser Zustand liegt nur gut 8 Elektronenvolt höher.',
        en: 'This state lies only a little over 8 electronvolts higher.',
      },
      {
        id: 'Th-229m',
        goesOn: true,
        de: 'Bei anderen Kernen ist es meist mindestens tausendmal so viel.',
        en: 'In other nuclei it is usually at least a thousand times as much.',
      },
      {
        id: 'Th-229m',
        goesOn: true,
        de: 'So wenig Energie kann ein Laser liefern.',
        en: 'So little energy can come from a laser.',
      },
      {
        id: 'Th-229m',
        settings: { view: 'flat' },
        mark: ['Th-229'],
        de: 'Ein einzelnes Thoriumatom gibt die Energie in Millionstelsekunden an eines seiner Elektronen ab.',
        en: 'A single thorium atom passes the energy to one of its electrons within millionths of a second.',
      },
      {
        id: 'Th-229m',
        goesOn: true,
        de: 'In einem passenden Kristall geht das nicht: Dort lebt der Zustand im Mittel rund zehn Minuten.',
        en: 'In a suitable crystal it cannot: there the state lives for about ten minutes on average.',
      },
      {
        id: 'Th-229',
        settings: { view: 'flat' },
        mark: ['Th-229'],
        de: '2024 berichteten Forschende aus Wien und Braunschweig, dass sie den Kern erstmals mit einem Laser angeregt haben.',
        en: 'In 2024, researchers from Vienna and Braunschweig reported that they had excited the nucleus with a laser for the first time.',
      },
      {
        id: 'Th-229',
        goesOn: true,
        de: 'Daraus wurde eine Uhr, die sich selbst regelt (Stand 2026). Sie könnte noch genauer werden als heutige Atomuhren, denn Störungen von außen erreichen den Kern kaum.',
        en: 'This has become a clock that keeps itself stable (as of 2026). It could become even more accurate than today’s atomic clocks, because disturbances from outside hardly reach the nucleus.',
      },
    ],
  },
  {
    id: 'reactor',
    sources: [
      ['World Nuclear Association: Physics of nuclear energy', 'https://world-nuclear.org/information-library/nuclear-fuel-cycle/introduction/physics-of-nuclear-energy'],
      ['Bundesamt für Strahlenschutz: Tschornobyl', 'https://www.bfs.de/SharedDocs/Pressemitteilungen/BfS/DE/2026/009.html'],
    ],
    reading: {
      de: [
        ['LEIFIphysik: Kernspaltung', 'https://www.leifiphysik.de/kern-teilchenphysik/kernspaltung-und-kernfusion/grundwissen/kernspaltung'],
      ],
      en: [
        ['OpenStax: Transmutation and nuclear energy', 'https://openstax.org/books/chemistry-2e/pages/21-4-transmutation-and-nuclear-energy'],
      ],
    },
    watch: {
      de: [
        ['Periodic Videos: Uran (Englisch)', 'https://www.youtube.com/watch?v=B8vVZTvJNGk', 6],
      ],
      en: [
        ['Periodic Videos: Uranium', 'https://www.youtube.com/watch?v=B8vVZTvJNGk', 6],
      ],
    },
    title: { de: 'Was im Kernkraftwerk geschieht', en: 'What happens in a nuclear power station' },
    steps: [
      {
        id: 'U-235',
        settings: { view: 'flat' },
        mark: ['U-235'],
        de: 'Nur 0,7 Prozent des Urans in der Natur sind Uran-235.',
        en: 'Only 0.7 per cent of natural uranium is uranium-235.',
      },
      {
        id: 'U-235',
        goesOn: true,
        de: 'Trifft ein langsames Neutron darauf, spaltet sich der Kern.',
        en: 'When a slow neutron hits it, the nucleus splits.',
      },
      {
        id: 'U-235',
        goesOn: true,
        de: 'Dabei werden Energie und zwei bis drei neue Neutronen frei: die Kettenreaktion.',
        en: 'This releases energy and two or three new neutrons: the chain reaction.',
      },
      {
        id: 'Kr-92',
        settings: { view: 'flat' },
        mark: ['Kr-92', 'Kr-86'],
        de: 'Die Bruchstücke liegen weit rechts der stabilen Nuklide, wie Krypton-92: Sie haben zu viele Neutronen.',
        en: 'The fragments lie far to the right of the stable nuclides, like krypton-92: they have too many neutrons.',
      },
      {
        id: 'Kr-92',
        goesOn: true,
        play: true,
        de: 'In vielen Beta-Zerfällen nähern sie sich der Stabilität.',
        en: 'In many beta decays they come closer to stability.',
      },
      {
        id: 'Kr-92',
        goesOn: true,
        de: 'Deshalb strahlt und heizt der Brennstoff auch nach dem Abschalten.',
        en: 'That is why the fuel goes on radiating and heating after the reactor is shut down.',
      },
      {
        id: 'Cs-137',
        settings: { view: 'flat' },
        mark: ['Cs-137'],
        de: 'Manche Spaltprodukte bleiben für Generationen gefährlich.',
        en: 'Some fission products stay dangerous for generations.',
      },
      {
        id: 'Cs-137',
        goesOn: true,
        de: 'Caesium-137 hat eine Halbwertszeit von 30 Jahren; nach dem Unfall von Tschernobyl gelangte es bis nach Mitteleuropa.',
        en: 'Caesium-137 has a half-life of 30 years; after the accident at Chernobyl it reached as far as Central Europe.',
      },
      {
        id: 'U-239',
        settings: { view: 'flat' },
        mark: ['U-238', 'U-239'],
        de: 'Das häufige Uran-238 fängt Neutronen ein und wird zu Uran-239.',
        en: 'The abundant uranium-238 captures neutrons and becomes uranium-239.',
      },
      {
        id: 'U-239',
        goesOn: true,
        mark: ['U-239', 'Np-239', 'Pu-239'],
        play: true,
        de: 'Zwei Beta-Zerfälle später ist daraus Plutonium-239 geworden, das sich ebenfalls spalten lässt.',
        en: 'Two beta decays later it has turned into plutonium-239, which can be split as well.',
      },
      {
        id: 'Pu-239',
        settings: { view: 'flat', strip: 'amounts' },
        mark: ['Pu-239'],
        point: 'strip',
        de: 'Plutonium-239 hat eine Halbwertszeit von rund 24.000 Jahren.',
        en: 'Plutonium-239 has a half-life of about 24,000 years.',
      },
      {
        id: 'Pu-239',
        goesOn: true,
        de: 'Auch deshalb muss ein Endlager so lange halten.',
        en: 'This is one reason why a final repository has to last so long.',
      },
    ],
  },
  {
    id: 'edge',
    sources: [
      ['Physics World: Bismuth breaks half-life record', 'https://physicsworld.com/a/bismuth-breaks-half-life-record-for-alpha-decay/'],
      ['Wikipedia: Primordial nuclide', 'https://en.wikipedia.org/wiki/Primordial_nuclide'],
      ['Wikipedia: Oganesson', 'https://en.wikipedia.org/wiki/Oganesson'],
      ['Wikipedia: Island of stability', 'https://en.wikipedia.org/wiki/Island_of_stability'],
    ],
    reading: {
      de: [
        ['Welt der Physik: Die Erzeugung superschwerer Elemente', 'https://www.weltderphysik.de/gebiet/teilchen/hadronen-und-kernphysik/elemententstehung-und-erzeugung/die-erzeugung-superschwerer-elemente/'],
        ['Welt der Physik: An die Grenzen der Nuklidkarte', 'https://www.weltderphysik.de/gebiet/teilchen/hadronen-und-kernphysik/wir-gehen-an-die-grenzen-der-nuklidkarte/'],
      ],
      en: [
        ['Nature: Extreme chemistry', 'https://www.nature.com/articles/d41586-019-00285-9'],
        ['GSI: New elements', 'https://www.gsi.de/en/researchaccelerators/research_an_overview/new_elements'],
      ],
    },
    watch: {
      de: [
        ['Periodic Videos: Oganesson (Englisch)', 'https://www.youtube.com/watch?v=VMv44bIBdQI', 8],
      ],
      en: [
        ['Periodic Videos: Oganesson', 'https://www.youtube.com/watch?v=VMv44bIBdQI', 8],
      ],
    },
    title: { de: 'Wo die Karte aufhört', en: 'Where the chart ends' },
    steps: [
      {
        id: 'Pb-208',
        settings: { view: 'flat' },
        mark: ['Pb-208'],
        de: 'Blei-208 ist das schwerste stabile Nuklid.',
        en: 'Lead-208 is the heaviest stable nuclide.',
      },
      {
        id: 'Pb-208',
        goesOn: true,
        de: 'Es hat 82 Protonen und 126 Neutronen, zwei magische Zahlen: Bei ihnen halten Kerne besonders gut zusammen.',
        en: 'It has 82 protons and 126 neutrons, two magic numbers: with these, nuclei hold together especially well.',
      },
      {
        id: 'Bi-209',
        settings: { view: 'flat' },
        mark: ['Bi-209'],
        de: 'Bismut-209 galt lange als stabil.',
        en: 'Bismuth-209 was long thought to be stable.',
      },
      {
        id: 'Bi-209',
        goesOn: true,
        de: 'Erst 2003 wurde gemessen, dass es zerfällt, in unvorstellbar langer Zeit: mehr als eine Milliarde Mal so lang wie das Alter des Weltalls.',
        en: 'Only in 2003 was it found to decay, in an unimaginably long time: more than a billion times the age of the universe.',
      },
      {
        id: 'U-238',
        settings: { view: 'space' },
        de: 'Dahinter lebt fast nichts lange.',
        en: 'Beyond it, hardly anything lives long.',
      },
      {
        id: 'U-238',
        goesOn: true,
        mark: ['Th-232', 'U-235', 'U-238'],
        de: 'In 3D ragen vor allem Thorium und Uran noch wie eine Insel auf.',
        en: 'In 3D, mainly thorium and uranium still rise like an island.',
      },
      {
        id: 'U-238',
        goesOn: true,
        de: 'Thorium-232, Uran-235 und Uran-238 sind seit der Entstehung der Erde da.',
        en: 'Thorium-232, uranium-235 and uranium-238 have been here since the Earth was formed.',
      },
      {
        id: 'Og-294',
        settings: { view: 'flat' },
        mark: ['Og-294'],
        de: 'Am Ende steht Oganesson-294 mit 118 Protonen.',
        en: 'At the end stands oganesson-294 with 118 protons.',
      },
      {
        id: 'Og-294',
        goesOn: true,
        play: true,
        de: 'Nur wenige Atome wurden je erzeugt, und jedes zerfiel nach etwa einer Tausendstelsekunde.',
        en: 'Only a few atoms have ever been made, and each decayed after about a thousandth of a second.',
      },
      {
        id: 'Fl-289',
        settings: { view: 'flat' },
        mark: ['Fl-289'],
        de: 'Mit mehr Neutronen leben die schwersten Kerne etwas länger.',
        en: 'With more neutrons, the heaviest nuclei live a little longer.',
      },
      {
        id: 'Fl-289',
        goesOn: true,
        whole: true,
        de: 'Um 184 Neutronen, rechts vom heutigen Rand der Karte, erwartet man eine „Insel der Stabilität“.',
        en: 'Around 184 neutrons, to the right of today’s edge of the chart, an “island of stability” is expected.',
      },
      {
        id: 'Fl-289',
        goesOn: true,
        de: 'Erreicht hat sie noch niemand.',
        en: 'Nobody has reached it yet.',
      },
    ],
  },
  {
    id: 'sun',
    area: 'sun',
    sources: [
      ['Wikipedia: Proton–proton chain', 'https://en.wikipedia.org/wiki/Proton%E2%80%93proton_chain'],
      ['Wikipedia: CNO cycle', 'https://en.wikipedia.org/wiki/CNO_cycle'],
    ],
    reading: {
      de: [
        ['Welt der Physik: Sterne', 'https://www.weltderphysik.de/gebiet/universum/sterne/'],
      ],
      en: [
        ['US Department of Energy: Fusion reactions', 'https://www.energy.gov/science/doe-explainsfusion-reactions'],
        ['NASA: The Sun', 'https://science.nasa.gov/sun/facts/'],
      ],
    },
    watch: {
      de: [
        ['Terra X Lesch & Co: Energiequelle der Sonne', 'https://www.youtube.com/watch?v=s969R45coyY', 13],
      ],
      en: [
        ['UNSW Physics: The proton-proton chain', 'https://www.youtube.com/watch?v=vCD3ca_W8z8', 4],
      ],
    },
    title: { de: 'Wie die Sonne brennt', en: 'How the Sun burns' },
    steps: [
      {
        id: 'H-1',
        settings: { view: 'flat' },
        de: 'Im Innern der Sonne stoßen ständig Protonen zusammen.',
        en: 'Inside the Sun, protons collide all the time.',
      },
      {
        id: 'H-1',
        goesOn: true,
        way: [['H-1', 'H-2']],
        de: 'Fast nie bleiben zwei als Wasserstoff-2 beieinander: Ein Proton wartet darauf im Mittel Milliarden Jahre.',
        en: 'Two of them almost never stay together as hydrogen-2: a proton waits billions of years for that on average.',
      },
      {
        id: 'H-1',
        goesOn: true,
        de: 'Deshalb brennt die Sonne so lange.',
        en: 'This is why the Sun burns for so long.',
      },
      {
        id: 'He-3',
        settings: { view: 'flat' },
        way: [['H-2', 'He-3']],
        de: 'Danach geht es schnell: Wasserstoff-2 nimmt nach Sekunden ein weiteres Proton auf und wird zu Helium-3.',
        en: 'Then it goes quickly: within seconds, hydrogen-2 takes up another proton and becomes helium-3.',
      },
      {
        id: 'He-3',
        goesOn: true,
        way: [['He-3', 'He-4']],
        de: 'Treffen sich zwei davon, entsteht Helium-4, und zwei Protonen werden wieder frei.',
        en: 'When two of these meet, they make helium-4 and set two protons free again.',
      },
      {
        id: 'He-3',
        goesOn: true,
        de: 'Das ist der Hauptweg.',
        en: 'This is the main path.',
      },
      {
        id: 'Be-7',
        settings: { view: 'flat' },
        way: [['He-3', 'Be-7']],
        de: 'Manchmal trifft Helium-3 stattdessen auf Helium-4.',
        en: 'Sometimes helium-3 meets helium-4 instead.',
      },
      {
        id: 'Be-7',
        goesOn: true,
        way: [['Be-7', 'Li-7'], ['Li-7', 'He-4']],
        de: 'Daraus wird Beryllium-7, dann Lithium-7, und mit einem weiteren Proton entstehen zwei Kerne Helium-4.',
        en: 'They make beryllium-7, which becomes lithium-7, and with one more proton this turns into two nuclei of helium-4.',
      },
      {
        id: 'B-8',
        settings: { view: 'flat' },
        way: [['Be-7', 'B-8']],
        de: 'Ganz selten nimmt Beryllium-7 ein Proton auf und wird zu Bor-8.',
        en: 'Very rarely, beryllium-7 takes up a proton and becomes boron-8.',
      },
      {
        id: 'B-8',
        goesOn: true,
        way: [['B-8', 'Be-8'], ['Be-8', 'He-4']],
        de: 'Wichtig ist dieser Weg für die Forschung: Die Neutrinos aus dem Zerfall von Bor-8 haben so viel Energie, dass Detektoren auf der Erde sie nachweisen.',
        en: 'This path matters to research: the neutrinos from the decay of boron-8 have so much energy that detectors on Earth can find them.',
      },
      {
        id: 'C-12',
        settings: { view: 'flat' },
        way: [['C-12', 'N-13'], ['N-13', 'C-13'], ['C-13', 'N-14'], ['N-14', 'O-15'], ['O-15', 'N-15'], ['N-15', 'C-12']],
        de: 'Etwa ein Prozent der Energie kommt aus einem Kreislauf.',
        en: 'About one per cent of the energy comes from a cycle.',
      },
      {
        id: 'C-12',
        goesOn: true,
        de: 'Kohlenstoff-12 nimmt nacheinander vier Protonen auf.',
        en: 'Carbon-12 takes up four protons, one after the other.',
      },
      {
        id: 'C-12',
        goesOn: true,
        de: 'Am Ende sind Helium-4 und wieder Kohlenstoff-12 da.',
        en: 'In the end there are helium-4 and, once more, carbon-12.',
      },
      {
        id: 'C-12',
        goesOn: true,
        de: 'In schwereren Sternen ist das der Hauptweg.',
        en: 'In heavier stars this is the main path.',
      },
    ],
  },
  {
    id: 'gold',
    area: 'gold',
    sources: [
      ['Wikipedia: r-process', 'https://en.wikipedia.org/wiki/R-process'],
      ['Wikipedia: GW170817', 'https://en.wikipedia.org/wiki/GW170817'],
    ],
    reading: {
      de: [
        ['Welt der Physik: Verschmelzende Neutronensterne als Reaktor', 'https://www.weltderphysik.de/gebiet/universum/nachrichten/2019/verschmelzende-neutronensterne-als-reaktor/'],
      ],
      en: [
        ['Max Planck Society: The alchemy of merging neutron stars', 'https://www.mpg.de/14032050/1018-astr-053792-the-alchemy-of-merging-neutron-stars'],
      ],
    },
    watch: {
      de: [
        ['Terra X Lesch & Co: Woher stammt das Gold auf der Erde?', 'https://www.youtube.com/watch?v=Zb1HWzFEo6A', 13],
      ],
      en: [
        ['UC Berkeley: Origins of the Universe’s gold', 'https://www.youtube.com/watch?v=kLifYa9dwj0', 3],
      ],
    },
    title: { de: 'Der Weg zum Gold', en: 'The way to gold' },
    steps: [
      {
        id: 'Ni-78',
        settings: { view: 'flat' },
        de: 'Verschmelzen zwei Neutronensterne, gibt es Neutronen im Überfluss.',
        en: 'When two neutron stars merge, there are neutrons in abundance.',
      },
      {
        id: 'Ni-78',
        goesOn: true,
        way: [['Ni-78', 'Cu-79'], ['Cu-79', 'Zn-80']],
        de: 'Kerne fangen in Sekunden viele davon ein; dazwischen wird immer wieder ein Neutron zum Proton.',
        en: 'Nuclei capture many of them within seconds; in between, a neutron turns into a proton again and again.',
      },
      {
        id: 'Ni-78',
        goesOn: true,
        de: 'Bei 50 Neutronen, einer magischen Zahl, stockt es.',
        en: 'At 50 neutrons, a magic number, things are held up.',
      },
      {
        id: 'Cd-130',
        settings: { view: 'flat' },
        way: [['Zn-80', 'Ag-129'], ['Ag-129', 'Cd-130'], ['Cd-130', 'In-131']],
        de: 'Dann geht es schnell weiter bis zum nächsten Stau bei 82 Neutronen.',
        en: 'Then it goes on quickly to the next hold-up at 82 neutrons.',
      },
      {
        id: 'Cd-130',
        goesOn: true,
        de: 'Was hier liegen bleibt, wird später vor allem zu Tellur und Xenon.',
        en: 'What is left here later turns mostly into tellurium and xenon.',
      },
      {
        id: 'W-197',
        settings: { view: 'flat' },
        way: [['In-131', 'W-197']],
        de: 'Der dritte Stau liegt bei 126 Neutronen, so weit rechts, dass er vom Rand der Karte fällt: Diese Kerne mit etwa 66 bis 70 Protonen hat noch niemand gesehen.',
        en: 'The third hold-up is at 126 neutrons, so far to the right that it is off the chart: nobody has seen these nuclei, with about 66 to 70 protons, yet.',
      },
      {
        id: 'W-197',
        goesOn: true,
        de: 'Der Pfeil kürzt den Weg deshalb ab.',
        en: 'So the arrow takes a short cut.',
      },
      {
        id: 'W-197',
        goesOn: true,
        de: 'Hier sammeln sich Kerne mit Massen um 195.',
        en: 'Nuclei with masses around 195 gather here.',
      },
      {
        id: 'W-197',
        settings: { view: 'flat' },
        de: 'Sind die Neutronen verbraucht, zerfallen die Kerne.',
        en: 'Once the neutrons are used up, the nuclei decay.',
      },
      {
        id: 'W-197',
        goesOn: true,
        play: true,
        de: 'Von Masse 197 führt ein Betazerfall nach dem anderen zu Gold, dem einzigen stabilen Kern mit dieser Masse.',
        en: 'From mass 197, one beta decay after another leads to gold, the only stable nucleus with this mass.',
      },
      {
        id: 'U-238',
        settings: { view: 'flat' },
        de: 'Die allerschwersten Kerne spalten sich, und ihre Bruchstücke fangen wieder Neutronen ein.',
        en: 'The very heaviest nuclei split, and their fragments capture neutrons again.',
      },
      {
        id: 'U-238',
        goesOn: true,
        de: 'Uran und Thorium bleiben übrig.',
        en: 'Uranium and thorium are left.',
      },
      {
        id: 'U-238',
        goesOn: true,
        de: '2017 wurde erstmals beobachtet, wie zwei Neutronensterne verschmelzen; ihr Licht zeigte frisch entstandene schwere Elemente.',
        en: 'In 2017, two neutron stars were seen to merge for the first time; their light showed newly made heavy elements.',
      },
    ],
  },
  {
    id: 'fuel',
    area: 'fuel',
    sources: [
      ['World Nuclear Association: Physics of nuclear energy', 'https://world-nuclear.org/information-library/nuclear-fuel-cycle/introduction/physics-of-nuclear-energy'],
      ['World Nuclear Association: Thorium', 'https://world-nuclear.org/information-library/current-and-future-generation/thorium'],
    ],
    reading: {
      de: [
        ['LEIFIphysik: Kernspaltung', 'https://www.leifiphysik.de/kern-teilchenphysik/kernspaltung-und-kernfusion/grundwissen/kernspaltung'],
      ],
      en: [
        ['World Nuclear Association: What is uranium?', 'https://world-nuclear.org/information-library/nuclear-fuel-cycle/introduction/what-is-uranium-how-does-it-work'],
        ['OpenStax: Transmutation and nuclear energy', 'https://openstax.org/books/chemistry-2e/pages/21-4-transmutation-and-nuclear-energy'],
      ],
    },
    watch: {
      de: [
        ['Periodic Videos: Plutonium (Englisch)', 'https://www.youtube.com/watch?v=89UNPdNtOoE', 17],
      ],
      en: [
        ['Periodic Videos: Plutonium', 'https://www.youtube.com/watch?v=89UNPdNtOoE', 17],
      ],
    },
    title: { de: 'Wie Brennstoff entsteht', en: 'How fuel is made' },
    steps: [
      {
        id: 'U-235',
        settings: { view: 'flat' },
        mark: ['U-235'],
        de: 'Uran-235 ist der einzige Kern, der in der Natur in nennenswerter Menge vorkommt und den langsame Neutronen gut spalten.',
        en: 'Uranium-235 is the only nucleus found in nature in more than traces that slow neutrons split well.',
      },
      {
        id: 'U-235',
        goesOn: true,
        de: 'Davon gibt es wenig.',
        en: 'There is little of it.',
      },
      {
        id: 'U-235',
        goesOn: true,
        mark: ['U-238', 'Th-232'],
        de: 'Aus zwei häufigeren Kernen kann aber im Reaktor neuer Spaltstoff werden.',
        en: 'But in a reactor, two more abundant nuclei can turn into new fissile material.',
      },
      {
        id: 'U-238',
        settings: { view: 'flat' },
        way: [['U-238', 'U-239']],
        de: 'Uran-238 fängt ein Neutron ein und wird zu Uran-239.',
        en: 'Uranium-238 captures a neutron and becomes uranium-239.',
      },
      {
        id: 'U-238',
        goesOn: true,
        way: [['U-239', 'Np-239'], ['Np-239', 'Pu-239']],
        de: 'Nach zwei Betazerfällen, in wenigen Tagen, ist es Plutonium-239.',
        en: 'After two beta decays, within a few days, it is plutonium-239.',
      },
      {
        id: 'U-238',
        goesOn: true,
        de: 'Ein guter Teil der Energie eines Reaktors stammt daraus.',
        en: 'A good part of a reactor’s energy comes from this.',
      },
      {
        id: 'Pu-240',
        settings: { view: 'flat' },
        mark: ['Pu-239'],
        de: 'Nicht jedes Neutron spaltet Plutonium-239.',
        en: 'Not every neutron splits plutonium-239.',
      },
      {
        id: 'Pu-240',
        goesOn: true,
        way: [['Pu-239', 'Pu-240']],
        de: 'Manchmal fängt es das Neutron nur ein und wird zu Plutonium-240.',
        en: 'Sometimes it only captures the neutron and becomes plutonium-240.',
      },
      {
        id: 'Pu-240',
        goesOn: true,
        way: [['Pu-240', 'Pu-241']],
        de: 'Mit einem weiteren entsteht Plutonium-241, das sich wieder gut spalten lässt.',
        en: 'One more makes plutonium-241, which again splits well.',
      },
      {
        id: 'Th-232',
        settings: { view: 'flat' },
        way: [['Th-232', 'Th-233'], ['Th-233', 'Pa-233'], ['Pa-233', 'U-233']],
        de: 'Mit Thorium-232 geht es ebenso: Es fängt ein Neutron ein und wird über Protactinium-233 zu Uran-233.',
        en: 'Thorium-232 does the same: it captures a neutron and becomes uranium-233 by way of protactinium-233.',
      },
      {
        id: 'Th-232',
        goesOn: true,
        de: 'Reaktoren mit Thorium gab es bisher vor allem als Versuch.',
        en: 'So far, reactors running on thorium have mostly been experiments.',
      },
    ],
  },
];
