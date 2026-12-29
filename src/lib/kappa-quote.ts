export type PaymentMode = "cash" | "rent2own";
export type Rent2OwnTermYears = 2 | 3 | 4;
export type TrailerKind = "kitchen" | "snow_cone";
export type PromoId = "none" | "extension_2ft" | "vinyl_wrap" | "discount_2000";
export type Rent2OwnTier = "blocked" | "full" | "credit_2000" | "credit_3000";

export interface StateRule {
  code: string;
  name: string;
  cashOnly: boolean;
  caWaBadge: boolean;
  rent2OwnTier: Rent2OwnTier;
  freightOrigin: "Eagle Pass, TX" | "Stanton, CA";
  ratePerMile: number;
}

const CREDIT_3000_STATES = new Set([
  "CT", "DE", "ID", "MA", "MD", "ME", "MT", "ND", "NH", "NV", "NY", "OH", "OR", "RI", "VT",
]);
const CREDIT_2000_STATES = new Set(["IA", "IL", "IN", "MI", "NE", "SD", "WV", "WY"]);
const BLOCKED_R2O_STATES = new Set(["AK", "CA", "HI", "LA", "MN", "NJ", "PA", "WA", "WI"]);

function resolveRent2OwnTier(code: string): Rent2OwnTier {
  if (BLOCKED_R2O_STATES.has(code)) return "blocked";
  if (CREDIT_3000_STATES.has(code)) return "credit_3000";
  if (CREDIT_2000_STATES.has(code)) return "credit_2000";
  return "full";
}

