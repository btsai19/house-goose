// Fair random numbers. Every result in the casino comes from here, before any animation starts.
export function randomInt(n, source = globalThis.crypto) {
  if (!Number.isInteger(n) || n < 1 || n > 2 ** 32) throw new RangeError('randomInt: bad range');
  const limit = Math.floor(2 ** 32 / n) * n, buf = new Uint32Array(1);
  do source.getRandomValues(buf); while (buf[0] >= limit); // reject the uneven tail
  return buf[0] % n;
}
