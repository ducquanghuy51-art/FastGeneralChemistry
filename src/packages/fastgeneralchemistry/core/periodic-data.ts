// ============================================================================
// fastgeneralchemistry — Periodic Data, Constants & Unit Conversions
// ============================================================================

import { FastGeneralChemistryError } from '../errors/index.js';
import { deepFreeze } from '../internal/utils/freeze.js';
import { validateFinite } from '../internal/validation/index.js';
import type {
  ElementBlock,
  ElementCategory,
  ElementGroupFamily,
  ElementRecord,
  UnitConversionResult,
  UnitKind,
} from '../types/index.js';

export const CHEMISTRY_CONSTANTS = deepFreeze({
  /** Avogadro constant (mol^-1) */
  N_A: 6.02214076e23,
  /** Molar gas constant (J·mol^-1·K^-1) */
  R: 8.314462618,
  /** Molar gas constant (L·atm·mol^-1·K^-1) */
  R_L_ATM: 0.082057366,
  /** Molar gas constant (L·bar·mol^-1·K^-1) */
  R_L_BAR: 0.083144626,
  /** Faraday constant (C·mol^-1) */
  F: 96485.33212,
  /** Standard temperature 25 °C in Kelvin (K) */
  T_0: 298.15,
  /** Zero Celsius in Kelvin (K) */
  T_ICE: 273.15,
  /** Standard pressure 1 bar in Pa */
  P_STD_BAR_PA: 100000,
  /** Standard atmosphere in Pa */
  P_ATM_PA: 101325,
  /** Molar volume of ideal gas at 25 °C, 1 bar (VN GDPT 2018 standard, L/mol) */
  V_M_25C_1BAR: 24.79,
  /** Molar volume of ideal gas at 0 °C, 1 atm (L/mol) */
  V_M_0C_1ATM: 22.414,
  /** Water autoionization constant at 298.15 K */
  K_W_298: 1.0e-14,
  /** Nernst factor RT·ln(10)/F at 298.15 K (V) */
  NERNST_298: 0.05916,
  /** Calorie to Joule conversion */
  CAL_TO_J: 4.184,
} as const);

// Tuple layout:
// [Z, symbol, nameVi, nameEn, mass, chi|null, radiusPm, I1(kJ/mol), period, group, groupLabel, block, category, oxStates]
type RawElementTuple = readonly [
  number,
  string,
  string,
  string,
  number,
  number | null,
  number,
  number,
  number,
  number,
  ElementGroupFamily,
  ElementBlock,
  ElementCategory,
  readonly number[],
];

