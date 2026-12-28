/** The only thing the player ever tells us. */

/** Counted as a person would, so an accented letter or a family emoji is one. */
export const LONGEST_NAME = 20;

const segmenter = new Intl.Segmenter('en', { granularity: 'grapheme' });

/**
 * The letters in a text, as a person counts them. A computer's rule for that has no limit: a chain
 * of three hundred emoji, or of joined-up consonants, is one to it. So anything longer than what
 * people really write counts as its pieces.
 */
export function letters(text: string): string[] {
  return Array.from(segmenter.segment(text), ({ segment }) => {
    if (ONE_EMOJI?.test(segment)) return segment;
    if (EMOJI.test(segment)) return segment.split(JOINER).flatMap(emojiIn);
    const pieces = segment.match(/[^\p{M}\p{Cf}]/gu) ?? [];
    return pieces.length > MOST_JOINED ? pieces : segment;
  }).flat();
}

const emojiIn = (part: string) => (ONE_EMOJI?.test(part) ? part : (part.match(EMOJI_ALL) ?? []));

const JOINER = '\u200d';
const EMOJI = /\p{Extended_Pictographic}|\p{Emoji_Modifier}/u;
const EMOJI_ALL = new RegExp(EMOJI, 'gu');
/** Every emoji people agree on, however many it's made of: a family is one. */
const ONE_EMOJI = oneEmoji();
/** The most consonants that are ever written as one. */
const MOST_JOINED = 5;

function oneEmoji(): RegExp | null {
  try {
    return new RegExp('^\\p{RGI_Emoji}$', 'v');
  } catch {
    // An older browser counts a family as the people in it, which only makes it stricter.
    return null;
  }
}

/**
 * A typed name, ready to be shown and kept: no line breaks, no doubled spaces, nothing that turns
 * the text around it backward, and no more marks on a letter than a language needs.
 */
export function tidyName(typed: string): string {
  return (
    typed
      .toWellFormed()
      .normalize('NFC')
      // Some of these are a whole phrase in one character. Written out, they're counted as one.
      .replaceAll('\uFDFD', 'بسم الله الرحمن الرحيم')
      .replace(/[\uFB50-\uFDFF\uFE70-\uFEFC]/g, (form) => form.normalize('NFKC'))
      .replace(/\s+/gu, ' ')
      .replace(UNSEEN, '')
      .replace(PILE, '$1')
      .replace(/^[ \p{M}\u200c\u200d]+|[ \u200c\u200d]+$/gu, '')
      .replace(/ {2,}/g, ' ')
  );
}

/**
 * Characters that can't be seen, apart from the two that joined-up scripts and emoji need: controls,
 * fillers, and the marks that turn text around.
 */
const UNSEEN = new RegExp(
  [
    // Tags are kept after a black flag, where they spell out whose flag it is.
    '(?<!\\u{1F3F4}[\\u{E0020}-\\u{E007F}]*)[\\u{E0000}-\\u{E007F}]',
    '[\\p{Cc}\\u00AD\\u061C\\u115F\\u1160\\u200B\\u200E\\u200F\\u202A-\\u202E]',
    '[\\u2060-\\u206F\\u2800\\u3164\\uFEFF\\uFFA0\\uFFF0-\\uFFFD]',
    '\\u180B|\\u180C|\\u180D|\\u180E',
    '\\u034F',
    '\\u17B4',
    '\\u17B5',
  ].join('|'),
  'gu',
);

/** Accents that go on any letter. Some languages stack more marks of their own, and may. */
const ACCENT =
  '(?:[\\u0300-\\u036F]|[\\u1AB0-\\u1AFF]|[\\u1DC0-\\u1DFF]|[\\u20D0-\\u20FF]|[\\uFE20-\\uFE2F])';
/** More than four on one letter. */
const PILE = new RegExp(`(${ACCENT}{4})${ACCENT}+`, 'gu');

/** Why a name can't be used, said kindly, or null when it can. */
export function nameProblem(typed: string): string | null {
  const name = tidyName(typed);
  const count = letters(name).length;
  if (count > LONGEST_NAME) {
    return `That’s ${count} letters, and the marker only has room for ${LONGEST_NAME}. What do your friends call you?`;
  }
  if (/[\p{L}\p{N}\p{P}\p{S}\p{Co}]/u.test(name)) return null;
  return typed === ''
    ? 'Everybody’s called something. It doesn’t have to be the truth.'
    : 'There’s nothing there to read. A letter or two will do.';
}
