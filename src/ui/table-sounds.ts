import type { How, Sound } from '../audio/sound.ts';
import type { SoundName } from '../audio/recordings.ts';
import type { TableEvent } from '../engine/events.ts';
import type { Listener } from '../table/playback.ts';

/** The table's own player is in the middle. Everybody else's chips are further away. */
const PLAYER = 2;
/** How far the shuffle has got when the two halves start to fall together, in `between.ts`. */
const RIFFLES = [0.276, 0.596];
/** Seat 0 is on the right. A phone's two speakers are close together, so it's never far. */
const TO_THE_SIDE = 0.22;

interface Heard extends How {
  sound: SoundName;
}

/**
 * Gives the table its sounds: a slide when a card starts to move, a snap when it lands. They follow
 * what's shown, and nothing in them depends on which card it is, who won, or what comes next.
 *
 * Whatever happens in one moment, as after skipping ahead, makes one sound and not ten.
 */
export function playTable(
  screen: { listen(listener: Listener): () => void },
  sound: Pick<Sound, 'play'>,
): () => void {
  let started: TableEvent[] = [];
  let landed: TableEvent[] = [];
  let inTheAir: (() => void)[] = [];
  let riffled = 0;

  const moment = () => {
    const [leaving, here] = [started, landed];
    started = [];
    landed = [];
    const [last] = here.flatMap(landing).slice(-1);
    if (here.length > 0) {
      for (const stop of inTheAir) stop();
      inTheAir = [];
    }
    if (last) sound.play(last.sound, last);
    // Something that has landed already was never seen to move.
    const moving = leaving.filter((event) => !here.includes(event)).slice(-1);
    for (const event of moving) {
      inTheAir.push(...setOff(event).map((one) => sound.play(one.sound, one)));
    }
  };
  const soon = () => {
    // Everything that happens before the browser gets around to this is the same moment.
    if (started.length + landed.length === 1) queueMicrotask(moment);
  };
  return screen.listen({
    started: (event) => {
      started.push(event);
      riffled = 0;
      soon();
    },
    // The riffles go by the picture, which can stop, or change its speed, at any moment.
    moved: (event, part) => {
      if (event.type !== 'shuffled' || event.faceUp.length > 0) return;
      const due = RIFFLES.filter((from) => part >= from).length;
      if (due > riffled) inTheAir.push(sound.play('riffle'));
      riffled = due;
    },
    shown: (event) => {
      landed.push(event);
      soon();
    },
  });
}

/** What's heard when something starts to move. */
export function setOff(event: TableEvent): Heard[] {
  switch (event.type) {
    case 'card-dealt':
      return [{ sound: 'card slides', ...from(event.seat) }];
    case 'dealer-dealt':
    case 'dealer-dealt-face-down':
    case 'burned':
    case 'cut-card-out':
      return [{ sound: 'card slides' }];
    case 'dealer-turned-over':
      return [{ sound: 'card turns' }];
    case 'round-over':
      return [{ sound: 'cards gathered' }];
    case 'shuffled':
      // In the middle of a round the cards go straight back into the shoe, without the riffles.
      return event.faceUp.length > 0 ? [{ sound: 'card slides' }] : [];
    default:
      return [];
  }
}

/** What's heard when it lands. */
export function landing(event: TableEvent): Heard[] {
  switch (event.type) {
    case 'card-dealt':
      return [{ sound: 'card lands', ...from(event.seat) }];
    case 'dealer-dealt':
    case 'dealer-dealt-face-down':
    case 'dealer-turned-over':
      return [{ sound: 'card lands' }];
    case 'burned':
      return [{ sound: 'card lands', volume: 0.5 }];
    case 'shuffled':
      return [{ sound: 'deck down' }];
    case 'bet-placed':
      return [{ sound: 'chip lands', ...from(event.seat) }];
    case 'cash-changed':
      // A tip is a chip put down for the dealer. New chips are silent, whoever takes them.
      return event.seat === PLAYER && event.change < 0 ? [{ sound: 'chip lands' }] : [];
    case 'insurance-answered':
      return event.insurance > 0 ? [{ sound: 'chip lands', ...from(event.seat) }] : [];
    case 'played':
      return event.play === 'double' || event.play === 'split'
        ? [{ sound: 'chip lands', ...from(event.seat) }]
        : [];
    case 'settled':
    case 'insurance-settled':
      // The same for chips that come and chips that go. A push moves none.
      return event.net === 0 ? [] : [{ sound: 'chips spill', ...from(event.seat) }];
    default:
      return [];
  }
}

function from(seat: number): How {
  return seat === PLAYER ? {} : { volume: 0.55, pan: (PLAYER - seat) * TO_THE_SIDE };
}