const RAW_ELEMENTS: readonly RawElementTuple[] = [
  [1, 'H', 'Hydrogen', 'Hydrogen', 1.008, 2.20, 53, 1312, 1, 1, 'IA', 's', 'reactive-nonmetal', [-1, 1]],
  [2, 'He', 'Helium', 'Helium', 4.0026, null, 31, 2372, 1, 18, 'VIIIA', 's', 'noble-gas', [0]],
  [3, 'Li', 'Lithium', 'Lithium', 6.94, 0.98, 167, 520, 2, 1, 'IA', 's', 'alkali-metal', [1]],
  [4, 'Be', 'Beryllium', 'Beryllium', 9.0122, 1.57, 112, 899, 2, 2, 'IIA', 's', 'alkaline-earth', [2]],
  [5, 'B', 'Boron', 'Boron', 10.81, 2.04, 87, 801, 2, 13, 'IIIA', 'p', 'metalloid', [3]],
  [6, 'C', 'Carbon', 'Carbon', 12.011, 2.55, 67, 1086, 2, 14, 'IVA', 'p', 'reactive-nonmetal', [-4, 2, 4]],
  [7, 'N', 'Nitrogen', 'Nitrogen', 14.007, 3.04, 56, 1402, 2, 15, 'VA', 'p', 'reactive-nonmetal', [-3, 1, 2, 3, 4, 5]],
  [8, 'O', 'Oxygen', 'Oxygen', 15.999, 3.44, 48, 1314, 2, 16, 'VIA', 'p', 'reactive-nonmetal', [-2, -1, 2]],
  [9, 'F', 'Fluorine', 'Fluorine', 18.998, 3.98, 42, 1681, 2, 17, 'VIIA', 'p', 'halogen', [-1]],
  [10, 'Ne', 'Neon', 'Neon', 20.180, null, 38, 2081, 2, 18, 'VIIIA', 'p', 'noble-gas', [0]],
  [11, 'Na', 'Sodium', 'Sodium', 22.990, 0.93, 190, 496, 3, 1, 'IA', 's', 'alkali-metal', [1]],
  [12, 'Mg', 'Magnesium', 'Magnesium', 24.305, 1.31, 145, 738, 3, 2, 'IIA', 's', 'alkaline-earth', [2]],
  [13, 'Al', 'Aluminium', 'Aluminium', 26.982, 1.61, 118, 578, 3, 13, 'IIIA', 'p', 'post-transition-metal', [3]],
  [14, 'Si', 'Silicon', 'Silicon', 28.085, 1.90, 111, 787, 3, 14, 'IVA', 'p', 'metalloid', [-4, 4]],
  [15, 'P', 'Phosphorus', 'Phosphorus', 30.974, 2.19, 98, 1012, 3, 15, 'VA', 'p', 'reactive-nonmetal', [-3, 3, 5]],
  [16, 'S', 'Sulfur', 'Sulfur', 32.06, 2.58, 88, 1000, 3, 16, 'VIA', 'p', 'reactive-nonmetal', [-2, 4, 6]],
  [17, 'Cl', 'Chlorine', 'Chlorine', 35.45, 3.16, 79, 1251, 3, 17, 'VIIA', 'p', 'halogen', [-1, 1, 3, 5, 7]],
  [18, 'Ar', 'Argon', 'Argon', 39.948, null, 71, 1521, 3, 18, 'VIIIA', 'p', 'noble-gas', [0]],
  [19, 'K', 'Potassium', 'Potassium', 39.098, 0.82, 243, 419, 4, 1, 'IA', 's', 'alkali-metal', [1]],
  [20, 'Ca', 'Calcium', 'Calcium', 40.078, 1.00, 194, 590, 4, 2, 'IIA', 's', 'alkaline-earth', [2]],
  [21, 'Sc', 'Scandium', 'Scandium', 44.956, 1.36, 184, 633, 4, 3, 'IIIB', 'd', 'transition-metal', [3]],
  [22, 'Ti', 'Titanium', 'Titanium', 47.867, 1.54, 176, 659, 4, 4, 'IVB', 'd', 'transition-metal', [2, 3, 4]],
  [23, 'V', 'Vanadium', 'Vanadium', 50.942, 1.63, 171, 651, 4, 5, 'VB', 'd', 'transition-metal', [2, 3, 4, 5]],
  [24, 'Cr', 'Chromium', 'Chromium', 51.996, 1.66, 166, 653, 4, 6, 'VIB', 'd', 'transition-metal', [2, 3, 6]],
  [25, 'Mn', 'Manganese', 'Manganese', 54.938, 1.55, 161, 717, 4, 7, 'VIIB', 'd', 'transition-metal', [2, 4, 6, 7]],
  [26, 'Fe', 'Iron', 'Iron', 55.845, 1.83, 156, 762, 4, 8, 'VIIIB', 'd', 'transition-metal', [2, 3]],
  [27, 'Co', 'Cobalt', 'Cobalt', 58.933, 1.88, 152, 760, 4, 9, 'VIIIB', 'd', 'transition-metal', [2, 3]],
  [28, 'Ni', 'Nickel', 'Nickel', 58.693, 1.91, 149, 737, 4, 10, 'VIIIB', 'd', 'transition-metal', [2]],
  [29, 'Cu', 'Copper', 'Copper', 63.546, 1.90, 145, 745, 4, 11, 'IB', 'd', 'transition-metal', [1, 2]],
  [30, 'Zn', 'Zinc', 'Zinc', 65.38, 1.65, 142, 906, 4, 12, 'IIB', 'd', 'transition-metal', [2]],
  [31, 'Ga', 'Gallium', 'Gallium', 69.723, 1.81, 136, 579, 4, 13, 'IIIA', 'p', 'post-transition-metal', [3]],
  [32, 'Ge', 'Germanium', 'Germanium', 72.630, 2.01, 125, 762, 4, 14, 'IVA', 'p', 'metalloid', [2, 4]],
  [33, 'As', 'Arsenic', 'Arsenic', 74.922, 2.18, 114, 947, 4, 15, 'VA', 'p', 'metalloid', [-3, 3, 5]],
  [34, 'Se', 'Selenium', 'Selenium', 78.971, 2.55, 103, 941, 4, 16, 'VIA', 'p', 'reactive-nonmetal', [-2, 4, 6]],
  [35, 'Br', 'Bromine', 'Bromine', 79.904, 2.96, 94, 1140, 4, 17, 'VIIA', 'p', 'halogen', [-1, 1, 5]],
  [36, 'Kr', 'Krypton', 'Krypton', 83.798, 3.00, 88, 1351, 4, 18, 'VIIIA', 'p', 'noble-gas', [0, 2]],
  [37, 'Rb', 'Rubidium', 'Rubidium', 85.468, 0.82, 265, 403, 5, 1, 'IA', 's', 'alkali-metal', [1]],
  [38, 'Sr', 'Strontium', 'Strontium', 87.62, 0.95, 219, 549, 5, 2, 'IIA', 's', 'alkaline-earth', [2]],
  [39, 'Y', 'Yttrium', 'Yttrium', 88.906, 1.22, 212, 600, 5, 3, 'IIIB', 'd', 'transition-metal', [3]],
  [40, 'Zr', 'Zirconium', 'Zirconium', 91.224, 1.33, 206, 640, 5, 4, 'IVB', 'd', 'transition-metal', [4]],
  [41, 'Nb', 'Niobium', 'Niobium', 92.906, 1.60, 198, 652, 5, 5, 'VB', 'd', 'transition-metal', [5]],
  [42, 'Mo', 'Molybdenum', 'Molybdenum', 95.95, 2.16, 190, 684, 5, 6, 'VIB', 'd', 'transition-metal', [4, 6]],
  [43, 'Tc', 'Technetium', 'Technetium', 98, 1.90, 183, 702, 5, 7, 'VIIB', 'd', 'transition-metal', [4, 7]],
  [44, 'Ru', 'Ruthenium', 'Ruthenium', 101.07, 2.20, 178, 710, 5, 8, 'VIIIB', 'd', 'transition-metal', [3, 4, 8]],
  [45, 'Rh', 'Rhodium', 'Rhodium', 102.91, 2.28, 173, 720, 5, 9, 'VIIIB', 'd', 'transition-metal', [3]],
  [46, 'Pd', 'Palladium', 'Palladium', 106.42, 2.20, 169, 804, 5, 10, 'VIIIB', 'd', 'transition-metal', [2, 4]],
  [47, 'Ag', 'Silver', 'Silver', 107.87, 1.93, 165, 731, 5, 11, 'IB', 'd', 'transition-metal', [1]],
  [48, 'Cd', 'Cadmium', 'Cadmium', 112.41, 1.69, 161, 868, 5, 12, 'IIB', 'd', 'transition-metal', [2]],
  [49, 'In', 'Indium', 'Indium', 114.82, 1.78, 156, 558, 5, 13, 'IIIA', 'p', 'post-transition-metal', [3]],
  [50, 'Sn', 'Tin', 'Tin', 118.71, 1.96, 145, 709, 5, 14, 'IVA', 'p', 'post-transition-metal', [2, 4]],
  [51, 'Sb', 'Antimony', 'Antimony', 121.76, 2.05, 133, 834, 5, 15, 'VA', 'p', 'metalloid', [-3, 3, 5]],
  [52, 'Te', 'Tellurium', 'Tellurium', 127.60, 2.10, 123, 869, 5, 16, 'VIA', 'p', 'metalloid', [-2, 4, 6]],
  [53, 'I', 'Iodine', 'Iodine', 126.90, 2.66, 115, 1008, 5, 17, 'VIIA', 'p', 'halogen', [-1, 1, 5, 7]],
  [54, 'Xe', 'Xenon', 'Xenon', 131.29, 2.60, 108, 1170, 5, 18, 'VIIIA', 'p', 'noble-gas', [0, 2, 4, 6]],
  [55, 'Cs', 'Caesium', 'Caesium', 132.91, 0.79, 298, 376, 6, 1, 'IA', 's', 'alkali-metal', [1]],
  [56, 'Ba', 'Barium', 'Barium', 137.33, 0.89, 253, 503, 6, 2, 'IIA', 's', 'alkaline-earth', [2]],
  [57, 'La', 'Lanthanum', 'Lanthanum', 138.91, 1.10, 195, 538, 6, 3, 'IIIB', 'f', 'lanthanide', [3]],
  [58, 'Ce', 'Cerium', 'Cerium', 140.12, 1.12, 185, 534, 6, 3, 'IIIB', 'f', 'lanthanide', [3, 4]],
  [59, 'Pr', 'Praseodymium', 'Praseodymium', 140.91, 1.13, 247, 527, 6, 3, 'IIIB', 'f', 'lanthanide', [3]],
  [60, 'Nd', 'Neodymium', 'Neodymium', 144.24, 1.14, 206, 533, 6, 3, 'IIIB', 'f', 'lanthanide', [3]],
  [61, 'Pm', 'Promethium', 'Promethium', 145, 1.13, 205, 540, 6, 3, 'IIIB', 'f', 'lanthanide', [3]],
  [62, 'Sm', 'Samarium', 'Samarium', 150.36, 1.17, 238, 545, 6, 3, 'IIIB', 'f', 'lanthanide', [2, 3]],
  [63, 'Eu', 'Europium', 'Europium', 151.96, 1.20, 231, 547, 6, 3, 'IIIB', 'f', 'lanthanide', [2, 3]],
  [64, 'Gd', 'Gadolinium', 'Gadolinium', 157.25, 1.20, 233, 593, 6, 3, 'IIIB', 'f', 'lanthanide', [3]],
  [65, 'Tb', 'Terbium', 'Terbium', 158.93, 1.20, 225, 566, 6, 3, 'IIIB', 'f', 'lanthanide', [3]],
  [66, 'Dy', 'Dysprosium', 'Dysprosium', 162.50, 1.22, 228, 573, 6, 3, 'IIIB', 'f', 'lanthanide', [3]],
  [67, 'Ho', 'Holmium', 'Holmium', 164.93, 1.23, 226, 581, 6, 3, 'IIIB', 'f', 'lanthanide', [3]],
  [68, 'Er', 'Erbium', 'Erbium', 167.26, 1.24, 226, 589, 6, 3, 'IIIB', 'f', 'lanthanide', [3]],
  [69, 'Tm', 'Thulium', 'Thulium', 168.93, 1.25, 222, 597, 6, 3, 'IIIB', 'f', 'lanthanide', [3]],
  [70, 'Yb', 'Ytterbium', 'Ytterbium', 173.05, 1.10, 222, 603, 6, 3, 'IIIB', 'f', 'lanthanide', [2, 3]],
  [71, 'Lu', 'Lutetium', 'Lutetium', 174.97, 1.27, 217, 524, 6, 3, 'IIIB', 'd', 'lanthanide', [3]],
  [72, 'Hf', 'Hafnium', 'Hafnium', 178.49, 1.30, 208, 659, 6, 4, 'IVB', 'd', 'transition-metal', [4]],
  [73, 'Ta', 'Tantalum', 'Tantalum', 180.95, 1.50, 200, 761, 6, 5, 'VB', 'd', 'transition-metal', [5]],
  [74, 'W', 'Tungsten', 'Tungsten', 183.84, 2.36, 193, 770, 6, 6, 'VIB', 'd', 'transition-metal', [4, 6]],
  [75, 'Re', 'Rhenium', 'Rhenium', 186.21, 1.90, 188, 760, 6, 7, 'VIIB', 'd', 'transition-metal', [4, 7]],
  [76, 'Os', 'Osmium', 'Osmium', 190.23, 2.20, 185, 840, 6, 8, 'VIIIB', 'd', 'transition-metal', [4, 8]],
  [77, 'Ir', 'Iridium', 'Iridium', 192.22, 2.20, 180, 880, 6, 9, 'VIIIB', 'd', 'transition-metal', [3, 4]],
  [78, 'Pt', 'Platinum', 'Platinum', 195.08, 2.28, 177, 870, 6, 10, 'VIIIB', 'd', 'transition-metal', [2, 4]],
  [79, 'Au', 'Gold', 'Gold', 196.97, 2.54, 174, 890, 6, 11, 'IB', 'd', 'transition-metal', [1, 3]],
  [80, 'Hg', 'Mercury', 'Mercury', 200.59, 2.00, 171, 1007, 6, 12, 'IIB', 'd', 'transition-metal', [1, 2]],
  [81, 'Tl', 'Thallium', 'Thallium', 204.38, 1.62, 156, 589, 6, 13, 'IIIA', 'p', 'post-transition-metal', [1, 3]],
  [82, 'Pb', 'Lead', 'Lead', 207.2, 2.33, 154, 716, 6, 14, 'IVA', 'p', 'post-transition-metal', [2, 4]],
  [83, 'Bi', 'Bismuth', 'Bismuth', 208.98, 2.02, 143, 703, 6, 15, 'VA', 'p', 'post-transition-metal', [3, 5]],
  [84, 'Po', 'Polonium', 'Polonium', 209, 2.00, 135, 812, 6, 16, 'VIA', 'p', 'metalloid', [2, 4]],
  [85, 'At', 'Astatine', 'Astatine', 210, 2.20, 127, 899, 6, 17, 'VIIA', 'p', 'halogen', [-1, 1]],
  [86, 'Rn', 'Radon', 'Radon', 222, null, 120, 1037, 6, 18, 'VIIIA', 'p', 'noble-gas', [0]],
  [87, 'Fr', 'Francium', 'Francium', 223, 0.70, 348, 380, 7, 1, 'IA', 's', 'alkali-metal', [1]],
  [88, 'Ra', 'Radium', 'Radium', 226, 0.90, 283, 509, 7, 2, 'IIA', 's', 'alkaline-earth', [2]],
  [89, 'Ac', 'Actinium', 'Actinium', 227, 1.10, 195, 499, 7, 3, 'IIIB', 'f', 'actinide', [3]],
  [90, 'Th', 'Thorium', 'Thorium', 232.04, 1.30, 180, 587, 7, 3, 'IIIB', 'f', 'actinide', [4]],
  [91, 'Pa', 'Protactinium', 'Protactinium', 231.04, 1.50, 180, 568, 7, 3, 'IIIB', 'f', 'actinide', [5]],
  [92, 'U', 'Uranium', 'Uranium', 238.03, 1.38, 175, 598, 7, 3, 'IIIB', 'f', 'actinide', [4, 6]],
  [93, 'Np', 'Neptunium', 'Neptunium', 237, 1.36, 175, 605, 7, 3, 'IIIB', 'f', 'actinide', [5]],
  [94, 'Pu', 'Plutonium', 'Plutonium', 244, 1.28, 175, 585, 7, 3, 'IIIB', 'f', 'actinide', [4]],
  [95, 'Am', 'Americium', 'Americium', 243, 1.30, 175, 578, 7, 3, 'IIIB', 'f', 'actinide', [3]],
  [96, 'Cm', 'Curium', 'Curium', 247, 1.30, 176, 581, 7, 3, 'IIIB', 'f', 'actinide', [3]],
  [97, 'Bk', 'Berkelium', 'Berkelium', 247, 1.30, 176, 601, 7, 3, 'IIIB', 'f', 'actinide', [3]],
  [98, 'Cf', 'Californium', 'Californium', 251, 1.30, 176, 608, 7, 3, 'IIIB', 'f', 'actinide', [3]],
  [99, 'Es', 'Einsteinium', 'Einsteinium', 252, 1.30, 176, 619, 7, 3, 'IIIB', 'f', 'actinide', [3]],
  [100, 'Fm', 'Fermium', 'Fermium', 257, 1.30, 176, 627, 7, 3, 'IIIB', 'f', 'actinide', [3]],
  [101, 'Md', 'Mendelevium', 'Mendelevium', 258, 1.30, 176, 635, 7, 3, 'IIIB', 'f', 'actinide', [3]],
  [102, 'No', 'Nobelium', 'Nobelium', 259, 1.30, 176, 642, 7, 3, 'IIIB', 'f', 'actinide', [2, 3]],
  [103, 'Lr', 'Lawrencium', 'Lawrencium', 266, 1.30, 171, 470, 7, 3, 'IIIB', 'd', 'actinide', [3]],
  [104, 'Rf', 'Rutherfordium', 'Rutherfordium', 267, null, 157, 580, 7, 4, 'IVB', 'd', 'transition-metal', [4]],
  [105, 'Db', 'Dubnium', 'Dubnium', 268, null, 149, 665, 7, 5, 'VB', 'd', 'transition-metal', [5]],
  [106, 'Sg', 'Seaborgium', 'Seaborgium', 269, null, 143, 757, 7, 6, 'VIB', 'd', 'transition-metal', [6]],
  [107, 'Bh', 'Bohrium', 'Bohrium', 270, null, 141, 740, 7, 7, 'VIIB', 'd', 'transition-metal', [7]],
  [108, 'Hs', 'Hassium', 'Hassium', 277, null, 134, 730, 7, 8, 'VIIIB', 'd', 'transition-metal', [8]],
  [109, 'Mt', 'Meitnerium', 'Meitnerium', 278, null, 129, 800, 7, 9, 'VIIIB', 'd', 'transition-metal', [3]],
  [110, 'Ds', 'Darmstadtium', 'Darmstadtium', 281, null, 128, 960, 7, 10, 'VIIIB', 'd', 'transition-metal', [2]],
  [111, 'Rg', 'Roentgenium', 'Roentgenium', 282, null, 121, 1020, 7, 11, 'IB', 'd', 'transition-metal', [3]],
  [112, 'Cn', 'Copernicium', 'Copernicium', 285, null, 122, 1155, 7, 12, 'IIB', 'd', 'transition-metal', [2]],
  [113, 'Nh', 'Nihonium', 'Nihonium', 286, null, 136, 704, 7, 13, 'IIIA', 'p', 'post-transition-metal', [1]],
  [114, 'Fl', 'Flerovium', 'Flerovium', 289, null, 143, 824, 7, 14, 'IVA', 'p', 'post-transition-metal', [2]],
  [115, 'Mc', 'Moscovium', 'Moscovium', 290, null, 162, 538, 7, 15, 'VA', 'p', 'post-transition-metal', [1, 3]],
  [116, 'Lv', 'Livermorium', 'Livermorium', 293, null, 175, 664, 7, 16, 'VIA', 'p', 'post-transition-metal', [2]],
  [117, 'Ts', 'Tennessine', 'Tennessine', 294, null, 165, 743, 7, 17, 'VIIA', 'p', 'halogen', [-1, 1]],
  [118, 'Og', 'Oganesson', 'Oganesson', 294, null, 157, 839, 7, 18, 'VIIIA', 'p', 'noble-gas', [0]],
];

