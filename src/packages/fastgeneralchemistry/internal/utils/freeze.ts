// ============================================================================
// Internal utility: deepFreeze — guarantees runtime immutability
// ============================================================================

export function deepFreeze<T>(value: T): Readonly<T> {
  if (value === null || typeof value !== 'object') {
    return value;
  }

  if (Object.isFrozen(value)) {
    return value as Readonly<T>;
  }

  const propNames = Reflect.ownKeys(value);
  for (const name of propNames) {
    const prop = (value as Record<PropertyKey, unknown>)[name];
    if (prop !== null && (typeof prop === 'object' || typeof prop === 'function')) {
      deepFreeze(prop);
    }
  }

  return Object.freeze(value);
}
