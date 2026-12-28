import { kitchen } from './kitchen.tsx';
import type { Place } from './place.ts';

/** Lights out. For when it's better not to see. */
export const dark: Place = {
  name: 'Darkness',
  light: kitchen.light,
  haze: '#000000',
  floor: kitchen.floor,
  size: kitchen.size,
  back: () => <rect x={-200} y={-120} width={2000} height={1000} fill="#050304" />,
  crowd: [],
};
