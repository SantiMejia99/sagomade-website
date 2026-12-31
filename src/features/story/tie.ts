/** The last words of a text stay together, so that no line ends it with a word alone: at least two, and so many letters. */
export const TAIL = 20;

/** Where that tail begins. */
export function tailOf(text: string, least = TAIL) {
  let at = text.length;
  for (let words = 0; at > 0 && (words < 2 || text.length - at < least); words++)
    at = text.lastIndexOf(' ', at - 2) + 1;
  return at;
}

/** For a short text without phrases in it. */
export function tie(text: string, least = 10) {
  const at = tailOf(text, least);
  return text.slice(0, at) + text.slice(at).replace(/ /g, '\u00a0');
}
