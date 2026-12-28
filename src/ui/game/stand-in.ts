import type { TableEvent } from '../../engine/events.ts';
import type { Pace } from '../../table/pace.ts';
import { Playback, type Listener } from '../../table/playback.ts';
import type { Stage } from './sitting.ts';

/** Stands in for the table on the page in tests. It has the same timing, and draws nothing. */
export class StandIn implements Stage {
  readonly playback: Playback;

  constructor(pace: Pace = 'full') {
    this.playback = new Playback(pace);
  }

  get pace(): Pace {
    return this.playback.pace;
  }

  play(events: readonly TableEvent[]): void {
    this.playback.add(events);
  }

  skip(): void {
    this.playback.skip();
  }

  listen(listener: Listener): () => void {
    return this.playback.listen(listener);
  }
}
