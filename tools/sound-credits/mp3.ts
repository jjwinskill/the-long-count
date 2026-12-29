/**
 * Whether an MP3 has anything in it besides sound: a title, a name, a picture, a program's notes.
 * They're kept in a block of their own before the sound (ID3 or APE) or after it (TAG).
 */
export function hasExtras(file: Uint8Array): boolean {
  const text = (from: number, length: number) =>
    String.fromCharCode(...file.subarray(from, from + length));
  // Sound starts with eleven bits that are all on.
  const sound = file[0] === 0xff && (file[1]! & 0xe0) === 0xe0;
  return !sound || text(Math.max(0, file.length - 128), 3) === 'TAG';
}
