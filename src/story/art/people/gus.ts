import { limb, shape, sliver } from '../curve.ts';
import { ink, paint, placed, type Drawing, type Part } from '../drawing.ts';
import { cuff, hand } from '../hands.ts';

const HEAD: readonly Part[] = [
  // A long face on a long neck.
  ink(
    shape(
      '-30,90 -34,10 -56,-50 -58,-110 0,-140 44,-134 52,-112 58,-96 54,-84 66,-68 76,-56 72,-46 58,-42 58,-6 64,12 58,28 38,34 16,26 10,46 14,90',
    ),
  ),
  paint('rim', sliver('22,-82 40,-90 56,-82', 6)),
  paint('rim', sliver('16,-58 28,-26 18,12', 9)),
  // A mustache like a broom, and as old.
  paint(
    'paper',
    shape('44,-46* 68,-54 90,-44 104,-22 104,2* 94,-6 90,6* 80,-6 74,4* 64,-8 48,-8* 40,-26'),
  ),
  paint('ink', sliver('60,-42 80,-30 90,-10', 5), { flat: true }),
  paint('ink', sliver('52,-34 66,-24 72,-8', 5), { flat: true }),
  // A big hat, creased down the middle, older than some of his dealers.
  ink(
    shape(
      '-170,-136 -130,-118 -60,-106 20,-108 100,-116 156,-130 184,-146 178,-124 116,-92 10,-82 -90,-84 -156,-108',
    ),
  ),
  ink(shape('-64,-98* -76,-168 -60,-212 -28,-220 2,-202 34,-220 62,-208 74,-164 72,-102*')),
  paint('shade', shape('-68,-104* 73,-108* 75,-130* -71,-126*')),
  paint('rim', sliver('-46,-200 -40,-166 -46,-138', 8)),
  paint('rim', sliver('4,-198 12,-170 8,-142', 9)),
];

const LEGS: readonly Part[] = [
  ink(shape('-104,-520* 14,-520* -6,-300 -40,-60* -104,-60* -112,-300')),
  ink(shape('-20,-520* 92,-520* 104,-300 92,-60* 28,-60* 26,-300')),
  // Boots, with a heel.
  ink(shape('-108,-80* -40,-80* -30,-40 26,-14 30,0* -40,0* -60,-14 -74,0* -108,0*')),
  ink(shape('24,-80* 94,-80* 104,-40 160,-14 164,0* 94,0* 74,-14 60,0* 24,0*')),
  paint('rim', sliver('-54,-480 -62,-300 -74,-90', 9)),
  paint('rim', sliver('46,-460 62,-300 58,-90', 9)),
  // A belt buckle.
  paint('paper', shape('24,-506* 60,-508* 62,-480* 26,-478*')),
];

const TORSO: readonly Part[] = [
  ink(
    shape(
      '-40,-900 -112,-862 -132,-780 -116,-640 -106,-480* 94,-480* 96,-640 110,-780 92,-858 36,-900',
    ),
  ),
  // A white shirt, a black vest and a string tie.
  paint('paper', shape('-10,-894* 44,-892* 52,-740* 30,-600* 4,-740*')),
  paint('ink', sliver('18,-876 34,-820 26,-744', 8), { flat: true }),
  paint('ink', sliver('46,-876 36,-820 46,-744', 8), { flat: true }),
  paint('accent', shape('28,-846 38,-854 46,-844 38,-832')),
  paint('rim', sliver('-18,-890 -20,-740 24,-590', 9)),
  paint('rim', sliver('24,-590 18,-540 -6,-492', 6)),
];

/** Arms folded. He has seen this before, and he can wait. */
const stand = (): Drawing => ({
  face: [44, -980],
  parts: [
    ...LEGS,
    ...TORSO,
    ...placed('translate(-4 -926) rotate(3)', HEAD),
    ink(limb('88,-822,84 128,-676,78 20,-654,64')),
    paint('rim', sliver('112,-800 138,-716 130,-660', 9)),
    ink(limb('-98,-822,90 -132,-672,84 70,-690,60')),
    paint('rim', sliver('-126,-800 -146,-700 -112,-634', 11)),
    paint('rim', sliver('-60,-704 0,-712 56,-716', 7)),
    cuff(82, -694, -10, 56),
    ...hand('flat', 92, -698, -28, false, 0.9),
  ],
});

/** On the house phone, not looking at anyone in particular. */
const phone = (): Drawing => ({
  face: [44, -980],
  parts: [
    ...LEGS,
    ink(limb('84,-820,82 126,-680,72 84,-560,58')),
    ...TORSO,
    ...placed('translate(-4 -926) rotate(3)', HEAD),
    // The receiver, and its cord down to the wall.
    ink(limb('-100,-822,88 -176,-700,76 -96,-856,58')),
    paint('rim', sliver('-128,-804 -166,-740 -186,-706', 10)),
    cuff(-92, -866, -58, 56),
    paint('shade', limb('-36,-1000,40 -34,-972,24 -10,-912,22 34,-884,24 56,-882,40')),
    ...hand('fist', -84, -880, -50, false, 0.94),
    // The rest of it, held at his side by the cradle.
    paint('shade', sliver('58,-864 104,-800 78,-720 116,-660 96,-610 108,-590', 8)),
    ink(shape('62,-590* 156,-590* 178,-506* 44,-506*')),
    paint('shade', shape('88,-552 110,-574 132,-552 110,-530')),
    ink(shape('70,-612* 88,-612* 88,-588* 70,-588*')),
    ink(shape('130,-612* 148,-612* 148,-588* 130,-588*')),
    ink(shape('40,-530 62,-540 70,-516 62,-492 42,-494')),
  ],
});

/** Hands on the rail of the pit, watching one table and hearing six. */
const lean = (): Drawing => ({
  face: [130, -930],
  parts: [
    ...LEGS,
    ink(limb('100,-760,80 190,-640,70 256,-530,56')),
    cuff(256, -534, 60, 54),
    ...hand('flat', 262, -520, 4, false, 0.94),
    ink(
      shape(
        '-6,-868 -92,-840 -140,-760 -136,-620 -110,-480* 90,-480* 108,-620 132,-740 126,-820 70,-866',
      ),
    ),
    paint('paper', shape('50,-850* 100,-830* 104,-720* 76,-600* 54,-720*')),
    paint('ink', sliver('74,-830 88,-780 80,-706', 8), { flat: true }),
    paint('ink', sliver('98,-826 90,-780 98,-706', 8), { flat: true }),
    paint('rim', sliver('30,-856 34,-720 70,-590', 9)),
    paint('rim', sliver('-70,-800 -98,-680 -84,-540', 12)),
    ...placed('translate(70 -888) rotate(13)', HEAD),
    ink(limb('-56,-780,90 10,-640,78 128,-540,58')),
    paint('rim', sliver('-78,-750 -30,-650 40,-586', 11)),
    cuff(132, -540, 42, 56),
    ...hand('flat', 140, -528, 6, false, 0.96),
  ],
});

export const GUS = { stand, phone, lean };
