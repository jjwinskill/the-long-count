import { limb, shape, sliver } from '../curve.ts';
import { ink, paint, placed, type Drawing, type Part } from '../drawing.ts';
import { hand } from '../hands.ts';

const HEAD: readonly Part[] = [
  ink(
    shape(
      '-24,40 -22,-40 -10,-120 20,-160 48,-150 57,-132 54,-119 64,-108 80,-97 66,-88 70,-79 68,-70 60,-60 63,-48 52,-35 24,-32 12,-12 16,40',
    ),
  ),
  // Hair: high at the crown, and flipped out at the ends.
  ink(
    shape(
      '56,-142* 50,-184 8,-216 -52,-212 -96,-172 -108,-112 -98,-62 -116,-42 -164,-50* -146,-16 -106,0 -64,-10 -38,-34 -18,-20 12,-22 38,-44* 14,-54 4,-84 20,-120',
    ),
  ),
  paint('rim', sliver('40,-170 -6,-196 -62,-176 -84,-116 -78,-60', 9)),
  paint('rim', sliver('22,-150 -14,-166 -50,-140 -58,-90 -50,-50', 6)),
  paint('accent', shape('61,-83* 72,-79 68,-75* 70,-70 61,-67 58,-75')),
  // An eye, and what she's done with it.
  paint('rim', sliver('26,-110 42,-119 56,-113', 7)),
  paint('paper', shape('6,-56 15,-46 8,-34 -2,-45')),
];

const heels = (x: number): Part =>
  ink(
    shape(
      `${x - 26},-52 ${x + 8},-52 ${x + 34},-22 ${x + 74},-6* ${x + 72},0* ${x + 30},-3 ${x + 2},-22 ${x - 14},-26 ${x - 18},0* ${x - 25},0* ${x - 28},-30`,
    ),
  );

/** A day dress with a belt, a hand on her hip, and a cigarette for punctuation. */
const stand = (): Drawing => ({
  face: [40, -830],
  parts: [
    ink(limb('52,-694,54 100,-566,46 156,-650,34')),
    ink(limb('-30,-280,76 -26,-150,56 -44,-44,28')),
    heels(-42),
    ink(limb('34,-280,78 46,-150,56 36,-44,28')),
    heels(38),
    paint('rim', sliver('20,-216 28,-140 22,-70', 6)),
    ink(
      shape(
        '-18,-756 -70,-724 -86,-680 -68,-610 -48,-548 -72,-478 -92,-410 -88,-330 -72,-226* 78,-226* 92,-330 92,-416 66,-490 46,-548 76,-618 78,-680 58,-726 16,-756',
      ),
    ),
    paint('paper', shape('-18,-742* 6,-700* 34,-740* 54,-722* 14,-664* -44,-724*')),
    paint('accent', shape('-52,-560* 48,-560* 50,-536* -52,-536*')),
    paint('rim', sliver('-10,-650 -6,-600 6,-566', 8)),
    paint('rim', sliver('-34,-520 -50,-420 -42,-250', 11)),
    paint('rim', sliver('34,-510 52,-400 48,-260', 8)),
    ...placed('translate(0 -744) rotate(-5)', HEAD),
    // A hand on her hip, the elbow well out.
    ink(limb('-62,-694,56 -168,-584,46 -88,-490,34')),
    paint('rim', sliver('-84,-690 -146,-624 -150,-576', 7)),
    ink(shape('-104,-516 -70,-512 -44,-488 -42,-470 -66,-462 -98,-474')),
    ...hand('pinch', 150, -644, -52, false, 0.72),
    paint('paper', limb('144,-698,9 214,-750,9')),
    { ...paint('accent', limb('212,-748,11 219,-754,11')), life: 'ember' },
    { ...paint('paper', sliver('224,-768 240,-812 212,-854 234,-904 218,-950', 9)), life: 'smoke' },
  ],
});

/** At a table 410 high, chin on her hand, holding her cards where nobody can see them. */
const sit = (): Drawing => ({
  face: [60, -770],
  parts: [
    ink(
      shape(
        '-58,-690 -92,-640 -84,-560 -64,-490 -86,-420 -110,-330 -112,-200* 70,-200* 76,-340 54,-430 40,-490 72,-560 76,-630 50,-680 10,-700',
      ),
    ),
    paint('paper', shape('-34,-688* 2,-646* 34,-684* 54,-664* 8,-606* -60,-668*')),
    paint('accent', shape('-68,-500* 42,-500* 46,-476* -72,-476*')),
    paint('rim', sliver('-24,-600 -16,-550 -4,-512', 8)),
    paint('rim', sliver('-52,-460 -74,-370 -70,-230', 11)),
    ...placed('translate(4 -692) rotate(6)', HEAD),
    // The far arm holds the cards.
    ink(limb('58,-630,54 130,-450,46 214,-450,34')),
    paint('paper', shape('216,-566* 262,-578* 286,-470* 240,-458*')),
    paint('accent', shape('225,-559* 257,-567* 276,-477* 244,-469*')),
    ink(shape('246,-580* 302,-566* 282,-454* 228,-468*')),
    paint('paper', shape('250,-576* 296,-564* 278,-456* 234,-468*')),
    paint('accent', shape('257,-566* 287,-558* 272,-467* 243,-475*')),
    ...hand('fist', 204, -452, -12, false, 0.74),
    // The near one holds up the chin.
    ink(limb('-54,-640,58 -26,-450,48 62,-420,40')),
    ink(limb('40,-424,42 92,-540,34 74,-664,28')),
    paint('rim', sliver('-78,-620 -66,-530 -40,-452', 8)),
    paint('rim', sliver('52,-456 86,-540 70,-630', 6)),
    // Knuckles under her jaw, and one finger along it.
    ink(shape('52,-650 44,-684 54,-712 80,-722 100,-712 104,-690 94,-662 84,-640')),
    ink(limb('88,-700,17 100,-728,15 98,-752,12')),
    paint('rim', sliver('58,-706 74,-714 90,-706', 5)),
  ],
});

