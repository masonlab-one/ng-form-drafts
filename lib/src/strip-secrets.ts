const SECRET = /password|secret|token/i;

/**
 * The value with every field whose name says password, secret or token left out, and every excluded field, at every
 * depth. Such values are never written to storage.
 */
export function stripSecrets(value: unknown, exclude: ReadonlySet<string>): unknown {
  if (Array.isArray(value)) {
    return value.map((item) => stripSecrets(item, exclude));
  }
  if (value === null || typeof value !== 'object' || value instanceof Date) {
    return value;
  }
  return Object.fromEntries(
    Object.entries(value)
      .filter(([name]) => !SECRET.test(name) && !exclude.has(name))
      .map(([name, field]) => [name, stripSecrets(field, exclude)]),
  );
}