const RAW_STATES: Omit<StateRule, "rent2OwnTier">[] = [
  { code: "AL", name: "Alabama", cashOnly: false, caWaBadge: false, freightOrigin: "Eagle Pass, TX", ratePerMile: 2.3 },
  { code: "AK", name: "Alaska", cashOnly: true, caWaBadge: false, freightOrigin: "Stanton, CA", ratePerMile: 3.0 },
  { code: "AZ", name: "Arizona", cashOnly: false, caWaBadge: false, freightOrigin: "Stanton, CA", ratePerMile: 2.3 },
  { code: "AR", name: "Arkansas", cashOnly: false, caWaBadge: false, freightOrigin: "Eagle Pass, TX", ratePerMile: 2.3 },
  { code: "CA", name: "California", cashOnly: false, caWaBadge: true, freightOrigin: "Stanton, CA", ratePerMile: 3.0 },
  { code: "CO", name: "Colorado", cashOnly: false, caWaBadge: false, freightOrigin: "Eagle Pass, TX", ratePerMile: 2.3 },
  { code: "CT", name: "Connecticut", cashOnly: false, caWaBadge: false, freightOrigin: "Eagle Pass, TX", ratePerMile: 2.3 },
  { code: "DE", name: "Delaware", cashOnly: false, caWaBadge: false, freightOrigin: "Eagle Pass, TX", ratePerMile: 2.3 },
  { code: "FL", name: "Florida", cashOnly: false, caWaBadge: false, freightOrigin: "Eagle Pass, TX", ratePerMile: 2.3 },
  { code: "GA", name: "Georgia", cashOnly: false, caWaBadge: false, freightOrigin: "Eagle Pass, TX", ratePerMile: 2.3 },
  { code: "HI", name: "Hawaii", cashOnly: true, caWaBadge: false, freightOrigin: "Stanton, CA", ratePerMile: 3.0 },
  { code: "ID", name: "Idaho", cashOnly: false, caWaBadge: false, freightOrigin: "Stanton, CA", ratePerMile: 2.3 },
  { code: "IL", name: "Illinois", cashOnly: false, caWaBadge: false, freightOrigin: "Eagle Pass, TX", ratePerMile: 2.3 },
  { code: "IN", name: "Indiana", cashOnly: false, caWaBadge: false, freightOrigin: "Eagle Pass, TX", ratePerMile: 2.3 },
  { code: "IA", name: "Iowa", cashOnly: false, caWaBadge: false, freightOrigin: "Eagle Pass, TX", ratePerMile: 2.3 },
  { code: "KS", name: "Kansas", cashOnly: false, caWaBadge: false, freightOrigin: "Eagle Pass, TX", ratePerMile: 2.3 },
  { code: "KY", name: "Kentucky", cashOnly: false, caWaBadge: false, freightOrigin: "Eagle Pass, TX", ratePerMile: 2.3 },
  { code: "LA", name: "Louisiana", cashOnly: true, caWaBadge: false, freightOrigin: "Eagle Pass, TX", ratePerMile: 2.3 },
  { code: "ME", name: "Maine", cashOnly: false, caWaBadge: false, freightOrigin: "Eagle Pass, TX", ratePerMile: 2.3 },
  { code: "MD", name: "Maryland", cashOnly: false, caWaBadge: false, freightOrigin: "Eagle Pass, TX", ratePerMile: 2.3 },
  { code: "MA", name: "Massachusetts", cashOnly: false, caWaBadge: false, freightOrigin: "Eagle Pass, TX", ratePerMile: 2.3 },
  { code: "MI", name: "Michigan", cashOnly: false, caWaBadge: false, freightOrigin: "Eagle Pass, TX", ratePerMile: 2.3 },
  { code: "MN", name: "Minnesota", cashOnly: true, caWaBadge: false, freightOrigin: "Eagle Pass, TX", ratePerMile: 2.3 },
  { code: "MS", name: "Mississippi", cashOnly: false, caWaBadge: false, freightOrigin: "Eagle Pass, TX", ratePerMile: 2.3 },
  { code: "MO", name: "Missouri", cashOnly: false, caWaBadge: false, freightOrigin: "Eagle Pass, TX", ratePerMile: 2.3 },
  { code: "MT", name: "Montana", cashOnly: false, caWaBadge: false, freightOrigin: "Eagle Pass, TX", ratePerMile: 2.3 },
  { code: "NE", name: "Nebraska", cashOnly: false, caWaBadge: false, freightOrigin: "Eagle Pass, TX", ratePerMile: 2.3 },
  { code: "NV", name: "Nevada", cashOnly: false, caWaBadge: false, freightOrigin: "Stanton, CA", ratePerMile: 2.3 },
  { code: "NH", name: "New Hampshire", cashOnly: false, caWaBadge: false, freightOrigin: "Eagle Pass, TX", ratePerMile: 2.3 },
  { code: "NJ", name: "New Jersey", cashOnly: true, caWaBadge: false, freightOrigin: "Eagle Pass, TX", ratePerMile: 2.3 },
  { code: "NM", name: "New Mexico", cashOnly: false, caWaBadge: false, freightOrigin: "Eagle Pass, TX", ratePerMile: 2.3 },
  { code: "NY", name: "New York", cashOnly: false, caWaBadge: false, freightOrigin: "Eagle Pass, TX", ratePerMile: 2.3 },
  { code: "NC", name: "North Carolina", cashOnly: false, caWaBadge: false, freightOrigin: "Eagle Pass, TX", ratePerMile: 2.3 },
  { code: "ND", name: "North Dakota", cashOnly: false, caWaBadge: false, freightOrigin: "Eagle Pass, TX", ratePerMile: 2.3 },
  { code: "OH", name: "Ohio", cashOnly: false, caWaBadge: false, freightOrigin: "Eagle Pass, TX", ratePerMile: 2.3 },
  { code: "OK", name: "Oklahoma", cashOnly: false, caWaBadge: false, freightOrigin: "Eagle Pass, TX", ratePerMile: 2.3 },
  { code: "OR", name: "Oregon", cashOnly: false, caWaBadge: false, freightOrigin: "Stanton, CA", ratePerMile: 2.3 },
  { code: "PA", name: "Pennsylvania", cashOnly: true, caWaBadge: false, freightOrigin: "Eagle Pass, TX", ratePerMile: 2.3 },
  { code: "RI", name: "Rhode Island", cashOnly: false, caWaBadge: false, freightOrigin: "Eagle Pass, TX", ratePerMile: 2.3 },
  { code: "SC", name: "South Carolina", cashOnly: false, caWaBadge: false, freightOrigin: "Eagle Pass, TX", ratePerMile: 2.3 },
  { code: "SD", name: "South Dakota", cashOnly: false, caWaBadge: false, freightOrigin: "Eagle Pass, TX", ratePerMile: 2.3 },
  { code: "TN", name: "Tennessee", cashOnly: false, caWaBadge: false, freightOrigin: "Eagle Pass, TX", ratePerMile: 2.3 },
  { code: "TX", name: "Texas", cashOnly: false, caWaBadge: false, freightOrigin: "Eagle Pass, TX", ratePerMile: 2.3 },
  { code: "UT", name: "Utah", cashOnly: false, caWaBadge: false, freightOrigin: "Stanton, CA", ratePerMile: 2.3 },
  { code: "VT", name: "Vermont", cashOnly: false, caWaBadge: false, freightOrigin: "Eagle Pass, TX", ratePerMile: 2.3 },
  { code: "VA", name: "Virginia", cashOnly: false, caWaBadge: false, freightOrigin: "Eagle Pass, TX", ratePerMile: 2.3 },
  { code: "WA", name: "Washington", cashOnly: true, caWaBadge: true, freightOrigin: "Stanton, CA", ratePerMile: 3.0 },
  { code: "WV", name: "West Virginia", cashOnly: false, caWaBadge: false, freightOrigin: "Eagle Pass, TX", ratePerMile: 2.3 },
  { code: "WI", name: "Wisconsin", cashOnly: true, caWaBadge: false, freightOrigin: "Eagle Pass, TX", ratePerMile: 2.3 },
  { code: "WY", name: "Wyoming", cashOnly: false, caWaBadge: false, freightOrigin: "Eagle Pass, TX", ratePerMile: 2.3 },
];

