import { limb, shape, sliver } from '../curve.ts';
import { ink, paint, placed, type Drawing, type Part } from '../drawing.ts';
import { hand } from '../hands.ts';

const FACE =
  '-36,30 -34,-28 -58,-74 -64,-124 -44,-172 0,-194 42,-180 60,-150 64,-130 58,-116 68,-102 80,-88 77,-78 66,-74 68,-62 66,-50 72,-34 66,-18 46,-10 26,-12 22,8 26,34';

/** From the collar up. The neck's base is at 0, 0. */
const BARE: readonly Part[] = [
  // What hair is left, over the ears.
  ink(
    shape(
      '-44,-122 -80,-126 -112,-114* -96,-104 -122,-88* -100,-84 -110,-62* -84,-64 -76,-46* -54,-50 -34,-66 -22,-100',
    ),
  ),
  ink(shape(FACE)),
  // An ear, a cheek and an eye that misses nothing.
  paint('shade', shape('-26,-106 -12,-120 4,-110 2,-90 -12,-70 -20,-80')),
  paint('rim', sliver('34,-84 46,-62 40,-38', 7)),
  paint('rim', sliver('26,-118 42,-120 58,-112', 6)),
];

const HEAD: readonly Part[] = [
  ...BARE,
  // A dealer's eyeshade: a band around a bald head, and a green peak.
  paint('paper', shape('-66,-122* 62,-153* 64,-137* -65,-104*')),
  paint('glass', shape('40,-162* 96,-168 146,-162 166,-152* 160,-141* 112,-141 60,-134*')),
];

/** Out of the house: a flat cap, older than the coat. */
const CAPPED: readonly Part[] = [
  ...BARE,
  ink(
    shape(
      '-72,-112* -84,-148 -60,-182 -8,-200 46,-188 92,-160 124,-134* 118,-126* 62,-132 -10,-120',
    ),
  ),
  paint('rim', sliver('-58,-168 -10,-186 44,-174 92,-150', 7)),
  paint('shade', shape('-70,-116* 60,-138* 122,-134* 118,-126* 62,-132 -10,-118')),
];

/** Hunched over a table, 410 high, sending a card across it. */
const deal = (): Drawing => ({
  face: [70, -690],
  parts: [
    ink(limb('70,-520,80 140,-426,74 224,-438,50')),
    ink(shape('218,-476 268,-486 278,-446 232,-434')),
    paint('paper', shape('216,-484* 262,-496* 268,-484* 222,-472*')),
    ...hand('fist', 222, -446, -4, false, 0.86),
    ink(
      shape(
        '-122,-150* -140,-330 -134,-470 -92,-572 -10,-612 44,-586 82,-520 88,-420 82,-300 80,-150*',
      ),
    ),
    ...placed('translate(20 -590) rotate(12)', HEAD),
    paint('rim', sliver('-80,-552 -44,-470 -38,-330 -48,-190', 13)),
    paint('paper', shape('4,-598* 34,-590* 62,-562* 38,-548* 24,-572*')),
    // The near sleeve, rolled to the elbow and held up with a garter.
    ink(limb('-54,-524,108 24,-398,92 100,-420,76')),
    paint('rim', sliver('-70,-500 -34,-430 16,-392', 10)),
    paint('accent', limb('-34,-446,15 28,-496,15')),
    ink(shape('86,-458* 122,-456 128,-414 120,-388 84,-386*')),
    ink(limb('100,-420,52 180,-432,42 232,-430,38')),
    ...hand('pinch', 232, -430, 8),
    paint('paper', shape('306,-446* 392,-428* 384,-414* 300,-430*')),
  ],
});

/** Leaning back with a mug of coffee, making up his mind about somebody. */
const listen = (): Drawing => ({
  face: [-10, -728],
  parts: [
    ink(limb('30,-540,84 96,-430,76 40,-372,56')),
    ink(
      shape(
        '-184,-150* -190,-320 -178,-480 -140,-582 -64,-632 -6,-606 40,-530 48,-420 34,-300 26,-150*',
      ),
    ),
    ...placed('translate(-52 -610) rotate(-2)', HEAD),
    paint('rim', sliver('-140,-560 -100,-470 -94,-330 -110,-190', 14)),
    paint('paper', shape('-66,-620* -36,-612* -8,-584* -32,-570* -46,-594*')),
    ink(limb('-112,-540,106 -84,-392,90 0,-414,76')),
    paint('rim', sliver('-136,-510 -120,-430 -74,-384', 10)),
    paint('accent', limb('-134,-452,15 -58,-466,15')),
    ink(limb('-10,-416,54 86,-470,42 134,-506,38')),
    ink(shape('132,-556* 196,-560* 192,-482 180,-474 144,-472 136,-480')),
    paint('shade', limb('144,-556,9 184,-558,9')),
    ...hand('fist', 122, -506, -12, false, 0.9),
    { ...paint('paper', sliver('162,-580 176,-620 150,-660 168,-706 152,-744', 9)), life: 'smoke' },
  ],
});

