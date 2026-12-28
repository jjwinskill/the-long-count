/** Film grain, made once: a small square of faint dots that repeats over every picture. */
let grain: string | null = null;

export function filmGrain(): string {
  if (grain !== null) return grain;
  const size = 160;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const pen = canvas.getContext('2d');
  if (!pen) return (grain = 'none');
  const dots = pen.createImageData(size, size);
  // Always the same dots, so that two pictures of the same scene are the same.
  let seed = 1964;
  for (let at = 0; at < dots.data.length; at += 4) {
    seed = (seed * 48271) % 2147483647;
    const shade = seed % 2 ? 255 : 0;
    dots.data.set([shade, shade, shade, (seed >> 8) % 15], at);
  }
  pen.putImageData(dots, 0, 0);
  return (grain = `url(${canvas.toDataURL()})`);
}
