import { createContext } from 'react';

/**
 * The way back to the title from wherever the player is, for a page that only turns up when something
 * couldn't be fetched. Null on a page that has no title, such as a scene that's tried out by itself.
 */
export const ToTitle = createContext<(() => void) | null>(null);