export const US_STATES: StateRule[] = RAW_STATES.map((s) => ({
  ...s,
  rent2OwnTier: resolveRent2OwnTier(s.code),
}));

export const CASH_BASE_TRAILER_USD: Record<number, number> = {
  8: 17000,
  10: 18000,
  12: 20000,
  14: 22000,
  16: 24000,
  18: 26000,
  20: 28000,
  22: 30000,
  24: 32500,
  26: 35500,
  28: 37000,
  30: 39000,
};

export const RENT2OWN_ELIGIBLE_LENGTHS = new Set<number>([10, 12, 14, 16, 20]);

export const RENT2OWN_BASE_TRAILER_USD: Record<number, number> = {
  10: 15600,
  12: 16165,
  14: 17000,
  16: 18030,
  20: 19905,
};

export const CASH_EQUIPMENT_USD: Record<string, number> = {
  freidora_40lb: 1100,
  freidora_1gal: 350,
  plancha_2ft: 690,
  plancha_3ft: 940,
  plancha_4ft: 1350,
  plancha_4ft_refrig: 4000,
  plancha_horno: 2700,
  asador_2ft: 770,
  asador_3ft: 1150,
  estufa_2q: 510,
  estufa_4q_horno: 1850,
  estufa_6q_horno: 2400,
  estufon_ksp18: 700,
  trompo_vb203: 1250,
  bano_maria_bme2: 930,
  bano_maria_bme3: 1100,
  bano_maria_w50: 350,
  vitrina_caliente_12: 1000,
  mesa_fria_kms29: 1600,
  mesa_fria_48: 2500,
  refrigerador_1p: 1750,
  refrigerador_2p: 2950,
  refrig_bajomostrador_2p: 1960,
  refrig_vidrio_1p: 1600,
  refrig_vidrio_2p: 2200,
  congelador_cofre_7ft: 350,
  congelador_1p: 2300,
  congelador_2p: 3100,
  letrero_3d_7ft: 1500,
  letrero_basico: 500,
  luces_rgb: 500,
  tv_box_ventana: 480,
  tv_48_exterior: 700,
  tv_48_menubox: 1000,
  toldo_manual: 500,
  generador_12kw: 1700,
  tanque_lp: 260,
  area_porche: 1200,
  tortilladora_maiz: 29000,
  gabinete_almacenamiento: 0,
  repisa_inox: 0,
  mesa_trabajo_1ft: 0,
  mesa_trabajo_2ft: 0,
  mesa_trabajo_3ft: 0,
  mesa_trabajo_4ft: 0,
};

export const RENT2OWN_FINANCEABLE_EQUIPMENT_USD: Record<string, number> = {
  freidora_40lb: 750,
  plancha_2ft: 620,
  plancha_3ft: 731,
  plancha_4ft: 1000,
  asador_2ft: 623,
  asador_3ft: 741,
  estufa_2q: 470,
  mesa_fria_kms29: 950,
  refrigerador_1p: 1110,
  congelador_1p: 1210,
  congelador_cofre_7ft: 170,
  gps: 250,
};

export interface Rent2OwnRow {
  approvedAmount: number;
  wk104: number;
  wk156: number;
  wk208: number;
  cashPrice: number;
}

