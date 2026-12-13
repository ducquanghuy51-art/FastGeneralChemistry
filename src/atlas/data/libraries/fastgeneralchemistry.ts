import { VERSION } from 'fastgeneralchemistry';
import type { JsLibrary } from '../../types/atlas';
import { PILLARS_1_TO_3 } from './fgc-pillars-1-3';
import { PILLARS_4_TO_7 } from './fgc-pillars-4-7';

const majorGroups = [...PILLARS_1_TO_3, ...PILLARS_4_TO_7];

const groupCount = majorGroups.reduce((acc, mg) => acc + mg.groups.length, 0);
const itemCount = majorGroups.reduce(
  (acc, mg) => acc + mg.groups.reduce((s, g) => s + g.items.length, 0),
  0,
);

export const fastgeneralchemistryLibrary: JsLibrary = {
  id: 'fastgeneralchemistry',
  name: 'fastgeneralchemistry',
  packageName: 'fastgeneralchemistry',
  version: VERSION,
  description:
    'Thư viện tính toán thuần (pure functional, deterministic, zero runtime deps) và dựng hình SceneIR đa lớp cho Hóa học Đại cương & Lý thuyết Nền tảng (Nguyên tử, Bảng tuần hoàn, Liên kết – VSEPR, Oxi hóa–Khử, Nhiệt hóa học, Động hóa học, Cân bằng – pH, Pin điện & Điện phân).',
  majorGroups,
  groupCount,
  itemCount,
};
