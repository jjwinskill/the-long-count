/** Who made one of the recordings, as docs/audio-credits.md has it. */
export interface Credit {
  /** The files made from it, without their endings. */
  files: string[];
  title: string;
  author: string;
  license: string;
  licenseLink: string;
  source: string;
  /** What was done to it, and why the tune is free if it has one. */
  notes: string;
}

/**
 * Reads the tables in docs/audio-credits.md. A row is a credit when its first cell has file names
 * in it, such as `card-lands-1` to `card-lands-6`. The columns are explained on that page.
 */
export function creditsIn(page: string): Credit[] {
  return page.split('\n').flatMap((line) => {
    if (!line.startsWith('|')) return [];
    const cells = line.split('|').slice(1, -1);
    const [files = '', title = '', author = '', license = '', ...notes] = cells.map((cell) =>
      cell.trim(),
    );
    const names = filesIn(files);
    if (names.length === 0) return [];
    const [name, source] = link(title);
    const [terms, licenseLink] = link(license);
    return [
      {
        files: names,
        title: name,
        source,
        author,
        license: terms,
        licenseLink,
        notes: notes[0] ?? '',
      },
    ];
  });
}

const FREE =
  /^https:\/\/creativecommons\.org\/(publicdomain\/zero\/1\.0|licenses\/by\/[1-4]\.\d)\/$/;

/** What's wrong with the credits, in words. Nothing if every recording has a whole one. */
export function problems(files: readonly string[], page: string): string[] {
  const credits = creditsIn(page);
  const wrong: string[] = [];
  for (const file of files) {
    const own = credits.filter((credit) => credit.files.includes(file));
    if (own.length === 0) wrong.push(`${file} has no credit.`);
  }
  for (const credit of credits) {
    const where = credit.files[0]!;
    for (const file of credit.files) {
      if (!files.includes(file)) wrong.push(`${file} is credited, but there’s no such recording.`);
    }
    if (!credit.title) wrong.push(`${where} has no title.`);
    if (!credit.author) wrong.push(`${where} doesn’t say who made it.`);
    if (!/^https:\/\//.test(credit.source)) wrong.push(`${where} has no link to where it’s from.`);
    // Only these allow changing it and selling it. ShareAlike, which would ask something of the whole
    // game, isn't among them: it takes a decision first.
    if (!FREE.test(credit.licenseLink)) {
      wrong.push(`${where} has no link to a license that lets us change and sell it.`);
    }
    if (!credit.notes) wrong.push(`${where} doesn’t say what was changed.`);
  }
  return wrong;
}

/** `card-lands-1` to `card-lands-6` is six files, and names between commas are one each. */
function filesIn(cell: string): string[] {
  return cell.split(',').flatMap((part) => {
    const names = [...part.matchAll(/`([a-z0-9-]+)`/g)].map(([, name]) => name!);
    const [first, last] = names;
    if (!first || !last || !/` to `/.test(part)) return names;
    const [start, end] = [first, last].map((name) => /^(.*-)(\d+)$/.exec(name));
    if (!start || !end || start[1] !== end[1]) return names;
    const [from, to] = [Number(start[2]), Number(end[2])];
    return Array.from({ length: to - from + 1 }, (_, index) => `${start[1]}${from + index}`);
  });
}

function link(cell: string): [text: string, address: string] {
  const found = /\[([^\]]+)\]\(([^)\s]+)\)/.exec(cell);
  return found ? [found[1]!, found[2]!] : [cell, ''];
}