const ELEMENT_RECORDS: readonly ElementRecord[] = deepFreeze(
  RAW_ELEMENTS.map((t) => ({
    atomicNumber: t[0],
    symbol: t[1],
    nameVi: t[2],
    nameEn: t[3],
    atomicMass: t[4],
    electronegativity: t[5],
    atomicRadiusPm: t[6],
    firstIonizationKjMol: t[7],
    period: t[8],
    group: t[9],
    groupLabel: t[10],
    block: t[11],
    category: t[12],
    commonOxidationStates: t[13],
  })),
);

const BY_Z = new Map<number, ElementRecord>();
const BY_SYMBOL = new Map<string, ElementRecord>();

for (const el of ELEMENT_RECORDS) {
  BY_Z.set(el.atomicNumber, el);
  BY_SYMBOL.set(el.symbol.toLowerCase(), el);
}

export function getElementData(identifier: number | string): ElementRecord {
  const op = 'getElementData';
  if (typeof identifier === 'number') {
    if (!Number.isInteger(identifier) || identifier < 1 || identifier > 118) {
      throw new FastGeneralChemistryError(
        'NOT_FOUND',
        op,
        `Atomic number Z must be an integer between 1 and 118, received ${identifier}.`,
        { field: 'identifier', expected: 'integer 1..118', received: identifier },
      );
    }
    const found = BY_Z.get(identifier);
    if (!found) {
      throw new FastGeneralChemistryError('NOT_FOUND', op, `Element Z=${identifier} not found.`);
    }
    return found;
  }

  if (typeof identifier === 'string' && identifier.trim().length > 0) {
    const found = BY_SYMBOL.get(identifier.trim().toLowerCase());
    if (!found) {
      throw new FastGeneralChemistryError(
        'NOT_FOUND',
        op,
        `Element symbol "${identifier}" not found in periodic table.`,
        { field: 'identifier', expected: 'valid chemical symbol', received: identifier },
      );
    }
    return found;
  }

  throw new FastGeneralChemistryError(
    'INVALID_INPUT',
    op,
    'Element identifier must be an atomic number (1-118) or chemical symbol.',
    { field: 'identifier', expected: 'number | string', received: identifier },
  );
}

