import { availableParallelism } from 'node:os';
import { Worker } from 'node:worker_threads';
import type { Options, Result, TaskName } from './tasks.ts';
import type { Order } from './worker.ts';

/** Two cores stay free, so that the computer can still be used during a long run. */
export const USUAL_WORKERS = Math.max(1, availableParallelism() - 2);

/**
 * Spreads tasks over the processor cores. The results come back in the order of the tasks, however
 * many workers there are and whoever finishes first, so the answer never depends on the computer.
 */
export class Crew {
  readonly #workers: Worker[];
  readonly #idle: Worker[];
  readonly #waiting: { order: Order; done: (result: unknown) => void }[] = [];
  readonly #busy = new Map<Worker, (result: unknown) => void>();
  readonly #failure = Promise.withResolvers<never>();

  constructor(size: number = USUAL_WORKERS) {
    // Whoever is waiting for a result hears about a failure. If nobody is, it can be ignored.
    this.#failure.promise.catch(() => {});
    this.#workers = Array.from({ length: size }, () => {
      const worker = new Worker(new URL('./worker.ts', import.meta.url));
      worker.on('message', (result: unknown) => {
        const done = this.#busy.get(worker)!;
        this.#busy.delete(worker);
        this.#idle.push(worker);
        this.#handOut();
        done(result);
      });
      worker.on('error', (error) => this.#failure.reject(error));
      return worker;
    });
    this.#idle = [...this.#workers];
  }

  /** Does one kind of task with each of these options. */
  run<Name extends TaskName>(name: Name, options: Options<Name>[]): Promise<Result<Name>[]> {
    const results = options.map(
      (one) =>
        new Promise((done) => {
          this.#waiting.push({ order: { name, options: one }, done });
        }),
    );
    this.#handOut();
    const all = Promise.all(results) as Promise<Result<Name>[]>;
    return Promise.race([all, this.#failure.promise]);
  }

  #handOut(): void {
    while (this.#waiting.length > 0 && this.#idle.length > 0) {
      const { order, done } = this.#waiting.shift()!;
      const worker = this.#idle.pop()!;
      this.#busy.set(worker, done);
      worker.postMessage(order);
    }
  }

  async close(): Promise<void> {
    await Promise.all(this.#workers.map((worker) => worker.terminate()));
  }
}
