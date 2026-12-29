/** Made from docs/audio-credits.md by tools/sound-credits/plugin.ts. */
declare module 'virtual:sound-credits' {
  const credits: readonly {
    files: readonly string[];
    title: string;
    author: string;
    license: string;
    licenseLink: string;
    source: string;
    notes: string;
  }[];
  export default credits;
}
