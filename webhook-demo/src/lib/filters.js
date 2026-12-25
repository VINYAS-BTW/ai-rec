const LONG_LIST = 12;
const NUMBER_STEPS = 4;

/** Short lists and numbers in turn, then long lists such as IDs. */
export function sortFilters(filters) {
  const numbers = filters.filter((f) => f.type === "number");
  const lists = filters.filter((f) => f.type === "choice");
  const short = lists.filter((f) => f.values.length <= LONG_LIST);
  const long = lists.filter((f) => f.values.length > LONG_LIST);
  const mixed = Array.from({ length: Math.max(short.length, numbers.length) }, (_, i) => [short[i], numbers[i]]);
  return [...mixed.flat().filter(Boolean), ...long];
}

/** Rounds to as many decimals as the filter's range calls for. */
export function roundFor({ min, max }, value) {
  const range = max - min;
  return Number(value.toFixed(range > 50 ? 0 : range > 5 ? 1 : 3));
}

/** Where a value lies in its filter's range, from 0 to 1. */
export function levelOf(filter, value) {
  if (filter.type === "number") return (value - filter.min) / (filter.max - filter.min);
  return (filter.values.indexOf(value) + 1) / filter.values.length;
}

/** The value after `value` when stepping through a filter; undefined means "any" and comes last. */
export function nextValue(filter, value) {
  if (filter.type === "choice") return filter.values[value === undefined ? 0 : filter.values.indexOf(value) + 1];
  const step = value === undefined ? 1 : Math.floor(levelOf(filter, value) * NUMBER_STEPS + 0.01) + 1;
  if (step > NUMBER_STEPS) return undefined;
  return roundFor(filter, filter.min + ((filter.max - filter.min) * step) / NUMBER_STEPS);
}
