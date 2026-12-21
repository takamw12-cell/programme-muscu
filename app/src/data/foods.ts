import type { Profile } from '../store/db';
type Diet = Profile['diet'];

export type Cuisine = NonNullable<Profile['cuisine']>;
export interface Food { de: string; fr: string; protein: string; img: string; note?: string; hide?: Diet[] }
/** Produits courants des rayons Penny. Le nom allemand est celui de l'étiquette. Protéines : valeurs moyennes pour 100 g. */
export const FOODS: Food[] = [
  { de: 'Magerquark', fr: 'Fromage blanc maigre', protein: '12 g', img: 'alim-quark', hide: ['sans-lactose'] },
  { de: 'Skyr', fr: 'Skyr nature', protein: '11 g', img: 'alim-skyr', hide: ['sans-lactose'] },
  { de: 'Körniger Frischkäse', fr: 'Cottage cheese', protein: '12 g', img: 'alim-cottage', hide: ['sans-lactose'] },
  { de: 'Laktosefreier Quark / Joghurt', fr: 'Fromage blanc ou yaourt sans lactose', protein: '8 à 12 g', img: 'alim-quark' },
  { de: 'Sojajoghurt', fr: 'Yaourt de soja nature', protein: '4 g', img: 'alim-yaourt-soja' },
  { de: 'Eier', fr: 'Œufs', protein: '7 g par œuf', img: 'alim-oeufs' },
  { de: 'Hähnchenbrustfilet', fr: 'Blanc de poulet', protein: '23 g', img: 'alim-poulet', hide: ['vegetarien'], note: 'Halal : regarde le logo sur l\'emballage, sinon achète-le en boucherie halal.' },
  { de: 'Putenbrust', fr: 'Blanc de dinde', protein: '23 g', img: 'alim-dinde', hide: ['vegetarien'] },
  { de: 'Rinderhackfleisch', fr: 'Bœuf haché', protein: '20 g', img: 'alim-boeuf-hache', hide: ['vegetarien'] },
  { de: 'Thunfisch (Dose, im eigenen Saft)', fr: 'Thon en boîte au naturel', protein: '24 g', img: 'alim-thon', hide: ['vegetarien'] },
  { de: 'Lachs / Seelachs (Tiefkühl)', fr: 'Saumon ou colin surgelé', protein: '18 à 20 g', img: 'alim-saumon', hide: ['vegetarien'] },
  { de: 'Tofu', fr: 'Tofu nature', protein: '13 g', img: 'alim-tofu' },
  { de: 'Linsen (Dose oder trocken)', fr: 'Lentilles', protein: '8 g cuites', img: 'alim-lentilles' },
  { de: 'Kidneybohnen / Kichererbsen (Dose)', fr: 'Haricots rouges, pois chiches', protein: '7 g', img: 'alim-haricots' },
  { de: 'Haferflocken', fr: 'Flocons d\'avoine', protein: '13 g', img: 'alim-avoine' },
  { de: 'Reis', fr: 'Riz', protein: '7 g cru', img: 'alim-riz' },
  { de: 'Vollkornnudeln', fr: 'Pâtes complètes', protein: '13 g crues', img: 'alim-pates' },
  { de: 'Kartoffeln', fr: 'Pommes de terre', protein: '2 g', img: 'alim-pommes-de-terre' },
  { de: 'Vollkornbrot', fr: 'Pain complet', protein: '8 g', img: 'alim-pain' },
  { de: 'Tiefkühlgemüse', fr: 'Légumes surgelés', protein: '2 à 3 g', img: 'alim-legumes' },
  { de: 'Bananen, Äpfel', fr: 'Bananes, pommes', protein: '1 g', img: 'alim-fruits' },
  { de: 'Erdnussbutter', fr: 'Beurre de cacahuète', protein: '25 g', img: 'alim-beurre-cacahuete' },
  { de: 'Nüsse', fr: 'Noix, amandes', protein: '15 à 20 g', img: 'alim-noix' },
  { de: 'Olivenöl', fr: 'Huile d\'olive', protein: '0 g', img: 'alim-huile-olive' },
];

/** Produits pour la cuisine camerounaise. Penny vend les arachides, le maquereau, l'avocat et les épinards. Le reste se trouve en afro-shop. */
export const FOODS_AFRO: Food[] = [
  { de: 'Kochbananen', fr: 'Plantains (afro-shop, parfois Penny)', protein: '1 g', img: 'alim-plantain' },
  { de: 'Maniok / Miondo', fr: 'Manioc, bâton de manioc (afro-shop)', protein: '1 g', img: 'alim-manioc' },
  { de: 'Erdnüsse, ungesalzen', fr: 'Arachides non salées (Penny)', protein: '25 g', img: 'alim-arachides' },
  { de: 'Makrele (Tiefkühl)', fr: 'Maquereau surgelé (Penny)', protein: '19 g', img: 'alim-maquereau', hide: ['vegetarien'] },
  { de: 'Ndolé-Blätter / Blattspinat', fr: 'Feuilles de ndolé (afro-shop) ou épinards (Penny)', protein: '3 g', img: 'alim-feuilles-vertes' },
  { de: 'Schwarzaugenbohnen', fr: 'Niébé, pour le koki (afro-shop)', protein: '8 g cuits', img: 'alim-niebe' },
  { de: 'Maismehl', fr: 'Farine de maïs, pour le fufu', protein: '7 g', img: 'alim-farine-mais' },
  { de: 'Avocado', fr: 'Avocat (Penny)', protein: '2 g', img: 'alim-avocat' },
];

