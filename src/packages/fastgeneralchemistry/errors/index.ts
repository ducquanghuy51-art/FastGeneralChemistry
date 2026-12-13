// ============================================================================
// fastgeneralchemistry — Standard 12 Error Codes & Error Class (./errors)
// ============================================================================

import { deepFreeze } from '../internal/utils/freeze.js';
import type { ErrorCode, ErrorDetails } from '../types/index.js';

export const FASTGENERALCHEMISTRY_ERROR_CODES: readonly ErrorCode[] = deepFreeze([
  'INVALID_OPTION',
  'INVALID_ID',
  'MISSING_FIELD',
  'NOT_FOUND',
  'DUPLICATE_ID',
  'WRONG_KIND',
  'INVALID_INPUT',
  'PARSE_ERROR',
  'COMPUTATION_FAILED',
  'LIMIT_EXCEEDED',
  'ABORTED',
  'IO_ERROR',
] as const);

const ERROR_CODE_SET = new Set<string>(FASTGENERALCHEMISTRY_ERROR_CODES);

export class FastGeneralChemistryError extends Error {
  public readonly code: ErrorCode;
  public readonly operation: string;
  public readonly details: ErrorDetails | undefined;

  constructor(
    code: ErrorCode,
    operation: string,
    message: string,
    details?: ErrorDetails | undefined,
  ) {
    super(`[${code}] ${operation}: ${message}`);
    this.name = 'FastGeneralChemistryError';
    this.code = code;
    this.operation = operation;
    this.details = details !== undefined ? deepFreeze({ ...details }) : undefined;
    Object.setPrototypeOf(this, new.target.prototype);
    Object.freeze(this);
  }
}

export function isFastGeneralChemistryErrorCode(value: unknown): value is ErrorCode {
  return typeof value === 'string' && ERROR_CODE_SET.has(value);
}

export function isFastGeneralChemistryError(value: unknown): value is FastGeneralChemistryError {
  return value instanceof FastGeneralChemistryError;
}

export function createError(
  code: ErrorCode,
  operation: string,
  message: string,
  details?: ErrorDetails | undefined,
): FastGeneralChemistryError {
  return new FastGeneralChemistryError(code, operation, message, details);
}
