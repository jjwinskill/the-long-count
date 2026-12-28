import { limb, shape, sliver } from '../curve.ts';
import { ink, paint, placed, type Drawing, type Part } from '../drawing.ts';
import { cuff, hand } from '../hands.ts';

const HEAD: readonly Part[] = [
  ink(
    shape(
      '-62,60 -62,-30 -72,-90 -60,-140 0,-170 48,-158 64,-142* 74,-132 66,-118* 80,-102 96,-88* 84,-76 72,-75* 82,-66 71,-60* 79,-52 74,-42 90,-28 88,-6 62,10 40,16 46,60',
    ),
  ),
  // Silver hair, swept back like a wave about to break.
  ink(
    shape(
      '56,-134* 70,-164 68,-204 34,-238 -22,-244 -76,-222 -120,-190 -174,-186* -138,-152 -168,-118* -122,-102 -112,-60 -70,-44 -46,-86 -22,-108 -12,-140 20,-146',
    ),
  ),
  paint('rim', sliver('54,-190 24,-222 -28,-222 -84,-192 -140,-176', 12)),
  paint('rim', sliver('52,-164 16,-196 -36,-184 -86,-144 -136,-120', 10)),
  paint('rim', sliver('40,-150 0,-170 -42,-148 -76,-104 -96,-66', 8)),
  paint('rim', sliver('30,-122 50,-128 70,-120', 9)),
  paint('rim', sliver('44,-86 56,-62 44,-34', 7)),
  // The jaw, and the one under it.
  paint('rim', sliver('84,-6 52,4 14,-14', 6)),
];

const cigar = (at: string): Part[] => [
  paint('shade', limb('0,0,21 74,0,18'), { at }),
  paint('paper', limb('16,-9,7 16,9,7'), { at }),
  { ...paint('accent', limb('72,0,19 82,0,18'), { at }), life: 'ember' },
];

/** Lit, and clamped in the corner of his mouth. */
const SMOKING: readonly Part[] = [
  ...HEAD,
  ...cigar('translate(62 -57) rotate(-13)'),
  { ...paint('paper', sliver('150,-92 170,-140 146,-196 174,-250 156,-300', 11)), life: 'smoke' },
];

const flower = (x: number, y: number): Part =>
  paint('accent', shape('-20,-4 -8,-20 10,-18 22,-2 12,18 -10,18'), {
    at: `translate(${x} ${y})`,
  });

/** An overcoat worn over the shoulders like a cape, and all the time in the world. */
const stand = (): Drawing => ({
  face: [44, -950],
  parts: [
    ink(shape('-136,-430* 10,-430* -4,-200 -20,-30* -124,-30* -136,-200')),
    ink(shape('6,-430* 136,-430* 134,-200 124,-30* 22,-30* 12,-200')),
    ink(shape('-134,-36* -30,-38* 0,-12 6,0* -140,0*')),
    ink(shape('18,-38* 122,-38* 176,-14 188,0* 18,0*')),
    paint('rim', sliver('-70,-400 -66,-220 -76,-60', 9)),
    paint('rim', sliver('76,-400 84,-220 74,-60', 9)),
    ink(
      shape(
        '-60,-870 -176,-838 -240,-776 -258,-640 -278,-440 -300,-250* -190,-222 -84,-236* -40,-560 50,-560 104,-236* 200,-222 292,-250* 270,-440 250,-640 230,-776 166,-836 60,-870',
      ),
    ),
    ink(shape('-70,-846 66,-846 138,-700 128,-404* -116,-404* -128,-700')),
    paint('paper', shape('-38,-852* 52,-852* 36,-740 14,-610* -20,-740')),
    paint('ink', shape('-40,-846* 8,-824 56,-846* 54,-804* 8,-818 -38,-804*'), { flat: true }),
    paint('ink', sliver('10,-800 12,-720 13,-640', 7), { flat: true }),
    // A dinner jacket's lapels, and the coat's own.
    paint('rim', sliver('-48,-846 -44,-720 8,-590', 11)),
    paint('rim', sliver('8,-590 10,-500 -6,-410', 6)),
    paint('rim', sliver('-92,-856 -140,-680 -116,-420 -110,-240', 16)),
    paint('rim', sliver('100,-856 160,-680 146,-420 130,-240', 16)),
    paint('rim', sliver('-206,-760 -216,-560 -232,-300', 14)),
    paint('rim', sliver('-168,-700 -176,-480 -180,-260', 9)),
    ...placed('translate(4 -862)', SMOKING),
    flower(-86, -724),
    // A hand on his lapel, as if the building were pinned to it.
    ink(limb('178,-700,104 186,-540,92 112,-604,74')),
    paint('rim', sliver('148,-584 178,-534 146,-548', 8)),
    cuff(106, -610, -136, 66),
    ...hand('fist', 98, -618, -140, true, 1.04),
  ],
});

