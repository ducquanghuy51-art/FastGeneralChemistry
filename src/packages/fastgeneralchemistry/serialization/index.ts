// ============================================================================
// fastgeneralchemistry — Serialization, BigInt/Special Number JSON & CSV/Tables
// ============================================================================

import { FastGeneralChemistryError } from '../errors/index.js';
import { deepFreeze } from '../internal/utils/freeze.js';
import type { SerializedEnvelope, TableColumn, TableData } from '../types/index.js';

function replacer(_key: string, value: unknown): unknown {
  if (typeof value === 'bigint') {
    return { __type: 'bigint', value: value.toString() };
  }
  if (typeof value === 'number') {
    if (Number.isNaN(value)) return { __type: 'special-number', value: 'NaN' };
    if (value === Number.POSITIVE_INFINITY) return { __type: 'special-number', value: 'Infinity' };
    if (value === Number.NEGATIVE_INFINITY) return { __type: 'special-number', value: '-Infinity' };
  }
  return value;
}

function reviver(_key: string, value: unknown): unknown {
  if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
    const rec = value as Record<string, unknown>;
    if (rec['__type'] === 'bigint' && typeof rec['value'] === 'string') {
      return BigInt(rec['value']);
    }
    if (rec['__type'] === 'special-number' && typeof rec['value'] === 'string') {
      if (rec['value'] === 'NaN') return Number.NaN;
      if (rec['value'] === 'Infinity') return Number.POSITIVE_INFINITY;
      if (rec['value'] === '-Infinity') return Number.NEGATIVE_INFINITY;
    }
  }
  return value;
}

export function encodeJson<T>(target: T, pretty = false): string {
  const envelope: SerializedEnvelope<T> = {
    schemaVersion: '2.0',
    package: 'fastgeneralchemistry',
    data: target,
  };
  return JSON.stringify(envelope, replacer, pretty ? 2 : undefined);
}

export function decodeJson<T = unknown>(json: string): SerializedEnvelope<T> {
  const op = 'decodeJson';
  if (typeof json !== 'string' || json.trim().length === 0) {
    throw new FastGeneralChemistryError('PARSE_ERROR', op, 'Input JSON must be a non-empty string.');
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(json, reviver) as unknown;
  } catch (err) {
    throw new FastGeneralChemistryError(
      'PARSE_ERROR',
      op,
      `Failed to parse JSON: ${err instanceof Error ? err.message : String(err)}`,
    );
  }

  if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new FastGeneralChemistryError('INVALID_INPUT', op, 'Decoded payload must be a JSON object envelope.');
  }

  const env = parsed as Record<string, unknown>;
  if (env['schemaVersion'] !== '2.0' || env['package'] !== 'fastgeneralchemistry' || !('data' in env)) {
    throw new FastGeneralChemistryError(
      'WRONG_KIND',
      op,
      'JSON envelope does not match fastgeneralchemistry schemaVersion 2.0.',
      { expected: '{ schemaVersion: "2.0", package: "fastgeneralchemistry", data }', received: env['package'] },
    );
  }

  return deepFreeze(env as unknown as SerializedEnvelope<T>);
}

export function toTable(
  rows: readonly Readonly<Record<string, string | number | boolean | null>>[],
  options: { readonly title?: string | undefined; readonly columns?: readonly TableColumn[] | undefined } = {},
): TableData {
  const columns: TableColumn[] =
    options.columns !== undefined
      ? [...options.columns]
      : rows.length > 0
        ? Object.keys(rows[0]!).map((key) => ({
            key,
            label: key,
            align: typeof rows[0]![key] === 'number' ? ('right' as const) : ('left' as const),
          }))
        : [];

  return deepFreeze({
    kind: 'table',
    ...(options.title !== undefined ? { title: options.title } : {}),
    columns,
    rows,
  });
}

function escapeCsvCell(val: unknown): string {
  if (val === null || val === undefined) return '';
  const s = String(val);
  if (/[",\n\r]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function toCsv(table: TableData): string {
  const header = table.columns.map((c) => escapeCsvCell(c.label)).join(',');
  const lines = table.rows.map((row) => table.columns.map((c) => escapeCsvCell(row[c.key])).join(','));
  return [header, ...lines].join('\n');
}
