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

const CREDIT_3000_STATES = new Set(["CT", "DE", "ID", "MA", "MD", "ME", "MT", "ND", "NH", "NV", "NY", "OH", "OR", "RI", "VT"]);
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
}

export const RENT2OWN_TABLE: Rent2OwnRow[] = [
  { approvedAmount: 11250, wk104: 235, wk156: 199, wk208: 180 },
  { approvedAmount: 11500, wk104: 239, wk156: 202, wk208: 183 },
  { approvedAmount: 11750, wk104: 244, wk156: 206, wk208: 186 },
  { approvedAmount: 12000, wk104: 248, wk156: 209, wk208: 189 },
  { approvedAmount: 12500, wk104: 257, wk156: 216, wk208: 195 },
  { approvedAmount: 13000, wk104: 266, wk156: 223, wk208: 201 },
  { approvedAmount: 14000, wk104: 284, wk156: 237, wk208: 213 },
  { approvedAmount: 15000, wk104: 307, wk156: 257, wk208: 230 },
  { approvedAmount: 16000, wk104: 325, wk156: 271, wk208: 242 },
  { approvedAmount: 17000, wk104: 342, wk156: 285, wk208: 254 },
  { approvedAmount: 18000, wk104: 360, wk156: 299, wk208: 266 },
  { approvedAmount: 19000, wk104: 378, wk156: 313, wk208: 278 },
  { approvedAmount: 20000, wk104: 396, wk156: 327, wk208: 290 },
  { approvedAmount: 21000, wk104: 414, wk156: 341, wk208: 302 },
  { approvedAmount: 22000, wk104: 431, wk156: 355, wk208: 314 },
  { approvedAmount: 23000, wk104: 449, wk156: 369, wk208: 326 },
  { approvedAmount: 24000, wk104: 467, wk156: 383, wk208: 338 },
  { approvedAmount: 25000, wk104: 485, wk156: 397, wk208: 350 },
  { approvedAmount: 25500, wk104: 493, wk156: 404, wk208: 356 },
  { approvedAmount: 25750, wk104: 498, wk156: 408, wk208: 359 },
  { approvedAmount: 26000, wk104: 502, wk156: 411, wk208: 362 },
  { approvedAmount: 26500, wk104: 511, wk156: 418, wk208: 368 },
  { approvedAmount: 27000, wk104: 520, wk156: 425, wk208: 374 },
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