// Valores fijos tomados del cuadro de referencia Rent2Own (no se calculan con fórmula)
export const RENT2OWN_TABLE: Rent2OwnRow[] = [
  { approvedAmount: 11250, wk104: 235, wk156: 199, wk208: 180, cashPrice: 16063 },
  { approvedAmount: 11500, wk104: 239, wk156: 202, wk208: 183, cashPrice: 16375 },
  { approvedAmount: 11750, wk104: 244, wk156: 206, wk208: 186, cashPrice: 16688 },
  { approvedAmount: 12000, wk104: 248, wk156: 209, wk208: 189, cashPrice: 17000 },
  { approvedAmount: 12250, wk104: 253, wk156: 213, wk208: 192, cashPrice: 17313 },
  { approvedAmount: 12500, wk104: 257, wk156: 216, wk208: 195, cashPrice: 17625 },
  { approvedAmount: 12750, wk104: 262, wk156: 220, wk208: 198, cashPrice: 17938 },
  { approvedAmount: 13000, wk104: 266, wk156: 223, wk208: 201, cashPrice: 18250 },
  { approvedAmount: 13250, wk104: 271, wk156: 227, wk208: 204, cashPrice: 18563 },
  { approvedAmount: 13500, wk104: 275, wk156: 230, wk208: 207, cashPrice: 18875 },
  { approvedAmount: 13750, wk104: 280, wk156: 234, wk208: 210, cashPrice: 19188 },
  { approvedAmount: 14000, wk104: 284, wk156: 237, wk208: 213, cashPrice: 19500 },
  { approvedAmount: 14250, wk104: 288, wk156: 241, wk208: 216, cashPrice: 19813 },
  { approvedAmount: 14500, wk104: 293, wk156: 244, wk208: 219, cashPrice: 20125 },
  { approvedAmount: 14750, wk104: 297, wk156: 248, wk208: 222, cashPrice: 20438 },
  { approvedAmount: 15000, wk104: 307, wk156: 257, wk208: 230, cashPrice: 21250 },
  { approvedAmount: 15250, wk104: 311, wk156: 260, wk208: 233, cashPrice: 21063 },
  { approvedAmount: 15500, wk104: 316, wk156: 264, wk208: 236, cashPrice: 21375 },
  { approvedAmount: 15750, wk104: 320, wk156: 267, wk208: 239, cashPrice: 21688 },
  { approvedAmount: 16000, wk104: 325, wk156: 271, wk208: 242, cashPrice: 22000 },
  { approvedAmount: 16250, wk104: 329, wk156: 274, wk208: 245, cashPrice: 22313 },
  { approvedAmount: 16500, wk104: 334, wk156: 278, wk208: 248, cashPrice: 22625 },
  { approvedAmount: 16750, wk104: 338, wk156: 281, wk208: 251, cashPrice: 22938 },
  { approvedAmount: 17000, wk104: 342, wk156: 285, wk208: 254, cashPrice: 23250 },
  { approvedAmount: 17250, wk104: 347, wk156: 288, wk208: 257, cashPrice: 23563 },
  { approvedAmount: 17500, wk104: 351, wk156: 292, wk208: 260, cashPrice: 23875 },
  { approvedAmount: 17750, wk104: 356, wk156: 295, wk208: 263, cashPrice: 24188 },
  { approvedAmount: 18000, wk104: 360, wk156: 299, wk208: 266, cashPrice: 24500 },
  { approvedAmount: 18250, wk104: 365, wk156: 302, wk208: 269, cashPrice: 24813 },
  { approvedAmount: 18500, wk104: 369, wk156: 306, wk208: 270, cashPrice: 25125 },
  { approvedAmount: 18750, wk104: 374, wk156: 309, wk208: 275, cashPrice: 25438 },
  { approvedAmount: 19000, wk104: 378, wk156: 313, wk208: 278, cashPrice: 25750 },
  { approvedAmount: 19250, wk104: 382, wk156: 316, wk208: 281, cashPrice: 26063 },
  { approvedAmount: 19500, wk104: 387, wk156: 320, wk208: 284, cashPrice: 26375 },
  { approvedAmount: 19750, wk104: 391, wk156: 324, wk208: 287, cashPrice: 26688 },
  { approvedAmount: 20000, wk104: 396, wk156: 327, wk208: 290, cashPrice: 27000 },
  { approvedAmount: 20250, wk104: 400, wk156: 331, wk208: 293, cashPrice: 27313 },
  { approvedAmount: 20500, wk104: 405, wk156: 334, wk208: 296, cashPrice: 27625 },
  { approvedAmount: 20750, wk104: 409, wk156: 338, wk208: 299, cashPrice: 27938 },
  { approvedAmount: 21000, wk104: 414, wk156: 341, wk208: 302, cashPrice: 28250 },
  { approvedAmount: 21250, wk104: 418, wk156: 345, wk208: 305, cashPrice: 28563 },
  { approvedAmount: 21500, wk104: 422, wk156: 348, wk208: 308, cashPrice: 28875 },
  { approvedAmount: 21750, wk104: 427, wk156: 352, wk208: 311, cashPrice: 29188 },
  { approvedAmount: 22000, wk104: 431, wk156: 355, wk208: 314, cashPrice: 29500 },
  { approvedAmount: 22250, wk104: 436, wk156: 359, wk208: 317, cashPrice: 29813 },
  { approvedAmount: 22500, wk104: 440, wk156: 362, wk208: 320, cashPrice: 30125 },
  { approvedAmount: 22750, wk104: 445, wk156: 366, wk208: 323, cashPrice: 30438 },
  { approvedAmount: 23000, wk104: 449, wk156: 369, wk208: 326, cashPrice: 30750 },
  { approvedAmount: 23250, wk104: 454, wk156: 373, wk208: 329, cashPrice: 31063 },
  { approvedAmount: 23500, wk104: 458, wk156: 376, wk208: 332, cashPrice: 31375 },
  { approvedAmount: 23750, wk104: 462, wk156: 380, wk208: 335, cashPrice: 31688 },
  { approvedAmount: 24000, wk104: 467, wk156: 383, wk208: 338, cashPrice: 32000 },
  { approvedAmount: 24250, wk104: 471, wk156: 387, wk208: 341, cashPrice: 32313 },
  { approvedAmount: 24500, wk104: 476, wk156: 390, wk208: 344, cashPrice: 32625 },
  { approvedAmount: 24750, wk104: 480, wk156: 394, wk208: 347, cashPrice: 32938 },
  { approvedAmount: 25000, wk104: 485, wk156: 397, wk208: 350, cashPrice: 33250 },
  { approvedAmount: 25250, wk104: 489, wk156: 401, wk208: 353, cashPrice: 33563 },
  { approvedAmount: 25500, wk104: 493, wk156: 404, wk208: 356, cashPrice: 33875 },
  { approvedAmount: 25750, wk104: 498, wk156: 408, wk208: 359, cashPrice: 34188 },
  { approvedAmount: 26000, wk104: 502, wk156: 411, wk208: 362, cashPrice: 34500 },
  { approvedAmount: 26250, wk104: 507, wk156: 415, wk208: 365, cashPrice: 34813 },
  { approvedAmount: 26500, wk104: 511, wk156: 418, wk208: 368, cashPrice: 35125 },
  { approvedAmount: 26750, wk104: 516, wk156: 422, wk208: 371, cashPrice: 35438 },
  { approvedAmount: 27000, wk104: 520, wk156: 425, wk208: 374, cashPrice: 35750 },
];