/** Behind a desk or a table, 410 high: come in, sit down, what are you drinking? */
const sit = (): Drawing => ({
  face: [24, -790],
  parts: [
    ink(
      shape(
        '-80,-712 -186,-680 -252,-610 -270,-480 -284,-300 -290,-180* 280,-180* 268,-320 252,-480 230,-620 160,-684 44,-712',
      ),
    ),
    ink(shape('-90,-690 46,-690 126,-560 130,-200* -130,-200* -140,-560')),
    paint('paper', shape('-58,-694* 34,-694* 18,-580 -4,-450* -40,-580')),
    paint('ink', shape('-60,-688* -12,-666 38,-688* 36,-646* -12,-660 -58,-646*'), { flat: true }),
    paint('ink', sliver('-10,-640 -8,-560 -6,-480', 7), { flat: true }),
    paint('rim', sliver('-68,-688 -64,-560 -10,-430', 11)),
    paint('rim', sliver('-112,-700 -164,-520 -144,-300 -150,-200', 16)),
    paint('rim', sliver('84,-700 150,-520 142,-330 146,-200', 16)),
    paint('rim', sliver('-216,-610 -230,-420 -244,-240', 14)),
    ...placed('translate(-16 -704) rotate(-3)', SMOKING),
    flower(-104, -570),
    // One hand holds the table, and the other holds the room.
    ink(limb('186,-560,104 236,-440,90 316,-500,74')),
    paint('rim', sliver('176,-500 226,-410 280,-440', 9)),
    cuff(324, -508, -38, 66),
    ...hand('open', 336, -518, -34, false, 1.06),
    ink(limb('-206,-560,108 -150,-430,94 -30,-438,78')),
    paint('rim', sliver('-220,-520 -186,-430 -110,-396', 10)),
    cuff(-22, -440, 4, 66),
    ...hand('flat', -12, -434, 6, false, 1.06),
  ],
});

/** Both hands on the table, 410 high. The charm has gone home. */
const lean = (): Drawing => ({
  face: [150, -760],
  parts: [
    ink(limb('150,-640,104 206,-520,86 206,-430,70')),
    ink(
      shape(
        '-210,-180* -250,-360 -240,-540 -170,-680 -60,-740 60,-734 150,-690 180,-620 150,-520 120,-400 116,-180*',
      ),
    ),
    paint('paper', shape('62,-722* 112,-690* 112,-610 88,-520* 74,-620')),
    paint('ink', sliver('70,-700 92,-650 120,-672', 13), { flat: true }),
    paint('rim', sliver('30,-722 40,-610 90,-500', 11)),
    paint('rim', sliver('-120,-690 -170,-540 -170,-360 -150,-200', 16)),
    paint('rim', sliver('-40,-560 -20,-420 -40,-220', 11)),
    ...placed('translate(92 -700) rotate(14)', SMOKING),
    flower(4, -640),
    cuff(208, -436, 80, 62),
    ...hand('flat', 208, -424, 2, false, 1.06),
    ink(limb('-100,-660,120 -96,-520,100 -10,-430,78')),
    paint('rim', sliver('-130,-640 -128,-530 -80,-450', 11)),
    cuff(-6, -434, 40, 66),
    ...hand('flat', 4, -426, 4, false, 1.1),
  ],
});

export const CALLOWAY = { stand, sit, lean };
