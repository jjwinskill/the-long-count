import { parentPort } from 'node:worker_threads';
import { TASKS, type Options, type TaskName } from './tasks.ts';

export interface Order {
  name: TaskName;
  options: Options<TaskName>;
}

parentPort!.on('message', ({ name, options }: Order) => {
  const task = TASKS[name] as (options: Options<TaskName>) => unknown;
  parentPort!.postMessage(task(options));
});