export function listElements(filter?: {
  readonly period?: number | undefined;
  readonly group?: number | undefined;
  readonly block?: ElementBlock | undefined;
  readonly category?: ElementCategory | undefined;
}): readonly ElementRecord[] {
  if (!filter) {
    return ELEMENT_RECORDS;
  }
  const result = ELEMENT_RECORDS.filter((el) => {
    if (filter.period !== undefined && el.period !== filter.period) return false;
    if (filter.group !== undefined && el.group !== filter.group) return false;
    if (filter.block !== undefined && el.block !== filter.block) return false;
    if (filter.category !== undefined && el.category !== filter.category) return false;
    return true;
  });
  return deepFreeze(result);
}

// ============================================================================
// Standard Reference Tables (Thermochemistry, Bond Energies, Ka/Kb, E0)
// ============================================================================

/** Standard enthalpies of formation ΔfH°298 in kJ/mol */
export const STANDARD_ENTHALPIES: Readonly<Record<string, number>> = deepFreeze({
  'H2(g)': 0,
  'O2(g)': 0,
  'N2(g)': 0,
  'Cl2(g)': 0,
  'Br2(l)': 0,
  'I2(s)': 0,
  'C(s)': 0,
  'S(s)': 0,
  'Fe(s)': 0,
  'Cu(s)': 0,
  'Zn(s)': 0,
  'Na(s)': 0,
  'Ca(s)': 0,
  'Al(s)': 0,
  'H2O(l)': -285.8,
  'H2O(g)': -241.8,
  'CO(g)': -110.5,
  'CO2(g)': -393.5,
  'CH4(g)': -74.8,
  'C2H6(g)': -84.7,
  'C2H4(g)': 52.3,
  'C2H2(g)': 226.7,
  'C3H8(g)': -103.8,
  'C4H10(g)': -126.1,
  'C2H5OH(l)': -277.6,
  'C6H12O6(s)': -1273.3,
  'NH3(g)': -45.9,
  'NO(g)': 90.3,
  'NO2(g)': 33.2,
  'HCl(g)': -92.3,
  'HBr(g)': -36.3,
  'HI(g)': 26.5,
  'HF(g)': -273.3,
  'SO2(g)': -296.8,
  'SO3(g)': -395.7,
  'H2S(g)': -20.6,
  'H2SO4(l)': -814.0,
  'NaCl(s)': -411.2,
  'NaOH(s)': -425.6,
  'CaO(s)': -635.1,
  'CaCO3(s)': -1206.9,
  'Ca(OH)2(s)': -986.1,
  'Fe2O3(s)': -824.2,
  'Fe3O4(s)': -1118.4,
  'Al2O3(s)': -1675.7,
  'CuO(s)': -157.3,
});

