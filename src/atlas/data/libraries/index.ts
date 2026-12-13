import type { JsApiItem, JsLibrary } from '../../types/atlas';
import { fastgeneralchemistryLibrary } from './fastgeneralchemistry';

export const LIBRARIES: readonly JsLibrary[] = [fastgeneralchemistryLibrary];

export function flattenLibraryApis(lib: JsLibrary): readonly JsApiItem[] {
  const list: JsApiItem[] = [];
  for (const major of lib.majorGroups) {
    for (const grp of major.groups) {
      for (const item of grp.items) {
        list.push(item);
      }
    }
  }
  return list;
}
