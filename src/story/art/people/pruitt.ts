import { limb, shape, sliver } from '../curve.ts';
import { ink, paint, placed, type Drawing, type Part } from '../drawing.ts';
import { cuff, hand } from '../hands.ts';

const HEAD: readonly Part[] = [
  ink(
    shape(
      '-24,50 -26,-16 -58,-62 -68,-114 -58,-164 -8,-192 38,-182 55,-154 56,-122 61,-106 80,-90 97,-77* 76,-73 65,-70 66,-60 64,-54 66,-44 58,-34 38,-28 22,-18 10,-6 14,50',
    ),
  ),
  // Hair painted on.
  paint('rim', sliver('50,-160 10,-176 -40,-158 -58,-114', 7)),
  paint('rim', sliver('44,-148 6,-160 -34,-140 -46,-100', 5)),
  paint('rim', sliver('44,-60 54,-57 64,-59', 4)),
  // Glasses as thick as a safe door.
  ink(shape('40,-131* 80,-133* 83,-98* 43,-96*')),
  paint('paper', shape('49,-124* 73,-125* 75,-106* 52,-105*')),
  paint('rim', sliver('38,-120 10,-116 -22,-108', 7)),
];

const LEGS: readonly Part[] = [
  ink(shape('-70,-420* 6,-420* -4,-240 -16,-26* -62,-26* -72,-240')),
  ink(shape('-10,-420* 70,-420* 66,-240 50,-26* 2,-26* 0,-240')),
  ink(shape('-66,-32* -14,-32* 42,-10 56,0* -66,0*')),
  ink(shape('-4,-32* 52,-32* 108,-10 124,0* -4,0*')),
  paint('rim', sliver('-34,-360 -34,-220 -40,-50', 7)),
  paint('rim', sliver('32,-360 34,-220 26,-50', 7)),
];

const JACKET: readonly Part[] = [
  ink(
    shape('-28,-732 -78,-704 -90,-640 -74,-520 -82,-350* 82,-350* 74,-520 86,-640 72,-704 22,-732'),
  ),
  paint('paper', shape('-18,-744* 26,-744* 48,-706* 34,-590* 8,-690*')),
  paint('ink', shape('14,-728* 34,-728* 40,-620* 32,-596* 20,-690*'), { flat: true }),
  paint('rim', sliver('-22,-734 -14,-660 32,-576', 9)),
  paint('rim', sliver('52,-712 58,-640 34,-576', 6)),
  paint('rim', sliver('34,-576 40,-480 30,-360', 6)),
  // Three points of a handkerchief, measured.
  paint('paper', shape('-42,-632* -36,-650* -28,-638* -20,-654* -12,-640* -4,-652* -4,-628*')),
];

/** Straight as a ruler, hands behind his back. */
const stand = (): Drawing => ({
  face: [40, -790],
  parts: [
    ...LEGS,
    ink(limb('-62,-664,66 -138,-520,56 -84,-404,46')),
    paint('rim', sliver('-88,-650 -140,-540 -116,-450', 8)),
    paint('paper', limb('-104,-418,12 -64,-404,12')),
    ink(shape('-110,-400 -66,-396 -52,-372 -66,-346 -100,-350')),
    ...JACKET,
    ...placed('translate(-4 -716)', HEAD),
    paint('rim', sliver('-60,-600 -52,-500 -58,-370', 8)),
  ],
});

/** Writing something down. It might be about you. */
const write = (): Drawing => ({
  face: [44, -780],
  parts: [
    ...LEGS,
    ink(limb('58,-660,60 112,-550,52 196,-566,40')),
    ...JACKET,
    ...placed('translate(-2 -716) rotate(8)', HEAD),
    // A small notebook, open, held up close.
    ink(shape('158,-640* 232,-664* 262,-560* 190,-536*')),
    paint('paper', shape('150,-634* 222,-658* 250,-558* 180,-534*')),
    paint('shade', sliver('166,-618 192,-630 216,-634', 5)),
    paint('shade', sliver('172,-598 198,-610 222,-614', 5)),
    paint('shade', sliver('178,-578 200,-588 220,-592', 5)),
    ink(limb('-62,-664,68 -84,-530,58 40,-540,48')),
    paint('rim', sliver('-86,-650 -104,-560 -70,-516', 8)),
    ink(limb('30,-542,50 90,-590,44 126,-640,36')),
    paint('rim', sliver('30,-568 80,-606 112,-650', 6)),
    cuff(128, -646, -56, 44),
    ...hand('pinch', 134, -652, -36, false, 0.74),
    paint('shade', limb('160,-762,9 186,-664,8')),
  ],
});

/** Leaning in to the boss's ear. */
const whisper = (): Drawing => ({
  face: [150, -740],
  parts: [
    ...LEGS,
    ink(
      shape(
        '34,-706 -36,-690 -78,-620 -76,-500 -84,-350* 84,-350* 84,-480 112,-600 118,-660 88,-704',
      ),
    ),
    paint('paper', shape('64,-712* 98,-694* 112,-660* 84,-570* 72,-660*')),
    paint('ink', shape('88,-690* 106,-682* 100,-606* 90,-580* 84,-650*'), { flat: true }),
    paint('rim', sliver('56,-704 58,-630 84,-560', 9)),
    paint('rim', sliver('84,-560 66,-460 56,-360', 6)),
    paint('rim', sliver('-34,-640 -48,-510 -56,-370', 8)),
    ...placed('translate(82 -690) rotate(12)', HEAD),
    // A hand beside his mouth, so nobody reads it.
    ink(limb('-26,-650,68 10,-530,58 150,-580,46')),
    ink(limb('140,-582,48 222,-606,40 240,-642,34')),
    paint('rim', sliver('-52,-630 -20,-540 40,-510', 8)),
    cuff(241, -646, -80, 42),
    ...hand('flat', 243, -654, -100, false, 0.76),
  ],
});

export const PRUITT = { stand, write, whisper };