/** Average bond energies Eb in kJ/mol */
export const BOND_ENERGIES: Readonly<Record<string, number>> = deepFreeze({
  'H-H': 436,
  'C-H': 413,
  'C-C': 347,
  'C=C': 614,
  'C#C': 839,
  'C-O': 358,
  'C=O': 799,
  'C-N': 305,
  'C=N': 615,
  'C#N': 891,
  'C-Cl': 339,
  'N-H': 391,
  'N-N': 160,
  'N=N': 418,
  'N#N': 945,
  'O-H': 467,
  'O-O': 146,
  'O=O': 498,
  'F-F': 159,
  'Cl-Cl': 243,
  'Br-Br': 193,
  'I-I': 151,
  'H-F': 565,
  'H-Cl': 431,
  'H-Br': 366,
  'H-I': 299,
  'S-H': 347,
  'S=O': 523,
});

/** Common weak acid Ka and weak base Kb values at 298.15 K */
export const ACID_BASE_CONSTANTS: Readonly<
  Record<string, { readonly kind: 'weak-acid' | 'weak-base'; readonly k: number; readonly pK: number; readonly name: string }>
> = deepFreeze({
  CH3COOH: { kind: 'weak-acid', k: 1.75e-5, pK: 4.76, name: 'Acetic acid' },
  HCOOH: { kind: 'weak-acid', k: 1.8e-4, pK: 3.74, name: 'Formic acid' },
  HF: { kind: 'weak-acid', k: 6.8e-4, pK: 3.17, name: 'Hydrofluoric acid' },
  HCN: { kind: 'weak-acid', k: 6.2e-10, pK: 9.21, name: 'Hydrocyanic acid' },
  HNO2: { kind: 'weak-acid', k: 4.5e-4, pK: 3.35, name: 'Nitrous acid' },
  HClO: { kind: 'weak-acid', k: 3.0e-8, pK: 7.52, name: 'Hypochlorous acid' },
  C6H5COOH: { kind: 'weak-acid', k: 6.3e-5, pK: 4.2, name: 'Benzoic acid' },
  H2CO3: { kind: 'weak-acid', k: 4.3e-7, pK: 6.37, name: 'Carbonic acid (Ka1)' },
  H3PO4: { kind: 'weak-acid', k: 7.5e-3, pK: 2.12, name: 'Phosphoric acid (Ka1)' },
  NH3: { kind: 'weak-base', k: 1.76e-5, pK: 4.75, name: 'Ammonia' },
  CH3NH2: { kind: 'weak-base', k: 4.4e-4, pK: 3.36, name: 'Methylamine' },
  C6H5NH2: { kind: 'weak-base', k: 4.3e-10, pK: 9.37, name: 'Aniline' },
});

