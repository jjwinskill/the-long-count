import type { TableEvent } from '../../engine/events.ts';
import type { TableView } from '../../engine/look.ts';
import type { Pace } from '../../table/pace.ts';
import { Playback, type Listener } from '../../table/playback.ts';
import type { Stage } from './sitting.ts';

/** Stands in for the table on the page in tests. It has the same timing, and draws nothing. */
export class StandIn implements Stage {
  readonly playback: Playback;

  constructor(pace: Pace = 'full') {
    this.playback = new Playback(pace);
  }

  /** What the table was last opened with, for a player who has come back. */
  opened: TableView | null = null;
  /** Everything it has been given to show since then. */
  given: TableEvent[] = [];

  showNow(view: TableView): void {
    this.playback.skip();
    this.opened = view;
    this.given = [];
  }

  play(events: readonly TableEvent[]): void {
    this.given.push(...events);
    this.playback.add(events);
  }

  skip(): void {
    this.playback.skip();
  }

  listen(listener: Listener): () => void {
    return this.playback.listen(listener);
  }
}
