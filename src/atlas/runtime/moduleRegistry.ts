// ============================================================================
// JSAtlas — Module Loaders & Import Transformer for 8 Subpaths
// ============================================================================

export const MODULE_LOADERS: Record<string, () => Promise<Record<string, unknown>>> = {
  fastgeneralchemistry: () => import('fastgeneralchemistry') as Promise<Record<string, unknown>>,
  'fastgeneralchemistry/ir': () => import('fastgeneralchemistry/ir') as Promise<Record<string, unknown>>,
  'fastgeneralchemistry/svg': () => import('fastgeneralchemistry/svg') as Promise<Record<string, unknown>>,
  'fastgeneralchemistry/canvas': () => import('fastgeneralchemistry/canvas') as Promise<Record<string, unknown>>,
  'fastgeneralchemistry/themes': () => import('fastgeneralchemistry/themes') as Promise<Record<string, unknown>>,
  'fastgeneralchemistry/errors': () => import('fastgeneralchemistry/errors') as Promise<Record<string, unknown>>,
  'fastgeneralchemistry/serialization': () => import('fastgeneralchemistry/serialization') as Promise<Record<string, unknown>>,
  'fastgeneralchemistry/types': () => import('fastgeneralchemistry/types') as Promise<Record<string, unknown>>,
};

export function safeJsonStringify(value: unknown, space = 2): string {
  const seen = new WeakSet<object>();
  return JSON.stringify(
    value,
    (_key, val: unknown) => {
      if (typeof val === 'bigint') {
        return `${val.toString()}n`;
      }
      if (typeof val === 'number') {
        if (Number.isNaN(val)) return 'NaN';
        if (val === Number.POSITIVE_INFINITY) return 'Infinity';
        if (val === Number.NEGATIVE_INFINITY) return '-Infinity';
      }
      if (typeof val === 'object' && val !== null) {
        if (seen.has(val)) return '[Circular]';
        seen.add(val);
      }
      return val;
    },
    space,
  );
}

/**
 * Rewrites ESM import declarations in MWE code into runtime module lookups:
 *   import { a, b as c } from 'fastgeneralchemistry';
 *   import * as ir from 'fastgeneralchemistry/ir';
 * Also strips `import type ...` lines so TypeScript-flavored snippets run smoothly.
 */
export function transformImports(rawCode: string): { code: string; specifiers: string[] } {
  const specifiers = new Set<string>();
  const lines = rawCode.split('\n');
  const out: string[] = [];

  for (const line of lines) {
    const trimmed = line.trim();
    if (/^import\s+type\s+/.test(trimmed)) {
      continue;
    }

    const nsMatch = /^import\s+\*\s+as\s+([A-Za-z_$][\w$]*)\s+from\s+['"]([^'"]+)['"]\s*;?$/.exec(trimmed);
    if (nsMatch) {
      const alias = nsMatch[1]!;
      const spec = nsMatch[2]!;
      specifiers.add(spec);
      out.push(`const ${alias} = __modules[${JSON.stringify(spec)}];`);
      continue;
    }

    const namedMatch = /^import\s+\{([^}]+)\}\s+from\s+['"]([^'"]+)['"]\s*;?$/.exec(trimmed);
    if (namedMatch) {
      const namesRaw = namedMatch[1]!;
      const spec = namedMatch[2]!;
      specifiers.add(spec);
      const destructured = namesRaw
        .split(',')
        .map((part) => part.trim())
        .filter((p) => p.length > 0 && !p.startsWith('type '))
        .map((part) => {
          const asMatch = /^([A-Za-z_$][\w$]*)\s+as\s+([A-Za-z_$][\w$]*)$/.exec(part);
          return asMatch ? `${asMatch[1]}: ${asMatch[2]}` : part;
        })
        .join(', ');
      if (destructured.length > 0) {
        out.push(`const { ${destructured} } = __modules[${JSON.stringify(spec)}];`);
      }
      continue;
    }

    out.push(line);
  }

  return { code: out.join('\n'), specifiers: [...specifiers] };
}