export interface StandardPotentialEntry {
  readonly couple: string;
  readonly oxidized: string;
  readonly reduced: string;
  readonly electrons: number;
  readonly e0Volt: number;
  readonly halfReaction: string;
}

/** Standard electrode potentials E° at 298.15 K (V vs SHE) */
export const STANDARD_POTENTIALS: Readonly<Record<string, StandardPotentialEntry>> = deepFreeze({
  'Li+/Li': { couple: 'Li+/Li', oxidized: 'Li+', reduced: 'Li', electrons: 1, e0Volt: -3.04, halfReaction: 'Li⁺ + e⁻ ⇌ Li' },
  'K+/K': { couple: 'K+/K', oxidized: 'K+', reduced: 'K', electrons: 1, e0Volt: -2.93, halfReaction: 'K⁺ + e⁻ ⇌ K' },
  'Ba2+/Ba': { couple: 'Ba2+/Ba', oxidized: 'Ba2+', reduced: 'Ba', electrons: 2, e0Volt: -2.91, halfReaction: 'Ba²⁺ + 2e⁻ ⇌ Ba' },
  'Ca2+/Ca': { couple: 'Ca2+/Ca', oxidized: 'Ca2+', reduced: 'Ca', electrons: 2, e0Volt: -2.87, halfReaction: 'Ca²⁺ + 2e⁻ ⇌ Ca' },
  'Na+/Na': { couple: 'Na+/Na', oxidized: 'Na+', reduced: 'Na', electrons: 1, e0Volt: -2.71, halfReaction: 'Na⁺ + e⁻ ⇌ Na' },
  'Mg2+/Mg': { couple: 'Mg2+/Mg', oxidized: 'Mg2+', reduced: 'Mg', electrons: 2, e0Volt: -2.37, halfReaction: 'Mg²⁺ + 2e⁻ ⇌ Mg' },
  'Al3+/Al': { couple: 'Al3+/Al', oxidized: 'Al3+', reduced: 'Al', electrons: 3, e0Volt: -1.66, halfReaction: 'Al³⁺ + 3e⁻ ⇌ Al' },
  'Mn2+/Mn': { couple: 'Mn2+/Mn', oxidized: 'Mn2+', reduced: 'Mn', electrons: 2, e0Volt: -1.18, halfReaction: 'Mn²⁺ + 2e⁻ ⇌ Mn' },
  'Zn2+/Zn': { couple: 'Zn2+/Zn', oxidized: 'Zn2+', reduced: 'Zn', electrons: 2, e0Volt: -0.76, halfReaction: 'Zn²⁺ + 2e⁻ ⇌ Zn' },
  'Cr3+/Cr': { couple: 'Cr3+/Cr', oxidized: 'Cr3+', reduced: 'Cr', electrons: 3, e0Volt: -0.74, halfReaction: 'Cr³⁺ + 3e⁻ ⇌ Cr' },
  'Fe2+/Fe': { couple: 'Fe2+/Fe', oxidized: 'Fe2+', reduced: 'Fe', electrons: 2, e0Volt: -0.44, halfReaction: 'Fe²⁺ + 2e⁻ ⇌ Fe' },
  'Co2+/Co': { couple: 'Co2+/Co', oxidized: 'Co2+', reduced: 'Co', electrons: 2, e0Volt: -0.28, halfReaction: 'Co²⁺ + 2e⁻ ⇌ Co' },
  'Ni2+/Ni': { couple: 'Ni2+/Ni', oxidized: 'Ni2+', reduced: 'Ni', electrons: 2, e0Volt: -0.26, halfReaction: 'Ni²⁺ + 2e⁻ ⇌ Ni' },
  'Sn2+/Sn': { couple: 'Sn2+/Sn', oxidized: 'Sn2+', reduced: 'Sn', electrons: 2, e0Volt: -0.14, halfReaction: 'Sn²⁺ + 2e⁻ ⇌ Sn' },
  'Pb2+/Pb': { couple: 'Pb2+/Pb', oxidized: 'Pb2+', reduced: 'Pb', electrons: 2, e0Volt: -0.13, halfReaction: 'Pb²⁺ + 2e⁻ ⇌ Pb' },
  '2H+/H2': { couple: '2H+/H2', oxidized: '2H+', reduced: 'H2', electrons: 2, e0Volt: 0.00, halfReaction: '2H⁺ + 2e⁻ ⇌ H₂' },
  'Cu2+/Cu': { couple: 'Cu2+/Cu', oxidized: 'Cu2+', reduced: 'Cu', electrons: 2, e0Volt: 0.34, halfReaction: 'Cu²⁺ + 2e⁻ ⇌ Cu' },
  'I2/2I-': { couple: 'I2/2I-', oxidized: 'I2', reduced: '2I-', electrons: 2, e0Volt: 0.54, halfReaction: 'I₂ + 2e⁻ ⇌ 2I⁻' },
  'Fe3+/Fe2+': { couple: 'Fe3+/Fe2+', oxidized: 'Fe3+', reduced: 'Fe2+', electrons: 1, e0Volt: 0.77, halfReaction: 'Fe³⁺ + e⁻ ⇌ Fe²⁺' },
  'Ag+/Ag': { couple: 'Ag+/Ag', oxidized: 'Ag+', reduced: 'Ag', electrons: 1, e0Volt: 0.80, halfReaction: 'Ag⁺ + e⁻ ⇌ Ag' },
  'Hg2+/Hg': { couple: 'Hg2+/Hg', oxidized: 'Hg2+', reduced: 'Hg', electrons: 2, e0Volt: 0.85, halfReaction: 'Hg²⁺ + 2e⁻ ⇌ Hg' },
  'Br2/2Br-': { couple: 'Br2/2Br-', oxidized: 'Br2', reduced: '2Br-', electrons: 2, e0Volt: 1.07, halfReaction: 'Br₂ + 2e⁻ ⇌ 2Br⁻' },
  'O2/H2O': { couple: 'O2/H2O', oxidized: 'O2', reduced: 'H2O', electrons: 4, e0Volt: 1.23, halfReaction: 'O₂ + 4H⁺ + 4e⁻ ⇌ 2H₂O' },
  'Cl2/2Cl-': { couple: 'Cl2/2Cl-', oxidized: 'Cl2', reduced: '2Cl-', electrons: 2, e0Volt: 1.36, halfReaction: 'Cl₂ + 2e⁻ ⇌ 2Cl⁻' },
  'Au3+/Au': { couple: 'Au3+/Au', oxidized: 'Au3+', reduced: 'Au', electrons: 3, e0Volt: 1.50, halfReaction: 'Au³⁺ + 3e⁻ ⇌ Au' },
  'MnO4-/Mn2+': { couple: 'MnO4-/Mn2+', oxidized: 'MnO4-', reduced: 'Mn2+', electrons: 5, e0Volt: 1.51, halfReaction: 'MnO₄⁻ + 8H⁺ + 5e⁻ ⇌ Mn²⁺ + 4H₂O' },
  'F2/2F-': { couple: 'F2/2F-', oxidized: 'F2', reduced: '2F-', electrons: 2, e0Volt: 2.87, halfReaction: 'F₂ + 2e⁻ ⇌ 2F⁻' },
});

