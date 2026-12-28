import { limb, shape, sliver } from '../curve.ts';
import { ink, paint, placed, type Drawing, type Part } from '../drawing.ts';
import { hand } from '../hands.ts';

const HEAD: readonly Part[] = [
  ink(
    shape(
      '-80,60 -84,-20 -84,-90 -64,-140 0,-156 52,-142 62,-122* 68,-112 62,-102 78,-90 88,-78* 80,-70 66,-68* 72,-60 64,-54* 68,-46 64,-38 84,-22 86,6 66,32 56,60',
    ),
  ),
  // A roll of neck over the collar.
  paint('rim', sliver('-78,-6 -50,10 -28,2', 8)),
  // The smile, all in the cheek. It never gets as far as his eyes.
  paint('rim', sliver('60,-54 44,-52 30,-62', 4)),
  paint('rim', sliver('34,-86 22,-66 26,-42', 8)),
  paint('rim', sliver('28,-108 46,-114 60,-108', 6)),
  // A pork pie hat, a size too small.
  ink(shape('-112,-118 -70,-138 20,-154 90,-154 122,-138* 88,-132 20,-128 -62,-108 -102,-104')),
  ink(shape('-66,-126* -74,-184* -58,-202 -10,-196 34,-208 54,-196* 58,-144*')),
  paint('accent', shape('-68,-130* 57,-149* 56,-169* -71,-151*')),
  paint('rim', sliver('-62,-196 -8,-188 46,-200', 5)),
];

const LEGS: readonly Part[] = [
  ink(shape('-156,-300* 0,-300* -12,-160 -30,-28* -128,-28* -140,-160')),
  ink(shape('-10,-300* 164,-300* 140,-160 122,-28* 26,-28* 14,-160')),
  ink(shape('-136,-34* -32,-36* 6,-12 14,0* -142,0*')),
  ink(shape('20,-36* 122,-36* 172,-14 182,0* 20,0*')),
  paint('rim', sliver('-80,-260 -76,-160 -82,-50', 9)),
  paint('rim', sliver('74,-250 80,-160 72,-50', 9)),
];

const BELLY =
  '-76,-670 -152,-624 -186,-520 -196,-400 -172,-280 -60,-232 60,-232 164,-264 232,-346 236,-440 196,-540 136,-624 76,-670';

const TIE: readonly Part[] = [
  paint('paper', shape('24,-662* 74,-668* 98,-632* 72,-610* 46,-628* 20,-600* 2,-640*')),
  paint('accent', shape('44,-634* 78,-630* 80,-604* 132,-490* 104,-448* 64,-484* 56,-604*')),
  paint('ink', sliver('70,-600 92,-540 100,-480', 7), { flat: true }),
];

/** Thumbs in his suspenders, rocking on his heels, pleased to see you. */
const stand = (): Drawing => ({
  face: [40, -730],
  parts: [
    ...LEGS,
    ink(shape(BELLY)),
    ...placed('translate(0 -660)', HEAD),
    ...TIE,
    paint('rim', sliver('-70,-664 -34,-540 -38,-400 -56,-280', 17)),
    paint('rim', sliver('112,-650 176,-520 186,-400 160,-290', 17)),
    paint('rim', sliver('-150,-560 -164,-440 -140,-330', 12)),
    ink(limb('-140,-592,100 -262,-470,84 -86,-446,64')),
    paint('rim', sliver('-168,-580 -250,-500 -236,-440', 11)),
    ink(shape('-128,-486* -98,-490* -88,-404* -120,-402*')),
    ...hand('fist', -106, -446, -4, false, 0.94),
    ink(limb('150,-584,90 296,-476,76 206,-440,58')),
    paint('rim', sliver('180,-570 270,-500 290,-462', 9)),
    ...placed('translate(214 -444) scale(-1 1)', hand('fist', 0, 0, -4, false, 0.94)),
  ],
});

/** One arm out toward the door. Still smiling. */
const door = (): Drawing => ({
  face: [40, -730],
  parts: [
    ...LEGS,
    ink(limb('130,-590,92 256,-560,78 366,-574,56')),
    paint('rim', sliver('150,-620 256,-594 340,-598', 9)),
    paint('paper', limb('372,-598,13 374,-550,13')),
    ...hand('point', 384, -574, -3),
    ink(shape(BELLY)),
    ...placed('translate(0 -660)', HEAD),
    ...TIE,
    paint('rim', sliver('-70,-664 -34,-540 -38,-400 -56,-280', 17)),
    paint('rim', sliver('112,-650 176,-520 186,-400 160,-290', 17)),
    paint('rim', sliver('-150,-560 -164,-440 -140,-330', 12)),
    ink(limb('-140,-592,100 -262,-470,84 -86,-446,64')),
    paint('rim', sliver('-168,-580 -250,-500 -236,-440', 11)),
    ink(shape('-128,-486* -98,-490* -88,-404* -120,-402*')),
    ...hand('fist', -106, -446, -4, false, 0.94),
  ],
});

/** Bent over somebody's shoulder, as if to share a joke. */
const loom = (): Drawing => ({
  face: [130, -690],
  parts: [
    ...LEGS,
    ink(
      shape(
        '-60,-660 -146,-630 -196,-530 -204,-400 -176,-280 -60,-232 60,-232 170,-264 244,-346 254,-440 236,-530 190,-600 90,-660',
      ),
    ),
    ...placed('translate(76 -640) rotate(16)', HEAD),
    paint('paper', shape('96,-640* 146,-626* 172,-588* 148,-572* 122,-596* 104,-570* 78,-612*')),
    paint('accent', shape('128,-604* 160,-590* 154,-566* 190,-450* 158,-410* 122,-450* 132,-570*')),
    paint('ink', sliver('142,-564 156,-504 156,-446', 7), { flat: true }),
    paint('rim', sliver('-30,-650 20,-540 14,-400 -20,-280', 17)),
    paint('rim', sliver('-146,-570 -166,-440 -140,-330', 12)),
    ink(limb('176,-560,88 268,-470,76 340,-440,56')),
    paint('rim', sliver('186,-598 262,-524 322,-478', 10)),
    ...hand('open', 346, -442, -10, false, 0.98),
    ink(limb('-96,-590,104 -150,-456,88 -40,-404,66')),
    paint('rim', sliver('-126,-570 -170,-470 -120,-400', 11)),
    ...hand('fist', -40, -404, 8, false, 0.96),
  ],
});

export const DUB = { stand, door, loom };