/** Laughing, which hasn't happened since 1958. */
const laugh = (): Drawing => ({
  face: [-20, -720],
  parts: [
    ink(limb('30,-530,84 120,-440,76 190,-436,54')),
    ...hand('flat', 184, -432, 4),
    ink(
      shape(
        '-168,-150* -180,-320 -172,-470 -138,-574 -60,-626 6,-604 54,-530 62,-420 52,-300 44,-150*',
      ),
    ),
    ...placed('translate(-46 -604) rotate(-30)', [
      ink(
        shape(
          '-44,-122 -80,-126 -112,-114* -96,-104 -122,-88* -100,-84 -110,-62* -84,-64 -76,-46* -54,-50 -34,-66 -22,-100',
        ),
      ),
      // Head back, mouth open.
      ink(
        shape(
          '-36,30 -34,-28 -58,-74 -64,-124 -44,-172 0,-194 42,-180 60,-150 64,-130 58,-116 68,-102 80,-88 76,-79 70,-76* 82,-66* 34,-52* 62,-22* 70,-12 62,2 44,6 26,-4 20,10 26,34',
        ),
      ),
      paint('shade', shape('-26,-106 -12,-120 4,-110 2,-90 -12,-70 -20,-80')),
      paint('rim', sliver('26,-116 42,-126 58,-116', 7)),
      paint('rim', sliver('30,-86 44,-66 30,-34', 8)),
      paint('paper', shape('-66,-122* 62,-153* 64,-137* -65,-104*')),
      paint('glass', shape('40,-162* 96,-168 146,-162 166,-152* 160,-141* 112,-141 60,-134*')),
    ]),
    paint('paper', shape('-62,-616* -30,-604* 4,-566* -24,-560* -42,-588*')),
    paint('rim', sliver('-134,-556 -92,-470 -86,-330 -100,-190', 14)),
    ink(limb('-106,-530,106 -58,-396,90 34,-416,76')),
    paint('rim', sliver('-128,-500 -104,-424 -50,-382', 10)),
    paint('accent', limb('-116,-446,15 -44,-476,15')),
    ink(limb('24,-416,54 116,-424,42 168,-420,38')),
    ...hand('fist', 160, -420, 0, false, 0.95),
  ],
});

/** On his feet at home, stooped like a question mark. */
const stand = (): Drawing => ({
  face: [130, -780],
  parts: [
    ink(shape('6,-440* 84,-440* 88,-240 72,-26* -2,-26* 20,-240')),
    ink(shape('-8,-32* 60,-34* 112,-12 122,0* -8,0*')),
    ink(shape('-92,-440* 26,-440* 10,-240 -20,-26* -92,-26* -84,-240')),
    ink(shape('-98,-32* -26,-34* 22,-12 34,0* -98,0*')),
    paint('rim', sliver('-46,-400 -48,-220 -58,-60', 8)),
    ink(
      shape(
        '-92,-400* -104,-520 -100,-620 -58,-706 22,-744 92,-718 116,-640 104,-540 98,-460 90,-400*',
      ),
    ),
    ...placed('translate(56 -716) rotate(12)', HEAD),
    paint('rim', sliver('-20,-706 34,-620 38,-500 22,-410', 13)),
    paint('paper', shape('54,-726* 84,-714* 106,-682* 82,-674* 66,-700*')),
    ink(limb('-38,-650,104 -64,-508,88 0,-430,72')),
    paint('rim', sliver('-62,-630 -90,-530 -60,-456', 10)),
    paint('accent', limb('-104,-560,15 -20,-552,15')),
    ink(limb('-10,-436,52 66,-420,42 100,-410,38')),
    // A deck of cards, always.
    ink(shape('92,-452* 160,-462* 168,-412* 100,-402*')),
    paint('paper', shape('90,-460* 158,-470* 161,-458* 93,-448*')),
    ...hand('fist', 96, -414, -6, false, 0.86),
  ],
});

/** Dressed for town. The stoop comes along. */
const out = (): Drawing => ({
  face: [130, -780],
  parts: [
    ink(shape('6,-340* 84,-340* 82,-200 70,-26* -2,-26* 20,-200')),
    ink(shape('-8,-32* 60,-34* 112,-12 122,0* -8,0*')),
    ink(shape('-86,-340* 26,-340* 6,-200 -20,-26* -92,-26* -84,-200')),
    ink(shape('-98,-32* -26,-34* 22,-12 34,0* -98,0*')),
    // An overcoat bought for a bigger man.
    ink(
      shape(
        '-122,-196* -132,-420 -128,-600 -80,-708 26,-746 100,-716 132,-630 128,-440 124,-206* 60,-190 -40,-184',
      ),
    ),
    ...placed('translate(56 -716) rotate(12)', CAPPED),
    paint('paper', shape('60,-728* 84,-718* 104,-690* 80,-668* 70,-700*')),
    paint('rim', sliver('50,-722 76,-640 104,-560', 10)),
    paint('rim', sliver('104,-560 96,-400 98,-230', 7)),
    ink(limb('-46,-650,116 -76,-500,100 -30,-388,84')),
    paint('rim', sliver('-78,-630 -108,-520 -78,-420', 11)),
    ink(limb('-34,-392,80 10,-360,74')),
    paint('shade', shape('0,-398* 24,-392* 14,-324* -10,-332*')),
    // A cane, and he'll tell you he doesn't need it.
    ink(limb('40,-352,20 66,-384,20 92,-372,18 98,-300,16 118,-150,15 136,-8,14')),
    ...hand('fist', 18, -366, 6, false, 0.9),
  ],
});

export const EARL = { deal, listen, laugh, stand, out };