// ============================================================================
// Chemical Formula Parser (supports nested parentheses, hydrates, ion charges)
// ============================================================================

export interface ParsedFormula {
  readonly baseFormula: string;
  readonly charge: number;
  readonly counts: Readonly<Record<string, number>>;
}

export function parseChemicalFormula(rawFormula: string): ParsedFormula {
  const op = 'parseChemicalFormula';
  if (typeof rawFormula !== 'string' || rawFormula.trim().length === 0) {
    throw new FastGeneralChemistryError('PARSE_ERROR', op, 'Chemical formula must be a non-empty string.', {
      field: 'formula',
      received: rawFormula,
    });
  }

  // Strip optional phase tag like (g), (l), (s), (aq)
  let s = rawFormula.trim().replace(/\((?:g|l|s|aq)\)$/i, '').trim();

  // Extract trailing charge:
  // 1) Explicit caret form: SO4^2-, Cr2O7^2-, MnO4^-, Fe^3+
  // 2) Monatomic ion form: Fe2+, Fe3+, Cu2+, Mn2+, Al3+, O2-, Cl-, H+
  // 3) Polyatomic unit-charge form without caret: MnO4-, NO3-, NH4+, OH-, H3O+, ClO3-
  let charge = 0;
  const caretCharge = /\^(\d*)([+-])$/.exec(s);
  if (caretCharge) {
    const magStr = caretCharge[1] ?? '';
    const sign = caretCharge[2] === '-' ? -1 : 1;
    charge = sign * (magStr.length > 0 ? Number.parseInt(magStr, 10) : 1);
    s = s.slice(0, caretCharge.index);
  } else {
    const monatomicIon = /^([A-Z][a-z]?)(\d*)([+-])$/.exec(s);
    if (monatomicIon) {
      const magStr = monatomicIon[2] ?? '';
      const sign = monatomicIon[3] === '-' ? -1 : 1;
      charge = sign * (magStr.length > 0 ? Number.parseInt(magStr, 10) : 1);
      s = monatomicIon[1]!;
    } else if (/[+-]$/.test(s)) {
      charge = s.endsWith('-') ? -1 : 1;
      s = s.slice(0, -1);
    }
  }

  if (s.length === 0) {
    throw new FastGeneralChemistryError('PARSE_ERROR', op, `Empty formula body in "${rawFormula}".`, {
      field: 'formula',
      received: rawFormula,
    });
  }

  // Split hydrate parts by middot or dot e.g. CuSO4.5H2O
  const parts = s.split(/[·.]/);
  const totalCounts: Record<string, number> = {};

  for (const rawPart of parts) {
    const part = rawPart.trim();
    if (part.length === 0) {
      throw new FastGeneralChemistryError('PARSE_ERROR', op, `Invalid hydrate separator in "${rawFormula}".`);
    }
    const leadNum = /^(\d+)(.*)$/.exec(part);
    const partMult = leadNum && leadNum[1] ? Number.parseInt(leadNum[1], 10) : 1;
    const body = leadNum && leadNum[2] ? leadNum[2] : part;

    const stack: Record<string, number>[] = [{}];
    let i = 0;
    while (i < body.length) {
      const ch = body[i]!;
      if (ch === '(' || ch === '[') {
        stack.push({});
        i += 1;
      } else if (ch === ')' || ch === ']') {
        if (stack.length < 2) {
          throw new FastGeneralChemistryError('PARSE_ERROR', op, `Unmatched closing bracket in "${rawFormula}".`);
        }
        const popped = stack.pop()!;
        i += 1;
        let numStr = '';
        while (i < body.length && /[0-9]/.test(body[i]!)) {
          numStr += body[i]!;
          i += 1;
        }
        const mult = numStr.length > 0 ? Number.parseInt(numStr, 10) : 1;
        const top = stack[stack.length - 1]!;
        for (const [sym, cnt] of Object.entries(popped)) {
          top[sym] = (top[sym] ?? 0) + cnt * mult;
        }
      } else if (/[A-Z]/.test(ch)) {
        let sym = ch;
        i += 1;
        while (i < body.length && /[a-z]/.test(body[i]!)) {
          sym += body[i]!;
          i += 1;
        }
        // Verify valid element symbol
        getElementData(sym);
        let numStr = '';
        while (i < body.length && /[0-9]/.test(body[i]!)) {
          numStr += body[i]!;
          i += 1;
        }
        const count = numStr.length > 0 ? Number.parseInt(numStr, 10) : 1;
        const top = stack[stack.length - 1]!;
        top[sym] = (top[sym] ?? 0) + count;
      } else {
        throw new FastGeneralChemistryError(
          'PARSE_ERROR',
          op,
          `Unexpected character "${ch}" in formula "${rawFormula}".`,
          { field: 'formula', received: rawFormula },
        );
      }
    }

    if (stack.length !== 1) {
      throw new FastGeneralChemistryError('PARSE_ERROR', op, `Unclosed bracket in "${rawFormula}".`);
    }

    for (const [sym, cnt] of Object.entries(stack[0]!)) {
      totalCounts[sym] = (totalCounts[sym] ?? 0) + cnt * partMult;
    }
  }

  return deepFreeze({
    baseFormula: s,
    charge,
    counts: totalCounts,
  });
}