export interface Meal { name: string; items: string; protein: number; img: string }
const dairy = (d: Diet, a: string) => (d === 'sans-lactose' ? a.replace('Magerquark', 'Quark sans lactose').replace('Skyr', 'Yaourt de soja + 20 g de noix') : a);
const meat = (d: Diet, normal: string, veg: string, halal = normal + ' (halal)') => (d === 'vegetarien' ? veg : d === 'halal' ? halal : normal);

export interface Day { title: string; meals: Meal[] }
/** Journées types. Les protéines sont des valeurs approchées. */
function europeDays(d: Diet): Day[] {
  return [
    { title: 'Jour E1', meals: [
      { name: 'Matin', items: dairy(d, '80 g de flocons d\'avoine, 250 g de Magerquark, 1 banane'), protein: d === 'sans-lactose' ? 32 : 42, img: 'repas-avoine-quark' },
      { name: 'Midi', items: `${meat(d, '200 g de blanc de poulet', '200 g de tofu grillé')}, 100 g de riz (cru), légumes surgelés, 1 c. à soupe d'huile d'olive`, protein: d === 'vegetarien' ? 36 : 54, img: d === 'vegetarien' ? 'repas-tofu-riz' : 'repas-poulet-riz' },
      { name: 'Collation', items: '2 tranches de pain complet, 30 g de beurre de cacahuète, 1 pomme', protein: 14, img: 'repas-tartine-cacahuete' },
      { name: 'Soir', items: '3 œufs en omelette, 300 g de pommes de terre, salade', protein: 27, img: 'repas-omelette-pdt' },
    ] },
    { title: 'Jour E2', meals: [
      { name: 'Matin', items: '3 œufs brouillés, 2 tranches de pain complet, 1 fruit', protein: 28, img: 'repas-oeufs-pain' },
      { name: 'Midi', items: `${meat(d, '1 boîte de thon au naturel', '1 boîte de pois chiches', '1 boîte de thon au naturel')}, 100 g de pâtes complètes (crues), sauce tomate, légumes`, protein: d === 'vegetarien' ? 30 : 46, img: d === 'vegetarien' ? 'repas-pates-pois-chiches' : 'repas-pates-thon' },
      { name: 'Collation', items: dairy(d, '250 g de Skyr, 30 g de noix'), protein: d === 'sans-lactose' ? 14 : 33, img: 'repas-skyr-noix' },
      { name: 'Soir', items: `${meat(d, '150 g de bœuf haché', '1 boîte de haricots rouges')}, 80 g de riz (cru), légumes surgelés`, protein: d === 'vegetarien' ? 24 : 38, img: d === 'vegetarien' ? 'repas-haricots-riz' : 'repas-boeuf-riz' },
    ] },
    { title: 'Jour E3', meals: [
      { name: 'Matin', items: dairy(d, '80 g de flocons d\'avoine, 250 g de Skyr, 20 g de beurre de cacahuète'), protein: d === 'sans-lactose' ? 22 : 43, img: 'repas-porridge-cacahuete' },
      { name: 'Midi', items: '1 boîte de lentilles, 2 œufs durs, 80 g de riz (cru), légumes', protein: 38, img: 'repas-lentilles-oeufs' },
      { name: 'Collation', items: dairy(d, '200 g de Magerquark, 1 banane'), protein: d === 'sans-lactose' ? 18 : 25, img: 'repas-quark-banane' },
      { name: 'Soir', items: `${meat(d, '200 g de saumon ou de colin', '200 g de tofu', '200 g de saumon ou de colin')}, 300 g de pommes de terre, légumes`, protein: d === 'vegetarien' ? 32 : 44, img: d === 'vegetarien' ? 'repas-tofu-pdt' : 'repas-saumon-pdt' },
    ] },
  ];
}

