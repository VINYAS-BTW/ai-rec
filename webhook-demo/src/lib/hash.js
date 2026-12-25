/** A stable whole number for a text. */
export function hash(text) {
  let value = 7;
  for (const char of String(text)) value = (value * 31 + char.codePointAt(0)) >>> 0;
  return value;
}