/** For the Strip: bare shoulders, long gloves, and the one red dress in the room. */
const evening = (): Drawing => ({
  face: [40, -846],
  parts: [
    ink(limb('-26,-290,78 -20,-150,56 -40,-44,28')),
    heels(-38),
    ink(limb('30,-290,78 52,-150,56 52,-44,28')),
    heels(54),
    // Shoulders and arms are bare as far as the gloves.
    ink(shape('-18,-772 -66,-738 -84,-704 -72,-650 60,-650 78,-700 60,-738 16,-772')),
    ink(limb('58,-706,50 104,-590,42 74,-500,34')),
    paint('paper', limb('101,-606,46 92,-540,42 62,-486,34')),
    ink(
      shape(
        '-74,-690* -46,-672 -8,-664 32,-672 68,-690* 62,-620 44,-560 66,-496 92,-420 88,-330 70,-236* -74,-236* -90,-330 -92,-414 -70,-486 -46,-560 -66,-620',
      ),
    ),
    paint(
      'accent',
      shape(
        '-70,-684* -44,-666 -8,-658 30,-666 63,-683* 57,-620 39,-560 60,-494 86,-420 83,-332 66,-240* -70,-240* -84,-330 -86,-414 -64,-486 -40,-560 -60,-620',
      ),
    ),
    // The dark side of it, and three folds.
    paint(
      'ink',
      shape(
        '63,-683* 57,-620 39,-560 60,-494 86,-420 83,-332 66,-240* 34,-240* 50,-330 52,-410 34,-490 18,-560 38,-624',
      ),
      { flat: true },
    ),
    paint('ink', sliver('-14,-640 -18,-590 -30,-556', 9), { flat: true }),
    paint('ink', sliver('-30,-536 -14,-440 -26,-300', 11), { flat: true }),
    paint('ink', sliver('-60,-450 -58,-350 -48,-250', 8), { flat: true }),
    ...placed('translate(0 -760) rotate(-7)', HEAD),
    // Pearls.
    ...['-22,-752', '-10,-744', '3,-740', '16,-742', '27,-749'].map((at) =>
      paint('paper', shape('-6,0 0,-6 6,0 0,6'), { at: `translate(${at})` }),
    ),
    ink(limb('-62,-712,52 -160,-604,44 -84,-506,34')),
    paint('paper', limb('-140,-630,46 -156,-588,44 -92,-512,34')),
    paint('rim', sliver('-80,-708 -124,-664 -146,-628', 7)),
    paint('paper', shape('-104,-532 -70,-528 -42,-502 -42,-484 -66,-476 -98,-490')),
    // A bag the size of a deck of cards. It holds a deck of cards.
    ink(shape('30,-500* 116,-512* 122,-450* 36,-438*')),
    paint('rim', sliver('32,-486 76,-490 120,-498', 6)),
  ],
});

/** At the wheel, a scarf over her hair, looking at the road for once. */
const drive = (): Drawing => ({
  face: [30, -760],
  parts: [
    ink(limb('40,-600,54 140,-520,46 226,-566,34')),
    ink(
      shape(
        '-64,-680 -100,-630 -92,-540 -80,-440 -100,-300* 90,-300* 72,-440 80,-550 78,-620 50,-670 8,-692',
      ),
    ),
    paint('paper', shape('-34,-680* 2,-640* 34,-676* 54,-656* 8,-598* -60,-660*')),
    ...placed('translate(4 -682) rotate(2)', HEAD),
    // Dark glasses, and a scarf at her neck that thinks it's a flag.
    paint('paper', shape('58,-806* 84,-812* 80,-792 62,-790*')),
    ink(
      shape(
        '-34,-700 -80,-722 -128,-706 -176,-724 -228,-708* -194,-690 -218,-668* -164,-682 -116,-668 -70,-676 -30,-672',
      ),
    ),
    paint('rim', sliver('-50,-704 -92,-710 -138,-698 -186,-706', 7)),
    ink(limb('-52,-630,60 10,-490,50 134,-498,36')),
    paint('rim', sliver('-74,-600 -40,-520 10,-466', 8)),
    ...hand('fist', 128, -498, -8, false, 0.76),
    ...hand('fist', 216, -564, -24, false, 0.7),
  ],
});

export const LORRAINE = { stand, sit, evening, drive };
