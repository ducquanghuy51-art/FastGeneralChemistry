// ============================================================================
// fastgeneralchemistry — Version & Global Configuration (core/config)
// ============================================================================

import { FastGeneralChemistryError } from '../errors/index.js';
import { deepFreeze } from '../internal/utils/freeze.js';
import { assertPlainObject, rejectUnknownKeys, validateIntegerRange, validatePositive } from '../internal/validation/index.js';
import { isThemeId } from '../themes/index.js';
import type { GlobalSetup, GlobalSetupOptions } from '../types/index.js';

export const VERSION = '2.0.0' as const;
export const VERSION_DATE = '2026-12-12' as const;

const DEFAULT_GLOBAL_SETUP: GlobalSetup = deepFreeze({
  locale: 'vi',
  theme: 'sgk-vietnam',
  tolerance: 1e-9,
  seed: null,
  angleUnit: 'deg',
  precision: 4,
});

let currentGlobalSetup: GlobalSetup = DEFAULT_GLOBAL_SETUP;

function parseSemver(ver: string, operation: string): readonly [number, number, number] {
  const match = /^(\d+)\.(\d+)\.(\d+)$/.exec(ver.trim());
  if (!match) {
    throw new FastGeneralChemistryError(
      'INVALID_INPUT',
      operation,
      `Invalid semver version "${ver}". Expected "major.minor.patch".`,
      { field: 'minVersion', expected: 'X.Y.Z', received: ver },
    );
  }
  return [Number(match[1]), Number(match[2]), Number(match[3])] as const;
}

export function requireVersion(minVersion: string): boolean {
  const op = 'requireVersion';
  const [reqMaj, reqMin, reqPatch] = parseSemver(minVersion, op);
  const [curMaj, curMin, curPatch] = parseSemver(VERSION, op);

  const ok =
    curMaj > reqMaj ||
    (curMaj === reqMaj && curMin > reqMin) ||
    (curMaj === reqMaj && curMin === reqMin && curPatch >= reqPatch);

  if (!ok) {
    throw new FastGeneralChemistryError(
      'INVALID_OPTION',
      op,
      `fastgeneralchemistry v${VERSION} does not satisfy required minimum version ${minVersion}.`,
      { field: 'minVersion', expected: `<= ${VERSION}`, received: minVersion },
    );
  }
  return true;
}

export function configureGlobal(options: GlobalSetupOptions): GlobalSetup {
  const op = 'configureGlobal';
  assertPlainObject(options, op, 'options');
  rejectUnknownKeys(
    options as Record<string, unknown>,
    ['locale', 'theme', 'tolerance', 'seed', 'angleUnit', 'precision'],
    op,
  );

  const locale = options.locale ?? currentGlobalSetup.locale;
  if (locale !== 'vi' && locale !== 'en') {
    throw new FastGeneralChemistryError(
      'INVALID_OPTION',
      op,
      `Unsupported locale "${String(locale)}".`,
      { field: 'locale', expected: '"vi" | "en"', received: locale },
    );
  }

  const theme = options.theme ?? currentGlobalSetup.theme;
  if (!isThemeId(theme)) {
    throw new FastGeneralChemistryError(
      'INVALID_OPTION',
      op,
      `Unknown theme "${String(theme)}".`,
      { field: 'theme', expected: 'valid ThemeId', received: theme },
    );
  }

  const tolerance =
    options.tolerance !== undefined
      ? validatePositive(options.tolerance, op, 'tolerance')
      : currentGlobalSetup.tolerance;

  const angleUnit = options.angleUnit ?? currentGlobalSetup.angleUnit;
  if (angleUnit !== 'deg' && angleUnit !== 'rad') {
    throw new FastGeneralChemistryError(
      'INVALID_OPTION',
      op,
      `Unsupported angleUnit "${String(angleUnit)}".`,
      { field: 'angleUnit', expected: '"deg" | "rad"', received: angleUnit },
    );
  }

  const precision =
    options.precision !== undefined
      ? validateIntegerRange(options.precision, 0, 12, op, 'precision')
      : currentGlobalSetup.precision;

  const seed = options.seed !== undefined ? options.seed : currentGlobalSetup.seed;
  if (seed !== null && (typeof seed !== 'number' || !Number.isFinite(seed))) {
    throw new FastGeneralChemistryError(
      'INVALID_OPTION',
      op,
      'seed must be a finite number or null.',
      { field: 'seed', expected: 'number | null', received: seed },
    );
  }

  currentGlobalSetup = deepFreeze({
    locale,
    theme,
    tolerance,
    seed,
    angleUnit,
    precision,
  });

  return currentGlobalSetup;
}

export function getGlobalSetup(): GlobalSetup {
  return currentGlobalSetup;
}

export function resetGlobalSetup(): GlobalSetup {
  currentGlobalSetup = DEFAULT_GLOBAL_SETUP;
  return currentGlobalSetup;
}
