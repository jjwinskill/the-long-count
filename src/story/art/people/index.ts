import { CROWD } from '../crowd.ts';
import type { Drawing } from '../drawing.ts';
import { CALLOWAY } from './calloway.ts';
import { DUB } from './dub.ts';
import { EARL } from './earl.ts';
import { GUS } from './gus.ts';
import { LORRAINE } from './lorraine.ts';
import { PRUITT } from './pruitt.ts';

export interface Pose {
  draw: () => Drawing;
  /** What they're doing, for people who can't see it: "Earl Tackett deals a card." */
  does: string;
  /** Drawn to sit or lean at a table, and cut off below it. The picture adds one where there's none. */
  atTable?: true;
  /** Only makes sense in one place, such as at the wheel of a car. */
  onlyAt?: string;
}

interface Person {
  name: string;
  /** So that the check over the script knows who "she" can be. */
  gender: 'man' | 'woman';
  /** How to know them by their outline alone. */
  outline: string;
  poses: Record<string, Pose>;
}

/** Everybody who can be in a picture, and everything they can be doing in it. */
export const PEOPLE = {
  earl: {
    name: 'Earl Tackett',
    gender: 'man',
    outline:
      'An old man, thin and stooped, bald on top with tufts of hair sticking out behind. At home he wears a dealer’s eyeshade; in town, a flat cap, a long coat and a cane.',
    poses: {
      deal: { draw: EARL.deal, does: 'deals a card across the table', atTable: true },
      listen: { draw: EARL.listen, does: 'leans back with a mug of coffee', atTable: true },
      laugh: { draw: EARL.laugh, does: 'throws his head back and laughs', atTable: true },
      stand: { draw: EARL.stand, does: 'stands, stooped, with a deck in his hand' },
      out: { draw: EARL.out, does: 'stands in his cap and coat, leaning on a cane' },
    },
  },
  lorraine: {
    name: 'Lorraine Voss',
    gender: 'woman',
    outline:
      'A slim woman with big hair that flips out at the ends. She stands with a hand on her hip and one elbow well out.',
    poses: {
      stand: { draw: LORRAINE.stand, does: 'stands with a hand on her hip, smoking' },
      sit: {
        draw: LORRAINE.sit,
        does: 'sits with her chin on her hand, holding her cards close',
        atTable: true,
      },
      evening: { draw: LORRAINE.evening, does: 'stands in a red dress and long gloves' },
      drive: {
        draw: LORRAINE.drive,
        does: 'drives, her scarf streaming out behind her',
        onlyAt: 'road',
      },
    },
  },
  calloway: {
    name: 'Royce Calloway',
    gender: 'man',
    outline:
      'A huge man, very wide at the shoulders, with an overcoat worn like a cape, a mane of swept-back hair and a cigar.',
    poses: {
      stand: { draw: CALLOWAY.stand, does: 'stands with his coat over his shoulders and a cigar' },
      sit: { draw: CALLOWAY.sit, does: 'sits back with a cigar and an open hand', atTable: true },
      lean: { draw: CALLOWAY.lean, does: 'leans over the table on both hands', atTable: true },
    },
  },
  dub: {
    name: 'Dub Hensley',
    gender: 'man',
    outline:
      'A round man with a big belly, no neck and a small hat. His thumbs are in his suspenders and his elbows stick out.',
    poses: {
      stand: { draw: DUB.stand, does: 'stands with his thumbs in his suspenders' },
      door: { draw: DUB.door, does: 'points at the door' },
      loom: { draw: DUB.loom, does: 'leans in close' },
    },
  },
  gus: {
    name: 'Gus Lindqvist',
    gender: 'man',
    outline:
      'The tallest of them, long and thin, in a wide cowboy hat and boots, with a mustache like a broom. His arms are usually folded.',
    poses: {
      stand: { draw: GUS.stand, does: 'stands with his arms folded' },
      phone: { draw: GUS.phone, does: 'talks on the house phone' },
      lean: { draw: GUS.lean, does: 'leans on the rail, watching' },
    },
  },
  pruitt: {
    name: 'Mr. Pruitt',
    gender: 'man',
    outline:
      'A small, narrow man, straight as a ruler, with smooth hair, a sharp nose and thick square glasses. He keeps his hands behind his back.',
    poses: {
      stand: { draw: PRUITT.stand, does: 'stands with his hands behind his back' },
      write: { draw: PRUITT.write, does: 'writes in a small book' },
      whisper: { draw: PRUITT.whisper, does: 'leans in to whisper' },
    },
  },
  dealer: {
    name: 'The dealer',
    gender: 'man',
    outline:
      'A dealer in a big bow tie, with a deck in one hand and a card in the other. Cut off at the table.',
    poses: { deal: { draw: CROWD.dealer, does: 'deals', atTable: true } },
  },
  heavy: {
    name: 'The big man',
    gender: 'man',
    outline: 'A slab of a man in a hat, with his fists down at his sides.',
    poses: {
      stand: { draw: CROWD.heavy, does: 'stands in the way' },
      swing: { draw: CROWD.swing, does: 'comes closer, with his fist up' },
    },
  },
  waitress: {
    name: 'The waitress',
    gender: 'woman',
    outline: 'A waitress in an apron, holding up a tray of drinks.',
    poses: { stand: { draw: CROWD.waitress, does: 'brings a tray of drinks' } },
  },
} as const satisfies Record<string, Person>;

export type PersonId = keyof typeof PEOPLE;
export type PoseOf<Who extends PersonId> = keyof (typeof PEOPLE)[Who]['poses'] & string;