export function findNextRent2OwnRow(financedAmount: number): Rent2OwnRow {
  const match = RENT2OWN_TABLE.find((row) => row.approvedAmount >= financedAmount);
  return match ?? RENT2OWN_TABLE[RENT2OWN_TABLE.length - 1];
}

export function formatMoneyUsd(value: number): string {
  return `$${value.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatWholeUsd(value: number): string {
  return `$${Math.round(value).toLocaleString("en-US")}`;
}

export interface QuoteCalculationInput {
  stateCode: string;
  trailerKind: TrailerKind;
  lengthFt: number;
  sinkInches: 63 | 74 | 92;
  equipmentModelKeys: string[];
  hasGasEquipment: boolean;
  promo: PromoId;
  sellerDiscountUsd: number;
  hiddenCostUsd: number;
  miles: number;
  paymentMode: PaymentMode;
  customDownPaymentUsd?: number;
}

export interface QuoteCalculationResult {
  stateRule: StateRule;
  rent2OwnEligible: boolean;
  rent2OwnStateAdjustmentUsd: number;
  cashTrailerBase: number;
  snowconeDiscount: number;
  fireSuppressionCash: number;
  caWaBadgeCash: number;
  equipmentCashTotal: number;
  promoDiscountCash: number;
  freightUsd: number;
  totalCash: number;
  financedAmount: number;
  rent2OwnRow: Rent2OwnRow | null;
  downPaymentUsd: number;
  weeklyByTerm: { years2: number; years3: number; years4: number } | null;
}

export function calculateKappaQuote(input: QuoteCalculationInput): QuoteCalculationResult {
  const stateRule = US_STATES.find((s) => s.code === input.stateCode) ?? US_STATES[42];
  const rent2OwnEligible =
    stateRule.rent2OwnTier !== "blocked" && RENT2OWN_ELIGIBLE_LENGTHS.has(input.lengthFt);

  const rent2OwnStateAdjustmentUsd =
    stateRule.rent2OwnTier === "credit_3000"
      ? -3000
      : stateRule.rent2OwnTier === "credit_2000"
        ? -2000
        : 0;

  const cashTrailerBase = CASH_BASE_TRAILER_USD[input.lengthFt] ?? 24000;
  const snowconeDiscount = input.trailerKind === "snow_cone" ? 1000 : 0;
  const fireSuppressionCash =
    input.trailerKind === "kitchen" && input.hasGasEquipment && !stateRule.caWaBadge ? 3250 : 0;
  const caWaBadgeCash = stateRule.caWaBadge ? 20000 : 0;

  const equipmentCashTotal = input.equipmentModelKeys.reduce(
    (sum, key) => sum + (CASH_EQUIPMENT_USD[key] ?? 0),
    0,
  );

  const promoDiscountCash = input.promo === "discount_2000" ? 2000 : 0;
  const freightUsd = Math.max(0, input.miles) * stateRule.ratePerMile;

  const totalCash = Math.max(
    0,
    cashTrailerBase -
      snowconeDiscount +
      fireSuppressionCash +
      caWaBadgeCash +
      equipmentCashTotal -
      promoDiscountCash +
      input.hiddenCostUsd -
      Math.max(0, input.sellerDiscountUsd) +
      freightUsd,
  );

  if (input.paymentMode === "rent2own" && rent2OwnEligible) {
    const r2oBase = RENT2OWN_BASE_TRAILER_USD[input.lengthFt] ?? 18030;
    const sinkPkg = input.sinkInches === 92 ? 1300 : 1200;
    const backsplash = 100;
    const hoodPkg = input.lengthFt >= 20 ? 400 : input.lengthFt >= 16 ? 350 : 300;
    const propaneCages = input.trailerKind === "kitchen" ? 150 : 0;
    const generatorCage = 75;
    const gps = 250;
    const fireR2o = input.trailerKind === "kitchen" && input.hasGasEquipment ? 2000 : 0;

    const equipR2o = input.equipmentModelKeys.reduce(
      (sum, key) => sum + (RENT2OWN_FINANCEABLE_EQUIPMENT_USD[key] ?? 0),
      0,
    );

    const financedAmount = Math.max(
      0,
      r2oBase +
        sinkPkg +
        backsplash +
        hoodPkg +
        propaneCages +
        generatorCage +
        gps +
        fireR2o +
        equipR2o +
        rent2OwnStateAdjustmentUsd,
    );

    const row = findNextRent2OwnRow(financedAmount);
    const minDown = Math.max(0, totalCash - financedAmount);
    const downPaymentUsd =
      input.customDownPaymentUsd !== undefined
        ? Math.max(minDown, input.customDownPaymentUsd)
        : minDown;

    return {
      stateRule,
      rent2OwnEligible,
      rent2OwnStateAdjustmentUsd,
      cashTrailerBase,
      snowconeDiscount,
      fireSuppressionCash,
      caWaBadgeCash,
      equipmentCashTotal,
      promoDiscountCash,
      freightUsd,
      totalCash,
      financedAmount,
      rent2OwnRow: row,
      downPaymentUsd,
      weeklyByTerm: {
        years2: row.wk104,
        years3: row.wk156,
        years4: row.wk208,
      },
    };
  }

  return {
    stateRule,
    rent2OwnEligible,
    rent2OwnStateAdjustmentUsd,
    cashTrailerBase,
    snowconeDiscount,
    fireSuppressionCash,
    caWaBadgeCash,
    equipmentCashTotal,
    promoDiscountCash,
    freightUsd,
    totalCash,
    financedAmount: 0,
    rent2OwnRow: null,
    downPaymentUsd: totalCash,
    weeklyByTerm: null,
  };
}
