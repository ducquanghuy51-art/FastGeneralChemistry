// ============================================================================
// Internal validation helpers — Fail-fast input verification
// ============================================================================

import { FastGeneralChemistryError } from '../../errors/index.js';
import type { Identifier } from '../../types/index.js';

const IDENTIFIER_PATTERN = /^[A-Za-z][A-Za-z0-9_-]*$/;

export function assertPlainObject(
  value: unknown,
  operation: string,
  field = 'options',
): asserts value is Record<string, unknown> {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    throw new FastGeneralChemistryError(
      'INVALID_INPUT',
      operation,
      `Expected plain object for "${field}".`,
      { field, expected: 'plain object', received: value },
    );
  }
  const proto = Object.getPrototypeOf(value) as unknown;
  if (proto !== Object.prototype && proto !== null) {
    throw new FastGeneralChemistryError(
      'INVALID_INPUT',
      operation,
      `Expected plain object for "${field}".`,
      { field, expected: 'plain object', received: value },
    );
  }
}

export function rejectUnknownKeys(
  obj: Record<string, unknown>,
  allowedKeys: readonly string[],
  operation: string,
): void {
  const allowed = new Set(allowedKeys);
  for (const key of Object.keys(obj)) {
    if (!allowed.has(key)) {
      throw new FastGeneralChemistryError(
        'INVALID_OPTION',
        operation,
        `Unknown option key "${key}". Allowed keys: ${allowedKeys.join(', ')}.`,
        { field: key, expected: allowedKeys.join(' | '), received: key },
      );
    }
  }
}

export function validateIdentifier(value: unknown, operation: string, field = 'id'): Identifier {
  if (typeof value !== 'string' || !IDENTIFIER_PATTERN.test(value)) {
    throw new FastGeneralChemistryError(
      'INVALID_ID',
      operation,
      `Identifier "${field}" must match /^[A-Za-z][A-Za-z0-9_-]*$/.`,
      { field, expected: '/^[A-Za-z][A-Za-z0-9_-]*$/', received: value },
    );
  }
  return value;
}

export function validateFinite(value: unknown, operation: string, field: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new FastGeneralChemistryError(
      'INVALID_INPUT',
      operation,
      `Expected a finite number for "${field}".`,
      { field, expected: 'finite number', received: value },
    );
  }
  return value;
}

export function validatePositive(value: unknown, operation: string, field: string): number {
  const num = validateFinite(value, operation, field);
  if (num <= 0) {
    throw new FastGeneralChemistryError(
      'INVALID_INPUT',
      operation,
      `Expected a strictly positive number (> 0) for "${field}".`,
      { field, expected: '> 0', received: num },
    );
  }
  return num;
}

export function validateNonNegative(value: unknown, operation: string, field: string): number {
  const num = validateFinite(value, operation, field);
  if (num < 0) {
    throw new FastGeneralChemistryError(
      'INVALID_INPUT',
      operation,
      `Expected a non-negative number (>= 0) for "${field}".`,
      { field, expected: '>= 0', received: num },
    );
  }
  return num;
}

export function validateRange(
  value: unknown,
  min: number,
  max: number,
  operation: string,
  field: string,
): number {
  const num = validateFinite(value, operation, field);
  if (num < min || num > max) {
    throw new FastGeneralChemistryError(
      'INVALID_INPUT',
      operation,
      `Expected "${field}" in range [${min}, ${max}], got ${num}.`,
      { field, expected: `[${min}, ${max}]`, received: num },
    );
  }
  return num;
}

export function validateIntegerRange(
  value: unknown,
  min: number,
  max: number,
  operation: string,
  field: string,
): number {
  const num = validateRange(value, min, max, operation, field);
  if (!Number.isInteger(num)) {
    throw new FastGeneralChemistryError(
      'INVALID_INPUT',
      operation,
      `Expected integer for "${field}" in [${min}, ${max}], got ${num}.`,
      { field, expected: `integer in [${min}, ${max}]`, received: num },
    );
  }
  return num;
}

export function validateNonEmptyString(value: unknown, operation: string, field: string): string {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new FastGeneralChemistryError(
      'MISSING_FIELD',
      operation,
      `Expected non-empty string for "${field}".`,
      { field, expected: 'non-empty string', received: value },
    );
  }
  return value.trim();
}
