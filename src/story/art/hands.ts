import { limb, shape, sliver } from './curve.ts';
import { ink, paint, placed, type Part } from './drawing.ts';

/** Right hands, seen from the back. The wrist is at 0, 0 and the fingers go right. */
const HANDS = {
  /** Around the rim of a glass, a phone or somebody's collar. */
  fist: [
    ink(shape('-14,-20 16,-28 50,-32 74,-24 80,-4 74,16 54,28 20,26 -14,20')),
    paint('rim', sliver('56,-14 66,-10 74,-12', 5)),
    paint('rim', sliver('54,2 64,5 73,3', 5)),
  ],
  /** Two fingers out, for a cigarette, a cigar or a card. */
  pinch: [
    ink(
      shape(
        '-14,-18 22,-28 52,-38 84,-54 102,-58 106,-50 86,-38 66,-24 84,-22 90,-14 74,-8 60,-2 66,8 58,18 26,24 -14,18',
      ),
    ),
    ink(shape('6,-22 26,-46 52,-62 62,-58 50,-42 34,-24')),
  ],
  /** Flat, as on a table. */
  flat: [
    ink(shape('-14,-17 20,-25 58,-26 94,-18 116,-5 114,6 92,9 96,15 84,20 52,22 20,22 -14,18')),
    ink(shape('16,-20 34,-38 56,-42 62,-34 50,-18')),
  ],
  /** Open and turned up: be my guest. */
  open: [
    ink(
      shape(
        '-14,-18 20,-23 52,-22 86,-32 110,-36 118,-27 104,-17 114,-11 110,-1 88,5 60,17 24,22 -14,18',
      ),
    ),
    ink(shape('10,-18 16,-46 28,-64 38,-60 36,-40 36,-18')),
  ],
  /** One finger. The door is over there. */
  point: [
    ink(
      shape(
        '-14,-18 20,-28 54,-28 100,-22 128,-16 128,-7 98,-6 68,-6 76,4 70,18 52,26 20,24 -14,18',
      ),
    ),
    ink(shape('18,-24 40,-38 60,-36 60,-26 40,-14')),
  ],
} as const satisfies Record<string, readonly Part[]>;

export type Hand = keyof typeof HANDS;

/** A hand at the end of an arm. `flip` turns it over, thumb down. */
export function hand(kind: Hand, x: number, y: number, turn = 0, flip = false, size = 1): Part[] {
  const over = flip ? ` scale(${size} ${-size})` : size === 1 ? '' : ` scale(${size})`;
  return placed(`translate(${x} ${y}) rotate(${turn})${over}`, HANDS[kind]);
}

/** A shirt cuff across a wrist. */
export function cuff(x: number, y: number, turn: number, width: number): Part {
  return paint('paper', limb(`0,${-width / 2},13 0,${width / 2},13`), {
    at: `translate(${x} ${y}) rotate(${turn})`,
  });
}
