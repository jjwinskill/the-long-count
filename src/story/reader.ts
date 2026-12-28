import type { Scene } from './read.ts';
import type { LineScript, PanelScript, ReplyScript } from './script.ts';

/**
 * Where somebody is in a scene. It's plain data: keep it anywhere, and hand it back later to carry
 * on at the same line.
 */
export interface Bookmark {
  scene: string;
  panel: number;
  step: number;
  /** The reply that was given and which of its lines is up. Only right after a reply. */
  after?: { reply: number; line: number };
}

/** What's on the screen at a bookmark. */
export type Moment = { panel: PanelScript; shot: number } & (
  | { line: LineScript; replies?: undefined }
  | {
      replies: readonly ReplyScript[];
      /** What was said just before, so the question stays up while it's answered. */
      line: LineScript | null;
    }
);

export const start = (scene: Scene): Bookmark => ({ scene: scene.id, panel: 0, step: 0 });

/**
 * A bookmark that was kept somewhere, ready to use. One that's damaged, or from a scene that has
 * been rewritten since, goes back only as far as it has to.
 */
export function resume(scene: Scene, kept: unknown): Bookmark {
  const { scene: id, panel, step, after } = (kept ?? {}) as Partial<Bookmark>;
  if (id !== scene.id || !isIn(scene.panels, panel)) return start(scene);
  const { steps } = scene.panels[panel]!;
  if (!isIn(steps, step)) return { scene: id, panel, step: 0 };
  const now = steps[step]!;
  if (after && 'replies' in now) {
    const { reply, line } = after;
    if (isIn(now.replies, reply) && isIn(now.replies[reply]!.then, line)) {
      return { scene: id, panel, step, after: { reply, line } };
    }
  }
  return { scene: id, panel, step };
}

export function look(scene: Scene, { panel: shot, step, after }: Bookmark): Moment {
  const panel = scene.panels[shot]!;
  const now = panel.steps[step]!;
  if (!('replies' in now)) return { panel, shot, line: now };
  if (after) return { panel, shot, line: now.replies[after.reply]!.then[after.line]! };
  const before = panel.steps[step - 1];
  return {
    panel,
    shot,
    replies: now.replies,
    line: before && !('replies' in before) ? before : null,
  };
}

/**
 * The next line, or null at the end of the scene. It never moves past a question that hasn't been
 * answered. What was answered makes no difference to where it goes.
 */
export function next(scene: Scene, now: Bookmark): Bookmark | null {
  const { scene: id, panel, step, after } = now;
  const { steps } = scene.panels[panel]!;
  const current = steps[step]!;
  if ('replies' in current) {
    if (!after) return now;
    if (after.line + 1 < current.replies[after.reply]!.then.length) {
      return { ...now, after: { ...after, line: after.line + 1 } };
    }
  }
  if (step + 1 < steps.length) return { scene: id, panel, step: step + 1 };
  return panel + 1 < scene.panels.length ? { scene: id, panel: panel + 1, step: 0 } : null;
}

/** Gives a reply, and moves to the first line it gets back. */
export function answer(scene: Scene, now: Bookmark, reply: number): Bookmark {
  const current = scene.panels[now.panel]!.steps[now.step]!;
  if (now.after || !('replies' in current) || !current.replies[reply]) return now;
  return { ...now, after: { reply, line: 0 } };
}

function isIn(list: readonly unknown[], at: unknown): at is number {
  return Number.isInteger(at) && (at as number) >= 0 && (at as number) < list.length;
}
