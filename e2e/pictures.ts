import type { Page } from '@playwright/test';

/** How different two pictures of the table are, as a share of all their dots. */
export async function difference(page: Page, one: Buffer, other: Buffer): Promise<number> {
  return page.evaluate(
    async ([a, b]) => {
      const dots = async (picture: string) => {
        const image = new Image();
        image.src = `data:image/png;base64,${picture}`;
        await image.decode();
        const canvas = new OffscreenCanvas(image.width, image.height);
        const pen = canvas.getContext('2d')!;
        pen.drawImage(image, 0, 0);
        return pen.getImageData(0, 0, image.width, image.height).data;
      };
      const [first, second] = await Promise.all([dots(a!), dots(b!)]);
      let different = 0;
      for (let at = 0; at < first.length; at += 4) {
        const change =
          Math.abs(first[at]! - second[at]!) + Math.abs(first[at + 1]! - second[at + 1]!);
        if (change > 40) different += 1;
      }
      return different / (first.length / 4);
    },
    [one.toString('base64'), other.toString('base64')],
  );
}