// ============================================================================
// Unit Conversions (mass, volume, pressure, energy, temperature, mol)
// ============================================================================

type UnitDimension = 'mass' | 'volume' | 'pressure' | 'energy' | 'temperature' | 'amount';

const UNIT_DIMENSION: Readonly<Record<UnitKind, UnitDimension>> = {
  mol: 'amount',
  g: 'mass',
  kg: 'mass',
  mg: 'mass',
  L: 'volume',
  mL: 'volume',
  m3: 'volume',
  Pa: 'pressure',
  kPa: 'pressure',
  bar: 'pressure',
  atm: 'pressure',
  mmHg: 'pressure',
  J: 'energy',
  kJ: 'energy',
  cal: 'energy',
  kcal: 'energy',
  C: 'temperature',
  K: 'temperature',
};

const LINEAR_TO_SI: Readonly<Partial<Record<UnitKind, number>>> = {
  mol: 1,
  g: 1,
  kg: 1000,
  mg: 1e-3,
  L: 1,
  mL: 1e-3,
  m3: 1000,
  Pa: 1,
  kPa: 1000,
  bar: 100000,
  atm: 101325,
  mmHg: 101325 / 760,
  J: 1,
  kJ: 1000,
  cal: 4.184,
  kcal: 4184,
};

export function convertUnit(
  value: number,
  from: UnitKind,
  to: UnitKind,
  options?: { readonly molarMass?: number | undefined },
): UnitConversionResult {
  const op = 'convertUnit';
  validateFinite(value, op, 'value');

  const dimFrom = UNIT_DIMENSION[from];
  const dimTo = UNIT_DIMENSION[to];
  if (!dimFrom || !dimTo) {
    throw new FastGeneralChemistryError('INVALID_OPTION', op, `Unsupported unit "${from}" or "${to}".`, {
      field: 'unit',
      received: { from, to },
    });
  }

  let result: number;

  if (dimFrom === 'temperature' && dimTo === 'temperature') {
    if (from === to) {
      result = value;
    } else if (from === 'C' && to === 'K') {
      result = value + CHEMISTRY_CONSTANTS.T_ICE;
    } else {
      result = value - CHEMISTRY_CONSTANTS.T_ICE;
    }
  } else if (
    (dimFrom === 'mass' && dimTo === 'amount') ||
    (dimFrom === 'amount' && dimTo === 'mass')
  ) {
    const molarMass = options?.molarMass;
    if (molarMass === undefined || !Number.isFinite(molarMass) || molarMass <= 0) {
      throw new FastGeneralChemistryError(
        'MISSING_FIELD',
        op,
        'Converting between mass and mol requires a positive options.molarMass (g/mol).',
        { field: 'molarMass', expected: '> 0', received: molarMass },
      );
    }
    if (dimFrom === 'mass') {
      const grams = value * (LINEAR_TO_SI[from] ?? 1);
      result = grams / molarMass;
    } else {
      const grams = value * molarMass;
      result = grams / (LINEAR_TO_SI[to] ?? 1);
    }
  } else if (dimFrom === dimTo) {
    const fFrom = LINEAR_TO_SI[from];
    const fTo = LINEAR_TO_SI[to];
    if (fFrom === undefined || fTo === undefined) {
      throw new FastGeneralChemistryError('COMPUTATION_FAILED', op, `No scale factor for ${from} -> ${to}.`);
    }
    result = (value * fFrom) / fTo;
  } else {
    throw new FastGeneralChemistryError(
      'INVALID_INPUT',
      op,
      `Incompatible unit dimensions: "${from}" (${dimFrom}) -> "${to}" (${dimTo}).`,
      { field: 'to', expected: dimFrom, received: dimTo },
    );
  }

  const rounded = Number(result.toPrecision(8));
  return deepFreeze({
    kind: 'unit-conversion',
    input: value,
    from,
    to,
    value: rounded,
    display: `${value} ${from} = ${rounded} ${to}`,
  });
}
