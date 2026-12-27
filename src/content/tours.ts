import type { Lang } from '../model/format.ts';
import type { Settings } from '../settings.ts';

export interface Step {
  /** The nuclide it is about. */
  id: string;
  /** What else to change; a step without it goes back to the chain below the chart. */
  settings?: Partial<Pick<Settings, 'strip' | 'view' | 'colour' | 'height'>>;
  play?: true;
  de: string;
  en: string;
}

export interface Tour {
  id: string;
  title: Record<Lang, string>;
  /** Where the statements come from that the chart's own data does not show: name and address. */
  sources: [name: string, url: string][];
  steps: Step[];
}

export const TOURS: Tour[] = [
  {
    id: 'carbon',
    sources: [
      ['NOAA: Radioactive decay of 14C', 'https://gml.noaa.gov/ccgg/isotopes/decay.html'],
      ['Wikipedia: Radiocarbon dating', 'https://en.wikipedia.org/wiki/Radiocarbon_dating'],
      ['Südtiroler Archäologiemuseum', 'https://www.iceman.it/en/oetzi/the-iceman'],
    ],
    title: { de: 'Wie alt ist der Fund? Kohlenstoff-14', en: 'How old is this find? Carbon-14' },
    steps: [
      {
        id: 'C-12',
        de: 'Fast aller Kohlenstoff ist Kohlenstoff-12, gut ein Prozent ist Kohlenstoff-13. Beide sind stabil: Sie bleiben, was sie sind.',
        en: 'Almost all carbon is carbon-12, and about one per cent is carbon-13. Both are stable: they stay what they are.',
      },
      {
        id: 'N-14',
        de: 'Hoch in der Luft treffen Neutronen aus der kosmischen Strahlung auf Stickstoff-14. Dabei fliegt ein Proton heraus, und es entsteht Kohlenstoff-14.',
        en: 'High up in the air, neutrons from cosmic rays hit nitrogen-14. A proton is knocked out, and carbon-14 is left.',
      },
      {
        id: 'C-14',
        play: true,
        de: 'Kohlenstoff-14 zerfällt wieder zu Stickstoff-14, aber langsam: Nach rund 5700 Jahren ist die Hälfte noch da. Pflanzen nehmen ihn mit der Luft auf, Tiere und Menschen mit der Nahrung.',
        en: 'Carbon-14 decays back to nitrogen-14, but slowly: after about 5,700 years, half of it is still there. Plants take it in from the air, animals and people with their food.',
      },
      {
        id: 'C-14',
        settings: { strip: 'amounts' },
        de: 'Stirbt ein Lebewesen, kommt kein neuer Kohlenstoff-14 mehr dazu. Wer misst, wie viel übrig ist, kann das Alter ablesen: Bei der Gletschermumie Ötzi war es gut die Hälfte, also rund 5300 Jahre.',
        en: 'When a living thing dies, no new carbon-14 is added. Whoever measures how much is left can read off the age: for Ötzi, the mummy from the glacier, it was a good half, so about 5,300 years.',
      },
      {
        id: 'C-14',
        settings: { strip: 'amounts' },
        de: 'Schiebe den Regler unter dem Diagramm auf 50.000 Jahre: Es sind nur noch etwa 0,2 Prozent da. Viel weiter zurück reicht die Methode nicht.',
        en: 'Move the slider below the diagram to 50,000 years: only about 0.2 per cent is left. The method does not reach much further back.',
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
    title: { de: 'Radon im Keller', en: 'Radon in the cellar' },
    steps: [
      {
        id: 'U-238',
        play: true,
        de: 'In fast jedem Gestein steckt ein wenig Uran. Uran-238 zerfällt seit der Entstehung der Erde, und mit ihm eine ganze Reihe anderer Nuklide.',
        en: 'Almost every rock contains a little uranium. Uranium-238 has been decaying since the Earth was formed, and with it a whole series of other nuclides.',
      },
      {
        id: 'Ra-226',
        de: 'Eines davon ist Radium-226. Aus ihm entsteht Radon, und das ist etwas Besonderes: Radon ist ein Gas und kann aus dem Gestein entweichen.',
        en: 'One of them is radium-226. It turns into radon, and that is something special: radon is a gas and can escape from the rock.',
      },
      {
        id: 'Rn-222',
        de: 'Radon-222 lebt lange genug, um aus dem Boden durch Risse in Keller zu dringen: Seine Halbwertszeit beträgt knapp vier Tage.',
        en: 'Radon-222 lives long enough to seep from the ground through cracks into cellars: its half-life is just under four days.',
      },
      {
        id: 'Po-218',
        play: true,
        de: 'Atmet man die Folgeprodukte des Radons ein, bleiben sie in der Lunge hängen. Zwei von ihnen, Polonium-218 und Polonium-214, senden dort Alphateilchen aus.',
        en: 'When people breathe in what comes from radon, it stays in the lungs. Two of these nuclides, polonium-218 and polonium-214, emit alpha particles there.',
      },
      {
        id: 'Pb-210',
        de: 'Nach dem Rauchen gilt Radon als eine der wichtigsten Ursachen von Lungenkrebs. Dagegen hilft Einfaches: messen, lüften und Risse im Keller abdichten.',
        en: 'After smoking, radon is considered one of the main causes of lung cancer. Simple things help: measuring, airing, and sealing cracks in the cellar.',
      },
    ],
  },
  {
    id: 'technetium',
    sources: [
      ['World Nuclear Association: Radioisotopes in medicine', 'https://world-nuclear.org/information-library/non-power-nuclear-applications/radioisotopes-research/radioisotopes-in-medicine'],
    ],
    title: { de: 'Ein Blick in den Körper: Technetium', en: 'A look inside the body: technetium' },
    steps: [
      {
        id: 'Mo-99',
        de: 'Ärztinnen und Ärzte brauchen ein Nuklid, das sichtbar strahlt und schnell wieder verschwindet. Am Anfang steht Molybdän-99, das in Forschungsreaktoren bei der Spaltung von Uran entsteht.',
        en: 'Doctors need a nuclide whose radiation can be seen and that soon disappears again. It begins with molybdenum-99, which is made in research reactors by splitting uranium.',
      },
      {
        id: 'Mo-99',
        settings: { strip: 'amounts' },
        de: 'Seine Halbwertszeit von knapp drei Tagen reicht für den Weg ins Krankenhaus. Dort entsteht daraus ständig Technetium-99m, das man immer wieder frisch abzapfen kann.',
        en: 'Its half-life of just under three days is enough for the journey to the hospital. There it constantly turns into technetium-99m, which can be drawn off fresh again and again.',
      },
      {
        id: 'Tc-99m',
        play: true,
        de: 'Das „m“ steht für metastabil: Der Kern hat noch überschüssige Energie. Er gibt sie als Gammastrahlung ab, die eine Kamera außerhalb des Körpers aufnimmt. Nach sechs Stunden ist nur noch die Hälfte da.',
        en: 'The “m” stands for metastable: the nucleus still has energy to spare. It gives it off as gamma rays, which a camera outside the body picks up. After six hours, only half is left.',
      },
      {
        id: 'Tc-99',
        de: 'Übrig bleibt Technetium-99. Es lebt sehr lange und strahlt deshalb in der winzigen Menge einer Untersuchung kaum.',
        en: 'What remains is technetium-99. It lives for a very long time, and so the tiny amount used in an examination hardly radiates.',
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
    title: { de: 'Krebszellen gezielt treffen: Actinium-225', en: 'Aiming at cancer cells: actinium-225' },
    steps: [
      {
        id: 'Ac-225',
        settings: { view: 'flat' },
        de: 'Actinium-225 soll Krebszellen aus nächster Nähe treffen. Dazu wird es an ein Molekül gebunden, das bestimmte Krebszellen erkennt und sich an sie heftet.',
        en: 'Actinium-225 is meant to hit cancer cells at close range. It is bound to a molecule that recognises certain cancer cells and attaches itself to them.',
      },
      {
        id: 'Ac-225',
        play: true,
        settings: { view: 'flat' },
        de: 'Die gelben Kacheln zeigen, warum gerade dieses Nuklid: Auf dem Weg zu Bismut-209 sendet die Reihe vier Alphateilchen aus. Sie kommen im Gewebe höchstens einen Zehntelmillimeter weit und schonen so die Umgebung.',
        en: 'The yellow tiles show why this nuclide was chosen: on the way to bismuth-209, the series emits four alpha particles. In tissue they travel no more than a tenth of a millimetre, which spares the surroundings.',
      },
      {
        id: 'Bi-213',
        settings: { view: 'flat' },
        de: 'Nur zwei Schritte der Hauptreihe sind Beta-Zerfälle, dieser hier und der von Blei-209. Nach Bismut-213 folgt Polonium-213: Es zerfällt schon nach Millionstelsekunden.',
        en: 'Only two steps of the main series are beta decays, this one and that of lead-209. After bismuth-213 comes polonium-213, which decays within millionths of a second.',
      },
      {
        id: 'Th-229',
        settings: { view: 'flat' },
        de: 'Actinium-225 ist knapp. Ein großer Teil stammt aus Thorium-229, das aus altem Uran-233 gewonnen wird. Noch werden die Medikamente in Studien erprobt (Stand 2026).',
        en: 'Actinium-225 is scarce. Much of it comes from thorium-229, which is extracted from old uranium-233. The medicines are still being tested in trials (as of 2026).',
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
    title: { de: 'Die Uhr im Atomkern: Thorium-229', en: 'The clock in the nucleus: thorium-229' },
    steps: [
      {
        id: 'Th-229',
        settings: { view: 'flat' },
        de: 'Thorium-229 zerfällt gemächlich, mit einer Halbwertszeit von rund 7900 Jahren. Berühmt ist es für etwas anderes: einen zweiten Zustand seines Kerns, der fast dieselbe Energie hat.',
        en: 'Thorium-229 decays at a leisurely pace, with a half-life of about 7,900 years. It is famous for something else: a second state of its nucleus with almost the same energy.',
      },
      {
        id: 'Th-229m',
        settings: { view: 'flat' },
        de: 'Dieser Zustand liegt nur gut 8 Elektronenvolt höher. Bei anderen Kernen ist es meist mindestens tausendmal so viel. So wenig Energie kann ein Laser liefern.',
        en: 'This state lies only a little over 8 electronvolts higher. In other nuclei it is usually at least a thousand times as much. So little energy can come from a laser.',
      },
      {
        id: 'Th-229m',
        play: true,
        settings: { view: 'flat' },
        de: 'Ein einzelnes Thoriumatom gibt die Energie in Millionstelsekunden an eines seiner Elektronen ab. In einem passenden Kristall geht das nicht: Dort hält der Zustand rund zehn Minuten.',
        en: 'A single thorium atom passes the energy to one of its electrons within millionths of a second. In a suitable crystal it cannot: there the state lasts for about ten minutes.',
      },
      {
        id: 'Th-229',
        settings: { view: 'flat' },
        de: '2024 berichteten Forschende aus Wien und Braunschweig, dass sie den Kern erstmals mit einem Laser angeregt haben. Daraus könnte eine Uhr werden, die noch genauer geht als heutige Atomuhren, denn Störungen von außen erreichen den Kern kaum.',
        en: 'In 2024, researchers from Vienna and Braunschweig reported that they had excited the nucleus with a laser for the first time. This could become a clock even more accurate than today’s atomic clocks, because disturbances from outside hardly reach the nucleus.',
      },
    ],
  },
  {
    id: 'reactor',
    sources: [
      ['World Nuclear Association: Physics of nuclear energy', 'https://world-nuclear.org/information-library/nuclear-fuel-cycle/introduction/physics-of-nuclear-energy'],
      ['Bundesamt für Strahlenschutz: Tschornobyl', 'https://www.bfs.de/SharedDocs/Pressemitteilungen/BfS/DE/2026/009.html'],
    ],
    title: { de: 'Was im Kernkraftwerk geschieht', en: 'What happens in a nuclear power station' },
    steps: [
      {
        id: 'U-235',
        settings: { view: 'flat' },
        de: 'Nur 0,7 Prozent des Urans in der Natur sind Uran-235. Trifft ein langsames Neutron darauf, spaltet sich der Kern. Dabei werden Energie und zwei bis drei neue Neutronen frei: die Kettenreaktion.',
        en: 'Only 0.7 per cent of natural uranium is uranium-235. When a slow neutron hits it, the nucleus splits. This releases energy and two or three new neutrons: the chain reaction.',
      },
      {
        id: 'Kr-92',
        play: true,
        settings: { view: 'flat' },
        de: 'Die Bruchstücke liegen weit rechts der stabilen Nuklide, wie Krypton-92: Sie haben zu viele Neutronen. In vielen Beta-Zerfällen nähern sie sich der Stabilität. Deshalb strahlt und heizt der Brennstoff auch nach dem Abschalten.',
        en: 'The fragments lie far to the right of the stable nuclides, like krypton-92: they have too many neutrons. In many beta decays they come closer to stability. That is why the fuel goes on radiating and heating after the reactor is shut down.',
      },
      {
        id: 'Cs-137',
        settings: { view: 'flat' },
        de: 'Manche Spaltprodukte bleiben für Generationen gefährlich. Caesium-137 hat eine Halbwertszeit von 30 Jahren; nach dem Unfall von Tschernobyl gelangte es bis nach Mitteleuropa.',
        en: 'Some fission products stay dangerous for generations. Caesium-137 has a half-life of 30 years; after the accident at Chernobyl it reached as far as Central Europe.',
      },
      {
        id: 'U-239',
        play: true,
        settings: { view: 'flat' },
        de: 'Das häufige Uran-238 fängt Neutronen ein und wird zu Uran-239. Zwei Beta-Zerfälle später ist daraus Plutonium-239 geworden, das sich ebenfalls spalten lässt.',
        en: 'The abundant uranium-238 captures neutrons and becomes uranium-239. Two beta decays later it has turned into plutonium-239, which can be split as well.',
      },
      {
        id: 'Pu-239',
        settings: { view: 'flat', strip: 'amounts' },
        de: 'Plutonium-239 hat eine Halbwertszeit von rund 24.000 Jahren. Auch deshalb muss ein Endlager so lange halten.',
        en: 'Plutonium-239 has a half-life of about 24,000 years. This is one reason why a final repository has to last so long.',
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
    title: { de: 'Wo die Karte aufhört', en: 'Where the chart ends' },
    steps: [
      {
        id: 'Pb-208',
        settings: { view: 'flat' },
        de: 'Blei-208 ist das schwerste stabile Nuklid. Es hat 82 Protonen und 126 Neutronen, zwei magische Zahlen: Bei ihnen halten Kerne besonders gut zusammen.',
        en: 'Lead-208 is the heaviest stable nuclide. It has 82 protons and 126 neutrons, two magic numbers: with these, nuclei hold together especially well.',
      },
      {
        id: 'Bi-209',
        settings: { view: 'flat' },
        de: 'Bismut-209 galt lange als stabil. Erst 2003 wurde gemessen, dass es zerfällt, in unvorstellbar langer Zeit: mehr als eine Milliarde Mal so lang wie das Alter des Weltalls.',
        en: 'Bismuth-209 was long thought to be stable. Only in 2003 was it found to decay, in an unimaginably long time: more than a billion times the age of the universe.',
      },
      {
        id: 'U-238',
        settings: { view: 'space' },
        de: 'Dahinter lebt fast nichts lange. In 3D ragen vor allem Thorium und Uran noch wie eine Insel auf. Thorium-232, Uran-235 und Uran-238 sind seit der Entstehung der Erde da.',
        en: 'Beyond it, hardly anything lives long. In 3D, mainly thorium and uranium still rise like an island. Thorium-232, uranium-235 and uranium-238 have been here since the Earth was formed.',
      },
      {
        id: 'Og-294',
        play: true,
        settings: { view: 'flat' },
        de: 'Am Ende steht Oganesson-294 mit 118 Protonen. Nur wenige Atome wurden je erzeugt, und jedes zerfiel nach etwa einer Tausendstelsekunde.',
        en: 'At the end stands oganesson-294 with 118 protons. Only a few atoms have ever been made, and each decayed after about a thousandth of a second.',
      },
      {
        id: 'Fl-289',
        settings: { view: 'flat' },
        de: 'Mit mehr Neutronen leben die schwersten Kerne etwas länger. Um 184 Neutronen, rechts vom heutigen Rand der Karte, erwartet man eine „Insel der Stabilität“. Erreicht hat sie noch niemand.',
        en: 'With more neutrons, the heaviest nuclei live a little longer. Around 184 neutrons, to the right of today’s edge of the chart, an “island of stability” is expected. Nobody has reached it yet.',
      },
    ],
  },
];
