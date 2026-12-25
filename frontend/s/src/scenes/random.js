/** Seeded random numbers in [0, 1), so a scene looks the same on every visit. */
export function seeded(seed) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/** A random point in a ball of the given radius. */
export function inBall(random, radius) {
  const u = random() * 2 - 1;
  const angle = random() * Math.PI * 2;
  const r = radius * Math.cbrt(random());
  const flat = Math.sqrt(1 - u * u);
  return [r * flat * Math.cos(angle), r * u, r * flat * Math.sin(angle)];
}
