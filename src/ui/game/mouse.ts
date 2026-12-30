/** Where the mouse was last, before whatever it's doing now. Nowhere until it has moved. */
let last = { x: NaN, y: NaN };

/**
 * Keeps track of the mouse, from the first page on. It's on the window, which hears of everything
 * after the buttons have, so that they can still ask where it was before.
 */
export function followMouse(): void {
  window.addEventListener('pointermove', ({ clientX: x, clientY: y }) => (last = { x, y }));
}

/**
 * Whether the mouse is where it was. A browser says that it's on a button also when it's the button
 * that has come, and then nobody has pointed at anything.
 */
export function isMouseStill({ clientX, clientY }: { clientX: number; clientY: number }): boolean {
  return Math.hypot(clientX - last.x, clientY - last.y) < 1;
}
