// ============================================================================
// JSAtlas — Data Contracts (guide-003 §6.2)
// ============================================================================

import type { SceneIR, TableData, ThemeSpec } from 'fastgeneralchemistry/types';

export type ApiScope = 'public' | 'internal';

export interface ModuleDependency {
  readonly name: string;
  readonly purpose: string;
}

export interface ApiDependency {
  readonly name: string;
  readonly targetId?: string | undefined;
  readonly note: string;
}

export interface ApiParameter {
  readonly name: string;
  readonly type: string;
  readonly required: boolean;
  readonly description: string;
}

export interface JsApiItem {
  readonly id: string;
  readonly groupId: string;
  readonly name: string;
  readonly title: string;
  readonly kind: 'function' | 'class' | 'const' | 'type' | 'driver';
  readonly subpath: string;
  readonly summary: string;
  readonly definition: string;
  readonly modules: readonly ModuleDependency[];
  readonly relatedApis: readonly ApiDependency[];
  readonly syntax: {
    readonly signature: string;
    readonly parameters: readonly ApiParameter[];
    readonly returnType?: string | undefined;
  };
  readonly exampleCode: string;
  readonly exampleCaption?: string | undefined;
}

export interface JsGroup {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly items: readonly JsApiItem[];
}

export interface JsMajorGroup {
  readonly id: string;
  readonly scope: ApiScope;
  readonly name: string;
  readonly description: string;
  readonly groups: readonly JsGroup[];
}

export interface JsLibrary {
  readonly id: string;
  readonly name: string;
  readonly packageName: string;
  readonly version: string;
  readonly description: string;
  readonly majorGroups: readonly JsMajorGroup[];
  readonly itemCount?: number | undefined;
  readonly groupCount?: number | undefined;
}

export interface MetricEntry {
  readonly label: string;
  readonly value: string;
  readonly unit?: string | undefined;
  readonly note?: string | undefined;
}

export interface LiveRunOutput {
  readonly ok: boolean;
  readonly durationMs: number;
  readonly error?: string | undefined;
  readonly svg?: string | undefined;
  readonly scene?: SceneIR | undefined;
  readonly metrics?: readonly MetricEntry[] | undefined;
  readonly table?: TableData | undefined;
  readonly swatches?: readonly ThemeSpec[] | undefined;
  readonly json?: string | undefined;
  readonly logs: readonly string[];
}

export interface MweCheckEntry {
  readonly apiId: string;
  readonly apiName: string;
  readonly subpath: string;
  readonly ok: boolean;
  readonly durationMs: number;
  readonly error?: string | undefined;
  readonly hasSvg: boolean;
  readonly hasScene: boolean;
}

export interface MweBatchReport {
  readonly total: number;
  readonly passed: number;
  readonly failed: number;
  readonly totalDurationMs: number;
  readonly entries: readonly MweCheckEntry[];
}
