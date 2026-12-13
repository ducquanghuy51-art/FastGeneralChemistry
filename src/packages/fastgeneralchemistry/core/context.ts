// ============================================================================
// fastgeneralchemistry — Execution Context (core/context)
// ============================================================================

import { FastGeneralChemistryError } from '../errors/index.js';
import { deepFreeze } from '../internal/utils/freeze.js';
import { assertPlainObject, rejectUnknownKeys, validateIntegerRange, validatePositive } from '../internal/validation/index.js';
import { isThemeId } from '../themes/index.js';
import type { ContextOptions, FastGeneralChemistryContext } from '../types/index.js';
import { getGlobalSetup } from './config.js';

export function createContext(options: ContextOptions = {}): FastGeneralChemistryContext {
  const op = 'createContext';
  assertPlainObject(options, op, 'options');
  rejectUnknownKeys(
    options as Record<string, unknown>,
    ['locale', 'theme', 'tolerance', 'seed', 'angleUnit', 'precision', 'temperatureK', 'pressureBar'],
    op,
  );

  const base = getGlobalSetup();
  const locale = options.locale ?? base.locale;
  if (locale !== 'vi' && locale !== 'en') {
    throw new FastGeneralChemistryError('INVALID_OPTION', op, `Invalid locale "${String(locale)}".`, {
      field: 'locale',
      expected: '"vi" | "en"',
      received: locale,
    });
  }

  const theme = options.theme ?? base.theme;
  if (!isThemeId(theme)) {
    throw new FastGeneralChemistryError('INVALID_OPTION', op, `Unknown theme "${String(theme)}".`, {
      field: 'theme',
      expected: 'valid ThemeId',
      received: theme,
    });
  }

  const tolerance =
    options.tolerance !== undefined ? validatePositive(options.tolerance, op, 'tolerance') : base.tolerance;

  const precision =
    options.precision !== undefined ? validateIntegerRange(options.precision, 0, 12, op, 'precision') : base.precision;

  const angleUnit = options.angleUnit ?? base.angleUnit;
  if (angleUnit !== 'deg' && angleUnit !== 'rad') {
    throw new FastGeneralChemistryError('INVALID_OPTION', op, `Invalid angleUnit "${String(angleUnit)}".`, {
      field: 'angleUnit',
      expected: '"deg" | "rad"',
      received: angleUnit,
    });
  }

  const seed = options.seed !== undefined ? options.seed : base.seed;
  if (seed !== null && (typeof seed !== 'number' || !Number.isFinite(seed))) {
    throw new FastGeneralChemistryError('INVALID_OPTION', op, 'seed must be finite number or null.', {
      field: 'seed',
      expected: 'number | null',
      received: seed,
    });
  }

  const temperatureK =
    options.temperatureK !== undefined ? validatePositive(options.temperatureK, op, 'temperatureK') : 298.15;

  const pressureBar =
    options.pressureBar !== undefined ? validatePositive(options.pressureBar, op, 'pressureBar') : 1;

  return deepFreeze({
    kind: 'context',
    locale,
    theme,
    tolerance,
    seed,
    angleUnit,
    precision,
    temperatureK,
    pressureBar,
  });
}

export const defaultContext: FastGeneralChemistryContext = createContext();