/** Journées camerounaises pour prendre du muscle sans prendre de gras : braisé, bouilli ou mijoté, peu d'huile. */
function afriqueDays(d: Diet): Day[] {
  const veg = d === 'vegetarien';
  return [
    { title: 'Jour A1', meals: [
      { name: 'Matin', items: '3 œufs brouillés, 2 tranches de pain complet, 1 plantain mûr bouilli', protein: 28, img: 'repas-oeufs-pain' },
      { name: 'Midi', items: veg ? 'Ndolé aux arachides sans viande, 2 œufs durs, 2 plantains bouillis ou 1 miondo' : 'Ndolé au bœuf (150 g de bœuf), 2 plantains bouillis ou 1 miondo', protein: veg ? 30 : 48, img: 'repas-ndole' },
      { name: 'Collation', items: dairy(d, '40 g d\'arachides grillées, 1 banane, 250 g de Skyr'), protein: d === 'sans-lactose' ? 20 : 38, img: 'repas-arachides-banane' },
      { name: 'Soir', items: veg ? 'Koki (2 parts), 1 plantain mûr bouilli, légumes' : 'Maquereau braisé (250 g), 1 bâton de manioc, tomate et oignon', protein: veg ? 26 : 45, img: veg ? 'repas-koki' : 'repas-poisson-braise' },
    ] },
    { title: 'Jour A2', meals: [
      { name: 'Matin', items: 'Haricots (1 bol), bouillie de maïs, 2 beignets au plus', protein: 22, img: 'repas-beignets-haricots' },
      { name: 'Midi', items: veg ? 'Plantains et légumes sautés façon DG, 1 boîte de haricots rouges' : 'Poulet DG : 200 g de poulet, 1 plantain, carottes, poivrons, haricots verts', protein: veg ? 24 : 50, img: 'repas-poulet-dg' },
      { name: 'Collation', items: '2 œufs durs, 1/2 avocat, 2 tranches de pain complet', protein: 20, img: 'repas-oeufs-avocat' },
      { name: 'Soir', items: veg ? 'Riz (80 g cru), sauce arachide, 200 g de tofu' : 'Riz (80 g cru), sauce arachide, 150 g de poulet', protein: veg ? 34 : 45, img: 'repas-riz-sauce-arachide' },
    ] },
    { title: 'Jour A3', meals: [
      { name: 'Matin', items: dairy(d, '80 g de flocons d\'avoine en bouillie, 250 g de Skyr, 20 g de beurre de cacahuète'), protein: d === 'sans-lactose' ? 22 : 43, img: 'repas-porridge-cacahuete' },
      { name: 'Midi', items: veg ? 'Koki (2 parts), 2 plantains bouillis, légumes verts' : 'Eru au bœuf et au poisson fumé, 1 boule de water-fufu', protein: veg ? 26 : 45, img: veg ? 'repas-koki' : 'repas-eru' },
      { name: 'Collation', items: veg ? '40 g d\'arachides grillées, 1 banane' : 'Soya : 120 g de bœuf grillé en brochettes, 1 plantain braisé', protein: veg ? 12 : 30, img: veg ? 'repas-arachides-banane' : 'repas-soya' },
      { name: 'Soir', items: veg ? 'Fufu de maïs, légumes verts (njama njama), 1 bol de haricots' : 'Fufu de maïs, légumes verts (njama njama), 200 g de poulet grillé', protein: veg ? 24 : 46, img: 'repas-fufu-njama' },
    ] },
  ];
}

/** Les journées proposées selon la cuisine choisie. */
export function sampleDays(d: Diet, cuisine: Cuisine = 'mixte'): Day[] {
  const days = cuisine === 'afrique' ? afriqueDays(d) : cuisine === 'europe' ? europeDays(d) : [afriqueDays(d)[0], europeDays(d)[0], afriqueDays(d)[1], europeDays(d)[1], afriqueDays(d)[2], europeDays(d)[2]];
  return days.map((x, i) => ({ ...x, title: `Jour ${i + 1}` }));
}
export interface Tip { title: string; text: string; img: string }
export const AFRO_TIPS: Tip[] = [
  { title: 'Braise ou bous', text: 'Garde la friture pour une fois par semaine.', img: 'repas-poisson-braise' },
  { title: 'Peu d\'huile', text: 'Huile de palme ou d\'arachide : 1 cuillère à soupe par personne.', img: 'repas-ndole' },
  { title: 'Double la viande', text: 'Plus de viande, de poisson ou de haricots. Une part normale de plantain ou de fufu.', img: 'alim-poulet' },
  { title: 'Beignets : rarement', text: 'Beignets, plantains frits et sodas font prendre du gras.', img: 'repas-beignets-haricots' },
];
export interface Rule { title: string; text: string; icon: string }
/** icônes : tracés SVG sur une grille de 24 */
export const RULES: Rule[] = [
  { title: 'Protéines à chaque repas', text: '3 ou 4 fois par jour.', icon: 'M7 3v7a2 2 0 0 0 4 0V3M9 3v18M17 3c-2 2-2.5 5-2.5 8H17zM17 11v10' },
  { title: '2 litres d\'eau', text: 'Plus les jours de séance.', icon: 'M12 3c3.5 4.5 6 7.6 6 11a6 6 0 0 1-12 0c0-3.4 2.5-6.5 6-11z' },
  { title: 'Glucides avant la séance', text: 'Un repas 1 à 3 heures avant.', icon: 'M13 2 5 14h6l-1 8 9-12h-6z' },
  { title: 'Dors 7 à 9 heures', text: 'Le muscle se construit pendant le repos.', icon: 'M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z' },
];

