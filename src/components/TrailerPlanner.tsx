import { useEffect, useMemo, useRef, useState } from "react";
import { TrailerViewer3D } from "./TrailerViewer3D";
import { ProductionPlanModal } from "./ProductionPlanModal";
import { AdminPricingModal } from "./AdminPricingModal";
import { type SelectedExtraLine } from "./CustomExtrasBox";
import { fetchPricingOverrides } from "../lib/pricing-overrides";
import {
  CASH_EQUIPMENT_USD,
  PaymentMode,
  PromoId,
  calculateKappaQuote,
  formatMoneyUsd,
} from "../lib/kappa-quote";
import {
  buildShared3DUrl,
  loadShared3DQuote,
  saveShared3DQuote,
  type Shared3DQuoteRecord,
} from "../lib/share-3d";
import { COPY, type Lang } from "../lib/i18n";
import {
  deleteSavedQuote,
  listSavedQuotes,
  saveQuoteRecord,
  type SavedQuoteRecord,
} from "../lib/saved-quotes";
import { QuoteStep, QuoteStepperPanel } from "./QuoteStepperPanel";
import { QuoteLineItem, QuotePdfPreview } from "./QuotePdfPreview";
import { Rent2OwnSheetModal } from "./Rent2OwnSheetModal";

export type TrailerType = "kitchen" | "snow_cone";
export type Placement = "floor" | "base" | "counter" | "wall" | "exterior";
export type SinkRuleRegion = "rest_us_18" | "ca_wa_24";
export type PorchAccessWall = "left" | "bottom";
export type EmergencyWindowWall = "back" | "front" | "right";

export interface EmergencyWindowPlacement {
  enabled: boolean;
  wall: EmergencyWindowWall;
  offsetFt: number;
  widthFt: number;
  heightFt: number;
  sillHeightFt: number;
}

export interface CatalogItem {
  type: string;
  modelKey: string;
  name: string;
  priority: 1 | 2 | 3 | 4;
  category:
    | "Cocción"
    | "Caliente"
    | "Refrigeración"
    | "Congeladores"
    | "Mesas y Tarjas"
    | "Clima"
    | "Exterior / Extras";
  w: number;
  h: number;
  heightFt: number;
  isHotGas: boolean;
  placement: Placement;
  surfaceHeightFt?: number;
  mountHeightFt?: number;
}

export interface Equipment extends CatalogItem {
  id: string;
  x: number;
  y: number;
  rotation: number;
}

export interface DoorPlacement {
  wall: "left" | "right";
  offsetFt: number;
  widthFt?: number;
}

export interface PorchConfig {
  enabled: boolean;
  depthFt: number;
  dividerDoorOffsetFt: number;
  dividerDoorWidthFt: number;
  accessWall: PorchAccessWall;
  accessDoorOffsetFt: number;
  accessDoorWidthFt: number;
  hasWindow: boolean;
}

export interface WindowPlacement {
  id?: string;
  offsetFt: number;
  widthFt: number;
  heightFt?: number;
  sillHeightFt?: number;
}

interface Shared3DPayload {
  clientName: string;
  length: number;
  trailerType: TrailerType;
  windows: WindowPlacement[];
  items: { type: string; x: number; y: number; w: number; h: number; rotation: number }[];
}

export const TRAILER_WIDTH = 8.5;
const TONGUE_ZONE_FT = 4.2;
const SERVING_COUNTER_DEPTH_FT = 19 / 12;
const HOOD_OVERHANG_FT = 0.5;
const CELL = 42;
const SCALE = 0.7;
const DEFAULT_WINDOW_HEIGHT_FT = 3.5;
const DEFAULT_WINDOW_SILL_FT = 3.0;

export const AVAILABLE_GLB_KEYS = new Set<string>([
  "congelador_cofre_7ft",
  "congelador_1p",
  "refrig_bajomostrador_2p",
  "refrigerador_2p",
  "refrigerador_1p",
  "mesa_fria_48",
  "mesa_fria_kms29",
  "bano_maria_w50",
  "bano_maria_bme2",
  "bano_maria_bme3",
  "estufon_ksp18",
  "trompo_vb203",
  "asador_3ft",
  "asador_2ft",
  "estufa_4q",
  "estufa_2q",
  "plancha_4ft",
  "plancha_3ft",
  "plancha_2ft",
  "freidora_40lb",
  "tarja_3comp_92",
  "tarja_3comp_74",
  "tarja_3comp_63",
  "extractor_centrifugo",
  "repisa_inox",
]);

export const CATALOG: CatalogItem[] = [
  { type: "fryer40", modelKey: "freidora_40lb", name: "Freidora 40 lb – 2 Canastas (KF-30)", priority: 1, category: "Cocción", w: 1.29, h: 2.74, heightFt: 3.75, isHotGas: true, placement: "floor" },
  { type: "griddle36", modelKey: "plancha_3ft", name: "Plancha 3 ft (KG-36)", priority: 1, category: "Cocción", w: 3.0, h: 2.5, heightFt: 1.27, isHotGas: true, placement: "counter" },
  { type: "griddle24", modelKey: "plancha_2ft", name: "Plancha 2 ft (KG-24)", priority: 1, category: "Cocción", w: 2.0, h: 2.5, heightFt: 1.27, isHotGas: true, placement: "counter" },
  { type: "sink92", modelKey: "tarja_3comp_92", name: "Tarja 3 Comp + Lavamanos 92\"", priority: 1, category: "Mesas y Tarjas", w: 7.42, h: 2.0, heightFt: 3.58, isHotGas: false, placement: "floor" },
  { type: "fridge1p", modelKey: "refrigerador_1p", name: "Refrigerador 1 Puerta Inox 30\" (KRT-1SD)", priority: 1, category: "Refrigeración", w: 2.29, h: 2.88, heightFt: 6.69, isHotGas: false, placement: "floor" },
  { type: "prep29", modelKey: "mesa_fria_kms29", name: "Mesa Fría con Insertos 27\"/29\" (KMS-29)", priority: 1, category: "Refrigeración", w: 2.43, h: 2.63, heightFt: 3.67, isHotGas: false, placement: "floor" },
  { type: "table2", modelKey: "mesa_trabajo_2ft", name: "Mesa de Trabajo 2 ft", priority: 1, category: "Mesas y Tarjas", w: 2.0, h: 2.5, heightFt: 3.0, isHotGas: false, placement: "base", surfaceHeightFt: 3.0 },
  { type: "table3", modelKey: "mesa_trabajo_3ft", name: "Mesa de Trabajo 3 ft", priority: 1, category: "Mesas y Tarjas", w: 3.0, h: 2.5, heightFt: 3.0, isHotGas: false, placement: "base", surfaceHeightFt: 3.0 },
  { type: "chefbase36", modelKey: "base_chef_kcb36", name: "Base Refrigerada para Chef 36\" (KCB-36)", priority: 1, category: "Refrigeración", w: 3.0, h: 2.69, heightFt: 2.22, isHotGas: false, placement: "base", surfaceHeightFt: 2.22 },
  { type: "stove2q", modelKey: "estufa_2q", name: "Estufa – 2 Quemadores (KHPA-12)", priority: 1, category: "Cocción", w: 1.0, h: 2.4, heightFt: 1.11, isHotGas: true, placement: "counter" },
  { type: "lp_tank", modelKey: "tanque_lp", name: "Tanque de Gas Propano (LP)", priority: 1, category: "Exterior / Extras", w: 1.5, h: 1.5, heightFt: 3.5, isHotGas: false, placement: "exterior" },
  { type: "gen_12kw", modelKey: "generador_12kw", name: "Generador 12,000W", priority: 1, category: "Exterior / Extras", w: 2.5, h: 2.0, heightFt: 2.2, isHotGas: false, placement: "exterior" },
  { type: "ac_condenser", modelKey: "condensador_ac", name: "Condensador A/C (Minisplit)", priority: 2, category: "Exterior / Extras", w: 2.6, h: 1.15, heightFt: 1.85, isHotGas: false, placement: "exterior" },
  { type: "grill24", modelKey: "asador_2ft", name: "Asador Radiante de Gas 2 ft", priority: 2, category: "Cocción", w: 2.0, h: 2.5, heightFt: 1.25, isHotGas: true, placement: "counter" },
  { type: "griddle48", modelKey: "plancha_4ft", name: "Plancha 4 ft", priority: 2, category: "Cocción", w: 4.0, h: 2.5, heightFt: 1.27, isHotGas: true, placement: "counter" },
  { type: "bme3", modelKey: "bano_maria_bme3", name: "Baño María 3 Charolas (BME-3-120-EG)", priority: 2, category: "Caliente", w: 3.67, h: 2.53, heightFt: 2.85, isHotGas: false, placement: "floor" },
  { type: "bme2", modelKey: "bano_maria_bme2", name: "Baño María 2 Charolas (BME-2-120-EG)", priority: 2, category: "Caliente", w: 2.49, h: 2.53, heightFt: 2.95, isHotGas: false, placement: "floor" },
  { type: "sink74", modelKey: "tarja_3comp_74", name: "Tarja 3 Comp + Lavamanos 74\"", priority: 2, category: "Mesas y Tarjas", w: 6.17, h: 2.0, heightFt: 3.58, isHotGas: false, placement: "floor" },
  { type: "prep48", modelKey: "mesa_fria_48", name: "Mesa Fría con Insertos 48\"", priority: 2, category: "Refrigeración", w: 4.0, h: 2.63, heightFt: 3.67, isHotGas: false, placement: "floor" },
  { type: "stove4q", modelKey: "estufa_4q", name: "Estufa – 4 Quemadores (KHPA-24)", priority: 2, category: "Cocción", w: 2.0, h: 2.4, heightFt: 1.11, isHotGas: true, placement: "counter" },
  { type: "table1", modelKey: "mesa_trabajo_1ft", name: "Mesa de Trabajo 1 ft", priority: 2, category: "Mesas y Tarjas", w: 1.0, h: 2.5, heightFt: 3.0, isHotGas: false, placement: "base", surfaceHeightFt: 3.0 },
  { type: "table4", modelKey: "mesa_trabajo_4ft", name: "Mesa de Trabajo 4 ft", priority: 2, category: "Mesas y Tarjas", w: 4.0, h: 2.5, heightFt: 3.0, isHotGas: false, placement: "base", surfaceHeightFt: 3.0 },
  { type: "minisplit", modelKey: "minisplit_frikko_1t", name: "Minisplit Frikko 1T / 1.5T", priority: 2, category: "Clima", w: 2.6, h: 0.65, heightFt: 0.84, isHotGas: false, placement: "wall", mountHeightFt: 6.3 },
  { type: "fire_supp", modelKey: "sistema_contra_incendios", name: "Sistema Contra Incendios", priority: 2, category: "Clima", w: 1.2, h: 1.0, heightFt: 3.0, isHotGas: false, placement: "wall", mountHeightFt: 6.0 },
  { type: "repisa_inox", modelKey: "repisa_inox", name: "Repisas de Acero Inoxidable (4 ft)", priority: 2, category: "Mesas y Tarjas", w: 4.0, h: 1.0, heightFt: 1.0, isHotGas: false, placement: "wall", mountHeightFt: 5.0 },
  { type: "grill36", modelKey: "asador_3ft", name: "Asador Radiante de Gas 3 ft", priority: 3, category: "Cocción", w: 3.0, h: 2.5, heightFt: 1.25, isHotGas: true, placement: "counter" },
  { type: "trompo", modelKey: "trompo_vb203", name: "Shawarma / Trompo 40–65 lb (VB203)", priority: 3, category: "Cocción", w: 1.75, h: 1.92, heightFt: 2.5, isHotGas: true, placement: "counter" },
  { type: "stockpot", modelKey: "estufon_ksp18", name: "Quemador de Olla / Estufón (KSP-18)", priority: 3, category: "Cocción", w: 1.5, h: 2.29, heightFt: 1.89, isHotGas: true, placement: "floor" },
  { type: "warmer50", modelKey: "bano_maria_w50", name: "Calentador Avantco 14\"×20\" (W50)", priority: 3, category: "Caliente", w: 1.21, h: 1.88, heightFt: 0.75, isHotGas: false, placement: "counter" },
  { type: "sink63", modelKey: "tarja_3comp_63", name: "Tarja 3 Comp + Lavamanos 63\"", priority: 3, category: "Mesas y Tarjas", w: 5.25, h: 2.0, heightFt: 3.58, isHotGas: false, placement: "floor" },
  { type: "fridge2p", modelKey: "refrigerador_2p", name: "Refrigerador 2 Puertas Inox", priority: 3, category: "Refrigeración", w: 4.5, h: 2.88, heightFt: 6.69, isHotGas: false, placement: "floor" },
  { type: "undercounter2p", modelKey: "refrig_bajomostrador_2p", name: "Refrigerador Bajo Mostrador 2 Puertas", priority: 3, category: "Refrigeración", w: 4.0, h: 2.5, heightFt: 3.0, isHotGas: false, placement: "base", surfaceHeightFt: 3.0 },
  { type: "freezer1p", modelKey: "congelador_1p", name: "Congelador 1 Puerta Inox 23 ft³", priority: 3, category: "Congeladores", w: 2.29, h: 2.88, heightFt: 6.69, isHotGas: false, placement: "floor" },
  { type: "chest_freezer", modelKey: "congelador_cofre_7ft", name: "Congelador de Cofre 7 ft³", priority: 3, category: "Congeladores", w: 3.0, h: 2.0, heightFt: 2.8, isHotGas: false, placement: "floor" },
  { type: "pizzaoven", modelKey: "horno_pizza_dpo18", name: "Horno Pizza Doble Avantco DPO-18-DD", priority: 3, category: "Cocción", w: 2.33, h: 1.94, heightFt: 2.2, isHotGas: false, placement: "counter" },
  { type: "stove4q_oven", modelKey: "estufa_4q_horno", name: "Estufa – 4 Quemadores + Horno", priority: 3, category: "Cocción", w: 2.0, h: 2.75, heightFt: 3.95, isHotGas: true, placement: "floor" },
  { type: "overhead_cab", modelKey: "gabinete_almacenamiento", name: "Gabinetes de Almacenamiento (Aéreos)", priority: 3, category: "Mesas y Tarjas", w: 3.0, h: 1.2, heightFt: 1.5, isHotGas: false, placement: "wall", mountHeightFt: 6.0 },
  { type: "awning", modelKey: "toldo_manual", name: "Toldo Manual para Sol", priority: 3, category: "Exterior / Extras", w: 8.0, h: 0.5, heightFt: 0.5, isHotGas: false, placement: "exterior" },
  { type: "sign_3d", modelKey: "letrero_3d_7ft", name: "Letrero 3D Iluminado 7 ft", priority: 3, category: "Exterior / Extras", w: 7.0, h: 0.4, heightFt: 1.5, isHotGas: false, placement: "exterior" },
  { type: "sign_basic", modelKey: "letrero_basico", name: "Letrero Básico", priority: 3, category: "Exterior / Extras", w: 5.0, h: 0.4, heightFt: 1.2, isHotGas: false, placement: "exterior" },
  { type: "rgb_lights", modelKey: "luces_rgb", name: "Luces Decorativas RGB", priority: 3, category: "Exterior / Extras", w: 2.0, h: 0.3, heightFt: 0.3, isHotGas: false, placement: "wall", mountHeightFt: 7.0 },
  { type: "tv_box", modelKey: "tv_box_ventana", name: "TV Box / Ventana Extra", priority: 3, category: "Exterior / Extras", w: 3.0, h: 0.4, heightFt: 2.0, isHotGas: false, placement: "wall", mountHeightFt: 4.5 },
  { type: "tv_menubox", modelKey: "tv_48_menubox", name: "TV 48\" Menu Box", priority: 3, category: "Exterior / Extras", w: 3.8, h: 0.5, heightFt: 2.2, isHotGas: false, placement: "wall", mountHeightFt: 4.5 },
  { type: "porch_area", modelKey: "area_porche", name: "Área de Porche", priority: 3, category: "Exterior / Extras", w: 4.0, h: 8.5, heightFt: 7.5, isHotGas: false, placement: "exterior" },
  { type: "stove6q_oven", modelKey: "estufa_6q_horno", name: "Estufa – 6 Quemadores + Horno", priority: 4, category: "Cocción", w: 3.0, h: 2.75, heightFt: 3.95, isHotGas: true, placement: "floor" },
  { type: "griddle_oven", modelKey: "plancha_horno", name: "Plancha con Horno", priority: 4, category: "Cocción", w: 3.0, h: 2.75, heightFt: 3.95, isHotGas: true, placement: "floor" },
  { type: "griddle48_refrig", modelKey: "plancha_4ft_refrig", name: "Plancha 4 ft con Refrigeración", priority: 4, category: "Cocción", w: 4.0, h: 2.75, heightFt: 3.5, isHotGas: true, placement: "floor" },
  { type: "fryer1gal", modelKey: "freidora_1gal", name: "Freidora 1 Galón (Countertop)", priority: 4, category: "Cocción", w: 1.0, h: 1.5, heightFt: 1.3, isHotGas: true, placement: "counter" },
  { type: "hot_case12", modelKey: "vitrina_caliente_12", name: "Vitrina Caliente de Mostrador 12\"", priority: 4, category: "Caliente", w: 1.0, h: 1.5, heightFt: 2.0, isHotGas: false, placement: "counter" },
  { type: "glass_fridge1p", modelKey: "refrig_vidrio_1p", name: "Refrigerador Vidrio 1 Puerta 19 ft³", priority: 4, category: "Refrigeración", w: 2.25, h: 2.5, heightFt: 6.5, isHotGas: false, placement: "floor" },
  { type: "glass_fridge2p", modelKey: "refrig_vidrio_2p", name: "Refrigerador Vidrio 2 Puertas 49 ft³", priority: 4, category: "Refrigeración", w: 4.5, h: 2.5, heightFt: 6.5, isHotGas: false, placement: "floor" },
  { type: "freezer2p", modelKey: "congelador_2p", name: "Congelador 2 Puertas Inox 43\"", priority: 4, category: "Congeladores", w: 3.58, h: 2.88, heightFt: 6.69, isHotGas: false, placement: "floor" },
  { type: "tortilla_auto", modelKey: "tortilladora_maiz", name: "Tortilladora Automática de Maíz (NSF)", priority: 4, category: "Cocción", w: 4.5, h: 2.5, heightFt: 4.8, isHotGas: true, placement: "floor" },
  { type: "tv_ext", modelKey: "tv_48_exterior", name: "TV 48\" Exterior / Menu Box", priority: 4, category: "Exterior / Extras", w: 3.6, h: 0.4, heightFt: 2.1, isHotGas: false, placement: "wall", mountHeightFt: 4.5 },
];

function decodeSharePayload(raw: string): Shared3DPayload | null {
  try {
    const json = decodeURIComponent(escape(atob(raw)));
    return JSON.parse(json) as Shared3DPayload;
  } catch {
    return null;
  }
}

function extractShortShareId(): string | null {
  if (typeof window === "undefined") return null;
  const params = new URLSearchParams(window.location.search);
  const fromQuery = params.get("share") || params.get("s") || params.get("id");
  if (fromQuery) return fromQuery.trim();
  const match = window.location.pathname.match(/\/share\/([^/?#]+)/i);
  return match ? decodeURIComponent(match[1]) : null;
}

function normalizeSharedRecord(record: Shared3DQuoteRecord): Shared3DPayload {
  return {
    clientName: record.client_name || "Cliente",
    length: record.length_ft || 16,
    trailerType: record.trailer_type === "snow_cone" ? "snow_cone" : "kitchen",
    windows: Array.isArray(record.windows) ? (record.windows as WindowPlacement[]) : [],
    items: Array.isArray(record.items)
      ? (record.items as Shared3DPayload["items"])
      : [],
  };
}

function getSinkClearanceFt(rule: SinkRuleRegion): number {
  return rule === "ca_wa_24" ? 2.0 : 1.5;
}

function createSinkItem(trailerLength: number, inches: 63 | 74 | 92): Equipment {
  const type = inches === 63 ? "sink63" : inches === 74 ? "sink74" : "sink92";
  const sinkTemplate = CATALOG.find((c) => c.type === type)!;
  const centeredY = Number(((TRAILER_WIDTH - sinkTemplate.w) / 2).toFixed(2));
  return {
    ...sinkTemplate,
    id: "default-sink",
    w: sinkTemplate.h,
    h: sinkTemplate.w,
    x: Number((trailerLength - sinkTemplate.h).toFixed(2)),
    y: centeredY,
    rotation: 90,
  };
}

function createDefaultMinisplit(trailerLength: number): Equipment {
  const acTemplate = CATALOG.find((c) => c.type === "minisplit")!;
  const centeredY = Number(((TRAILER_WIDTH - acTemplate.w) / 2).toFixed(2));
  return {
    ...acTemplate,
    id: "default-minisplit",
    w: acTemplate.h,
    h: acTemplate.w,
    x: Number((trailerLength - acTemplate.h).toFixed(2)),
    y: centeredY,
    rotation: 90,
    mountHeightFt: 6.3,
  };
}

function createDefaultAcCondenser(trailerLength: number): Equipment {
  const tpl = CATALOG.find((c) => c.type === "ac_condenser")!;
  const centeredY = Number(((TRAILER_WIDTH - tpl.h) / 2).toFixed(2));
  return {
    ...tpl,
    id: "default-ac-condenser",
    x: Number((-tpl.w - 0.14).toFixed(2)),
    y: centeredY,
    rotation: 90,
  };
}

function createDefaultTongueItems(trailerType: TrailerType): Equipment[] {
  const gen = CATALOG.find((c) => c.type === "gen_12kw")!;
  if (trailerType === "snow_cone") {
    return [{ ...gen, id: "default-gen-12kw", x: 0.65, y: 4.4, rotation: 0 }];
  }
  const tank = CATALOG.find((c) => c.type === "lp_tank")!;
  return [
    { ...tank, id: "default-lp-tank", x: 0.85, y: 2.1, rotation: 0 },
    { ...gen, id: "default-gen-12kw", x: 0.65, y: 4.4, rotation: 0 },
  ];
}

function createInitialItems(trailerLength: number, trailerType: TrailerType): Equipment[] {
  return [
    createSinkItem(trailerLength, 92),
    createDefaultMinisplit(trailerLength),
    createDefaultAcCondenser(trailerLength),
    ...createDefaultTongueItems(trailerType),
  ];
}

function normalizeWindow(win: WindowPlacement): Required<WindowPlacement> {
  return {
    id: win.id ?? "win-default",
    offsetFt: win.offsetFt,
    widthFt: win.widthFt,
    heightFt: win.heightFt ?? DEFAULT_WINDOW_HEIGHT_FT,
    sillHeightFt: win.sillHeightFt ?? DEFAULT_WINDOW_SILL_FT,
  };
}

function snap(value: number, step: number) {
  return Math.round(value / step) * step;
}

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}

function autoWallRotation(cx: number, cy: number, length: number) {
  const inMiddleBand = cy > 2.4 && cy < TRAILER_WIDTH - 2.4;
  if (inMiddleBand) {
    if (cx < 2.2) return 270;
    if (length - cx < 2.2) return 90;
  }
  return cy < TRAILER_WIDTH / 2 ? 0 : 180;
}

function overlaps(
  a: { x: number; y: number; w: number; h: number },
  b: { x: number; y: number; w: number; h: number },
  margin = 0,
) {
  return (
    a.x < b.x + b.w + margin - 0.015 &&
    a.x + a.w + margin > b.x + 0.015 &&
    a.y < b.y + b.h + margin - 0.015 &&
    a.y + a.h + margin > b.y + 0.015
  );
}

function canPlace(
  candidate: {
    x: number;
    y: number;
    w: number;
    h: number;
    placement: Placement;
    category?: string;
    type?: string;
    isHotGas?: boolean;
  },
  existing: Equipment[],
  sinkRule: SinkRuleRegion,
  ignoreId?: string,
) {
  const others = existing.filter((item) => item.id !== ignoreId);
  if (candidate.placement === "exterior") {
    return !others.some((o) => o.placement === "exterior" && overlaps(candidate, o, 0.2));
  }
  if (candidate.placement === "wall") return true;

  const sinkClearance = getSinkClearanceFt(sinkRule);
  const hitsSink = candidate.type?.startsWith("sink")
    ? others.some(
        (o) =>
          o.placement !== "wall" &&
          o.placement !== "exterior" &&
          overlaps(candidate, o, sinkClearance),
      )
    : others.some((o) => o.type?.startsWith("sink") && overlaps(candidate, o, sinkClearance));
  if (hitsSink) return false;

  if (candidate.placement === "counter") {
    const collidingBase = others.find((i) => i.placement === "base" && overlaps(candidate, i, -0.02));
    if (collidingBase) {
      const fitsOnBase =
        candidate.x >= collidingBase.x - 0.05 &&
        candidate.x + candidate.w <= collidingBase.x + collidingBase.w + 0.05 &&
        candidate.y >= collidingBase.y - 0.05 &&
        candidate.y + candidate.h <= collidingBase.y + collidingBase.h + 0.05;
      if (!fitsOnBase) return false;
    }
    return !others.some(
      (i) => i.placement !== "base" && i.placement !== "wall" && i.placement !== "exterior" && overlaps(candidate, i, -0.02),
    );
  }

  return !others.some((i) => i.placement !== "wall" && i.placement !== "exterior" && overlaps(candidate, i, -0.02));
}

function findNextInteriorSlot(
  template: CatalogItem,
  existing: Equipment[],
  length: number,
  sinkRule: SinkRuleRegion,
  minStartX = 0,
): { x: number; y: number; w: number; h: number; rotation: number } {
  const w = Math.min(template.w, length);
  const h = Math.min(template.h, TRAILER_WIDTH);
  const startLimit = clamp(minStartX, 0, Math.max(0, length - w));

  const candidateXs = new Set<number>([Number(startLimit.toFixed(2))]);
  for (const item of existing) {
    if (item.placement === "wall" || item.placement === "exterior") continue;
    const rightEdge = Number((item.x + item.w).toFixed(2));
    if (rightEdge >= startLimit && rightEdge <= length - w + 0.001) {
      candidateXs.add(rightEdge);
    }
  }
  for (let x = startLimit; x <= length - w + 0.001; x = Number((x + 0.25).toFixed(2))) {
    candidateXs.add(x);
  }
  const sortedXs = Array.from(candidateXs).sort((a, b) => a - b);

  for (const x of sortedXs) {
    if (canPlace({ ...template, x, y: 0, w, h }, existing, sinkRule)) {
      return { x, y: 0, w, h, rotation: 0 };
    }
  }
  const bottomY = Number((TRAILER_WIDTH - h).toFixed(2));
  for (const x of sortedXs) {
    if (canPlace({ ...template, x, y: bottomY, w, h }, existing, sinkRule)) {
      return { x, y: bottomY, w, h, rotation: 180 };
    }
  }
  return { x: startLimit, y: 0, w, h, rotation: 0 };
}

function alignRowToAisle(list: Equipment[]): Equipment[] {
  const isInterior = (i: Equipment) =>
    i.placement !== "wall" && i.placement !== "exterior" && !i.type.startsWith("sink");

  const topRow = list.filter((i) => isInterior(i) && i.y + i.h / 2 < TRAILER_WIDTH / 2);
  const bottomRow = list.filter((i) => isInterior(i) && i.y + i.h / 2 >= TRAILER_WIDTH / 2);

  const maxTopH = topRow.length ? Math.min(3.4, Math.max(...topRow.map((i) => i.h))) : 0;
  const maxBottomH = bottomRow.length
    ? Math.min(3.2, Math.max(...bottomRow.map((i) => i.h)))
    : 0;

  const aligned = list.map((item) => {
    if (!isInterior(item)) return item;

    const isTop = item.y + item.h / 2 < TRAILER_WIDTH / 2;
    if (isTop) {
      const targetY = clamp(
        Number((maxTopH - item.h).toFixed(2)),
        0,
        Math.max(0, TRAILER_WIDTH - item.h - 2.2),
      );
      return { ...item, y: targetY, rotation: 0 };
    }

    const wallBottomY = Number((TRAILER_WIDTH - item.h).toFixed(2));
    const targetY = clamp(
      Number((TRAILER_WIDTH - maxBottomH).toFixed(2)),
      TRAILER_WIDTH * 0.5,
      wallBottomY,
    );
    return { ...item, y: targetY, rotation: 180 };
  });

  return aligned.map((candidate, idx) => {
    const orig = list[idx];
    const collides = aligned.some(
      (other, oIdx) =>
        oIdx !== idx &&
        isInterior(other) &&
        overlaps(candidate, other, -0.02),
    );
    return collides ? orig : candidate;
  });
}

function frontIndicator(rotation: number) {
  const deg = ((rotation % 360) + 360) % 360;
  if (deg === 0) return "bottom-0 left-2 right-2 h-1";
  if (deg === 90) return "left-0 top-2 bottom-2 w-1";
  if (deg === 180) return "top-0 left-2 right-2 h-1";
  return "right-0 top-2 bottom-2 w-1";
}

export function TrailerPlanner() {
  const legacyShared3D = useMemo<Shared3DPayload | null>(() => {
    if (typeof window === "undefined") return null;
    const param = new URLSearchParams(window.location.search).get("share3d");
    return param ? decodeSharePayload(param) : null;
  }, []);

  const [remoteShared3D, setRemoteShared3D] = useState<Shared3DPayload | null>(null);
  const [loadingShared3D, setLoadingShared3D] = useState<boolean>(() => Boolean(extractShortShareId()));
  const [shared3DError, setShared3DError] = useState<string | null>(null);
  const [isSavingShare3D, setIsSavingShare3D] = useState<boolean>(false);

  const [lang, setLang] = useState<Lang>("es");
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [savedQuotes, setSavedQuotes] = useState<SavedQuoteRecord[]>([]);
  const [showSavedModal, setShowSavedModal] = useState<boolean>(false);
  const [showProductionPlan, setShowProductionPlan] = useState<boolean>(false);
  const [showAdminPricing, setShowAdminPricing] = useState<boolean>(false);
  const [pricingOverrides, setPricingOverrides] = useState<Record<string, number>>({});
  const [customExtras, setCustomExtras] = useState<SelectedExtraLine[]>([]);
  const [isSavingQuote, setIsSavingQuote] = useState<boolean>(false);
  const [savedQuoteOk, setSavedQuoteOk] = useState<boolean>(false);

  const [step, setStep] = useState<QuoteStep>(1);
  const [step5View, setStep5View] = useState<"pdf" | "3d">("pdf");
  const [stateCode, setStateCode] = useState<string>("TX");
  const [trailerType, setTrailerType] = useState<TrailerType>("kitchen");
  const [length, setLength] = useState<number>(16);
  const [sinkInches, setSinkInches] = useState<63 | 74 | 92>(92);
  const [snapStep] = useState<number>(0.5);
  const [promo, setPromo] = useState<PromoId>("none");
  const [sellerDiscountUsd, setSellerDiscountUsd] = useState<number>(0);
  const [hiddenCostUsd, setHiddenCostUsd] = useState<number>(0);
  const [miles, setMiles] = useState<number>(0);
  const [paymentMode, setPaymentMode] = useState<PaymentMode>("cash");
  const [customDownPayment, setCustomDownPayment] = useState<number | undefined>(undefined);
  const [clientName, setClientName] = useState<string>("");
  const [clientPhone, setClientPhone] = useState<string>("");
  const [showRent2OwnModal, setShowRent2OwnModal] = useState<boolean>(false);
  const [share3DUrl, setShare3DUrl] = useState<string | null>(null);
  const [copiedShare3D, setCopiedShare3D] = useState<boolean>(false);

  const [emergencyWindow, setEmergencyWindow] = useState<EmergencyWindowPlacement>({
    enabled: false,
    wall: "back",
    offsetFt: 6.0,
    widthFt: 2.0,
    heightFt: 3.0,
    sillHeightFt: 3.5,
  });

  const t = COPY[lang];
  const isLight = theme === "light";

  const [porch] = useState<PorchConfig>({
    enabled: false,
    depthFt: 4.0,
    dividerDoorOffsetFt: 2.75,
    dividerDoorWidthFt: 3.0,
    accessWall: "bottom",
    accessDoorOffsetFt: 0.5,
    accessDoorWidthFt: 3.0,
    hasWindow: false,
  });

  const [items, setItems] = useState<Equipment[]>(() => createInitialItems(16, "kitchen"));
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [view3D, setView3D] = useState<boolean>(false);
  const [door] = useState<DoorPlacement>({ wall: "left", offsetFt: 2.75, widthFt: 3.0 });
  const [windows, setWindows] = useState<WindowPlacement[]>([
    { id: "win-1", offsetFt: 5.5, widthFt: 4.0, heightFt: DEFAULT_WINDOW_HEIGHT_FT, sillHeightFt: DEFAULT_WINDOW_SILL_FT },
  ]);
  const [selectedWindowId, setSelectedWindowId] = useState<string>("win-1");
  const boardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setEmergencyWindow((prev) => ({
      ...prev,
      enabled: stateCode === "CA",
    }));
  }, [stateCode]);

  useEffect(() => {
    listSavedQuotes().then(setSavedQuotes).catch(() => {});
  }, []);

  useEffect(() => {
    fetchPricingOverrides().then(setPricingOverrides).catch(() => {});
  }, []);

  useEffect(() => {
    const shareId = extractShortShareId();
    if (!shareId) return;

    let cancelled = false;
    setLoadingShared3D(true);
    setShared3DError(null);

    loadShared3DQuote(shareId)
      .then((record) => {
        if (cancelled) return;
        if (!record) {
          setShared3DError("No se encontró la cotización 3D compartida.");
          return;
        }
        setRemoteShared3D(normalizeSharedRecord(record));
      })
      .catch((err) => {
        if (cancelled) return;
        setShared3DError(
          err instanceof Error ? err.message : "No se pudo cargar la vista 3D compartida.",
        );
      })
      .finally(() => {
        if (!cancelled) setLoadingShared3D(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const tvWallItems = useMemo(
    () => items.filter((i) => i.type === "tv_ext" && i.placement === "wall"),
    [items],
  );

  const userEquipment = useMemo(
    () =>
      items.filter(
        (i) =>
          !i.id.startsWith("default-") &&
          !i.type.startsWith("sink") &&
          i.type !== "minisplit",
      ),
    [items],
  );

  const equipmentCounts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const item of userEquipment) {
      map[item.modelKey] = (map[item.modelKey] ?? 0) + 1;
    }
    return map;
  }, [userEquipment]);

  const hasGasEquipment = useMemo(
    () => userEquipment.some((i) => i.isHotGas) || trailerType === "kitchen",
    [userEquipment, trailerType],
  );

  const quote = useMemo(
    () =>
      calculateKappaQuote({
        stateCode,
        trailerKind: trailerType,
        lengthFt: length,
        sinkInches,
        equipmentModelKeys: userEquipment.map((i) => i.modelKey),
        hasGasEquipment,
        promo,
        sellerDiscountUsd,
        hiddenCostUsd,
        miles,
        paymentMode,
        customDownPaymentUsd: customDownPayment,
      }),
    [
      stateCode,
      trailerType,
      length,
      sinkInches,
      userEquipment,
      hasGasEquipment,
      promo,
      sellerDiscountUsd,
      hiddenCostUsd,
      miles,
      paymentMode,
      customDownPayment,
    ],
  );

  useEffect(() => {
    if (!quote.rent2OwnEligible && paymentMode === "rent2own") {
      setPaymentMode("cash");
    }
  }, [quote.rent2OwnEligible, paymentMode]);

  const pdfLineItems = useMemo<QuoteLineItem[]>(() => {
    const isCaOrWaBadgeState = stateCode === "CA" || stateCode === "WA";
    const trailerOverride = pricingOverrides[`trailer_${length}_cash`];
    const badgeOverride = pricingOverrides["ca_badge_usd"];
    const fireOverride = pricingOverrides["fire_supp_usd"];

    const lines: QuoteLineItem[] = [
      {
        qty: 1,
        name: `8.5 x ${length}' Enclosed Kitchen Ready (${trailerType === "snow_cone" ? "Snowcone" : "Estándar"})`,
        unitUsd:
          typeof trailerOverride === "number"
            ? trailerOverride + hiddenCostUsd
            : quote.cashTrailerBase - quote.snowconeDiscount + hiddenCostUsd,
      },
    ];
    if (quote.fireSuppressionCash > 0 && !isCaOrWaBadgeState) {
      lines.push({
        qty: 1,
        name: "Sistema Contra Incendios",
        unitUsd: typeof fireOverride === "number" ? fireOverride : quote.fireSuppressionCash,
      });
    }
    if (quote.caWaBadgeCash > 0) {
      lines.push({
        qty: 1,
        name: "Insignia California / WA (HCD)",
        unitUsd: typeof badgeOverride === "number" ? badgeOverride : quote.caWaBadgeCash,
      });
    }

    const grouped = new Map<string, { qty: number; name: string; unitUsd: number }>();
    for (const item of userEquipment) {
      const prev = grouped.get(item.modelKey);
      const overridePrice = pricingOverrides[item.modelKey];
      const unitUsd =
        typeof overridePrice === "number" ? overridePrice : (CASH_EQUIPMENT_USD[item.modelKey] ?? 0);
      if (prev) prev.qty += 1;
      else grouped.set(item.modelKey, { qty: 1, name: item.name, unitUsd });
    }
    grouped.forEach((v) => lines.push(v));

    for (const extra of customExtras) {
      if (extra.qty <= 0) continue;
      const overridePrice = pricingOverrides[extra.key];
      lines.push({
        qty: extra.qty,
        name: `${extra.label} (Extra)`,
        unitUsd: typeof overridePrice === "number" ? overridePrice : extra.priceUsd,
      });
    }

    if (quote.promoDiscountCash > 0) {
      lines.push({ qty: 1, name: "Promoción ($2,000 USD Discount)", unitUsd: -quote.promoDiscountCash });
    }
    if (sellerDiscountUsd > 0) {
      lines.push({ qty: 1, name: "Descuento del Vendedor", unitUsd: -sellerDiscountUsd });
    }
    if (quote.freightUsd > 0) {
      lines.push({
        qty: 1,
        name: `Envío / Freight (${miles > 0 ? `${miles} mi · ` : ""}${quote.stateRule.hub})`,
        unitUsd: quote.freightUsd,
      });
    }
    return lines;
  }, [
    length,
    trailerType,
    stateCode,
    quote,
    hiddenCostUsd,
    userEquipment,
    customExtras,
    sellerDiscountUsd,
    pricingOverrides,
    miles,
  ]);

  const effectiveTotalCash = useMemo(() => {
    const sum = pdfLineItems.reduce((acc, li) => acc + li.unitUsd * li.qty, 0);
    return Math.max(0, Number(sum.toFixed(2)));
  }, [pdfLineItems]);

  const quoteForDisplay = useMemo(
    () => ({
      ...quote,
      totalCash: effectiveTotalCash,
    }),
    [quote, effectiveTotalCash],
  );

  const hoodZones = useMemo(() => {
    const zones: { side: "back" | "front"; x: number; w: number; d: number }[] = [];
    const backHot = items.filter((i) => i.isHotGas && i.placement !== "exterior" && i.y + i.h / 2 < TRAILER_WIDTH / 2);
    if (backHot.length) {
      const minX = Math.min(...backHot.map((i) => i.x));
      const maxX = Math.max(...backHot.map((i) => i.x + i.w));
      const start = Math.max(0, minX - HOOD_OVERHANG_FT);
      const end = Math.min(length, maxX + HOOD_OVERHANG_FT);
      zones.push({ side: "back", x: start, w: Math.max(0.5, end - start), d: 3 });
    }
    return zones;
  }, [items, length]);

  const activeShared3D = remoteShared3D ?? legacyShared3D;

  if (loadingShared3D) {
    return (
      <div className="flex h-screen items-center justify-center bg-[#0a0b0e] text-sm text-zinc-300">
        Cargando vista 3D del cliente...
      </div>
    );
  }

  if (shared3DError && !activeShared3D) {
    return (
      <div className="flex h-screen flex-col items-center justify-center gap-3 bg-[#0a0b0e] p-6 text-center text-zinc-100">
        <p className="text-base font-bold text-red-400">{shared3DError}</p>
        <a
          href={window.location.pathname}
          className="rounded-full bg-white px-4 py-2 text-xs font-extrabold text-black"
        >
          Abrir configurador
        </a>
      </div>
    );
  }

  if (activeShared3D) {
    const hydratedItems: Equipment[] = activeShared3D.items
      .map((raw, idx) => {
        const tpl = CATALOG.find((c) => c.type === raw.type);
        if (!tpl) return null;
        return { ...tpl, id: `shared-${idx}`, x: raw.x, y: raw.y, w: raw.w, h: raw.h, rotation: raw.rotation };
      })
      .filter((x): x is Equipment => Boolean(x));

    const summaryMap = new Map<string, { name: string; category: string; qty: number }>();
    for (const eq of hydratedItems) {
      if (eq.type.startsWith("sink") || eq.type === "minisplit" || eq.type === "lp_tank" || eq.type === "gen_12kw") {
        continue;
      }
      const prev = summaryMap.get(eq.modelKey);
      if (prev) prev.qty += 1;
      else summaryMap.set(eq.modelKey, { name: eq.name, category: eq.category, qty: 1 });
    }
    const summaryList = Array.from(summaryMap.values());
    const sharedWin = activeShared3D.windows[0]
      ? normalizeWindow(activeShared3D.windows[0])
      : { id: "win-1", offsetFt: 5.5, widthFt: 4, heightFt: DEFAULT_WINDOW_HEIGHT_FT, sillHeightFt: DEFAULT_WINDOW_SILL_FT };
    const sharedIsCalifornia =
      activeShared3D.clientName.toUpperCase().includes("CALIFORNIA") ||
      activeShared3D.clientName.toUpperCase().includes("CA");

    return (
      <div className="flex min-h-screen flex-col overflow-x-hidden bg-[#0a0b0e] text-zinc-100 lg:h-screen lg:overflow-hidden">
        <header className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-zinc-800 bg-[#0f1013] px-4 py-3 sm:px-6">
          <div>
            <p className="text-[10px] font-bold tracking-[0.2em] text-zinc-400">KAPPA FOOD TRAILERS</p>
            <h1 className="text-base font-extrabold text-white">
              {activeShared3D.length}ft Enclosed Kitchen Ready
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="text-zinc-400">
              Para: <strong className="text-white">{activeShared3D.clientName || "Cliente"}</strong>
            </span>
            <span className="rounded-full bg-white px-3 py-1 text-[10px] font-black text-black">
              SOLO VISTA 3D
            </span>
          </div>
        </header>

        <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-[1fr_340px] lg:overflow-hidden">
          <main className="relative h-[640px] w-full shrink-0 p-3 sm:h-[680px] sm:p-4 lg:h-full lg:overflow-hidden">
            <TrailerViewer3D
              items={hydratedItems}
              length={activeShared3D.length}
              door={door}
              porch={porch}
              windows={activeShared3D.windows}
              tvItems={hydratedItems.filter((i) => i.type === "tv_ext" && i.placement === "wall")}
              selectedWindowId={sharedWin.id}
              servingWindow={sharedWin}
              isCalifornia={sharedIsCalifornia}
            />
          </main>

          <aside className="flex flex-col border-t border-zinc-800 bg-[#0f1013] p-4 sm:p-5 lg:h-full lg:overflow-y-auto lg:border-l lg:border-t-0">
            <p className="text-[10px] font-bold tracking-[0.2em] text-zinc-400">RESUMEN DEL EQUIPO</p>
            <h2 className="mt-0.5 text-sm font-extrabold text-white">
              {activeShared3D.length}ft Enclosed Kitchen Ready
            </h2>
            <div className="mt-4 flex-1 space-y-2 overflow-y-auto">
              {summaryList.map((row) => (
                <div
                  key={row.name}
                  className="flex items-center justify-between rounded-xl border border-zinc-800 bg-zinc-900/70 px-3 py-2.5"
                >
                  <div>
                    <div className="text-xs font-bold text-white">{row.name}</div>
                    <div className="text-[10px] uppercase tracking-wider text-zinc-400">{row.category}</div>
                  </div>
                  <span className="text-xs font-extrabold text-zinc-300">×{row.qty}</span>
                </div>
              ))}
            </div>
            <div className="mt-4 flex items-center justify-between border-t border-zinc-800 pt-3 text-xs">
              <span className="tracking-widest text-zinc-400">TOTAL PIEZAS</span>
              <span className="font-black text-white">
                {summaryList.reduce((acc, r) => acc + r.qty, 0)}
              </span>
            </div>
          </aside>
        </div>
      </div>
    );
  }

  const sinkRule: SinkRuleRegion = stateCode === "CA" || stateCode === "WA" ? "ca_wa_24" : "rest_us_18";
  const selected = items.find((i) => i.id === selectedId) ?? null;
  const activeWindowRaw = windows.find((w) => w.id === selectedWindowId) ?? windows[0] ?? null;
  const activeWindow = activeWindowRaw ? normalizeWindow(activeWindowRaw) : null;

  async function handleSaveQuote() {
    if (isSavingQuote) return;
    setIsSavingQuote(true);
    try {
      const rec = await saveQuoteRecord({
        client_name: clientName.trim() || `${length}ft ${quote.stateRule.name}`,
        client_phone: clientPhone.trim(),
        state_code: stateCode,
        trailer_type: trailerType,
        length_ft: length,
        sink_inches: sinkInches,
        payment_mode: paymentMode,
        total_cash: effectiveTotalCash,
        payload: {
          stateCode,
          trailerType,
          length,
          sinkInches,
          promo,
          sellerDiscountUsd,
          hiddenCostUsd,
          miles,
          paymentMode,
          customDownPayment,
          clientName,
          clientPhone,
          windows,
          items,
          customExtras,
        } as SavedQuoteRecord["payload"],
      });
      setSavedQuotes((prev) => [rec, ...prev.filter((q) => q.id !== rec.id)]);
      setSavedQuoteOk(true);
      setTimeout(() => setSavedQuoteOk(false), 2500);
    } finally {
      setIsSavingQuote(false);
    }
  }

  function handleLoadQuote(rec: SavedQuoteRecord) {
    const p = rec.payload as SavedQuoteRecord["payload"] & { customExtras?: SelectedExtraLine[] };
    setStateCode(p.stateCode || rec.state_code);
    setTrailerType(p.trailerType || rec.trailer_type);
    setLength(p.length || rec.length_ft);
    setSinkInches(p.sinkInches || (rec.sink_inches as 63 | 74 | 92));
    setPromo((p.promo as PromoId) || "none");
    setSellerDiscountUsd(p.sellerDiscountUsd || 0);
    setHiddenCostUsd(p.hiddenCostUsd || 0);
    setMiles(p.miles || 0);
    setPaymentMode(p.paymentMode || rec.payment_mode);
    setCustomDownPayment(p.customDownPayment);
    setClientName(p.clientName || rec.client_name);
    setClientPhone(p.clientPhone || rec.client_phone || "");
    setCustomExtras(Array.isArray(p.customExtras) ? p.customExtras : []);
    if (Array.isArray(p.windows) && p.windows.length) setWindows(p.windows as WindowPlacement[]);
    if (Array.isArray(p.items) && p.items.length) setItems(p.items as Equipment[]);
    setShare3DUrl(null);
    setShowSavedModal(false);
    setStep(5);
    setStep5View("pdf");
  }

  function handleResetQuote() {
    if (!window.confirm(t.resetConfirm)) return;
    setStep(1);
    setStep5View("pdf");
    setStateCode("TX");
    setTrailerType("kitchen");
    setLength(16);
    setSinkInches(92);
    setPromo("none");
    setSellerDiscountUsd(0);
    setHiddenCostUsd(0);
    setMiles(0);
    setPaymentMode("cash");
    setCustomDownPayment(undefined);
    setClientName("");
    setClientPhone("");
    setCustomExtras([]);
    setShare3DUrl(null);
    setSelectedId(null);
    setItems(createInitialItems(16, "kitchen"));
  }

  async function handleGenerateShare3D() {
    if (isSavingShare3D) return;
    setIsSavingShare3D(true);
    setShared3DError(null);
    try {
      const id = await saveShared3DQuote({
        client_name: clientName || "Cliente",
        length_ft: length,
        trailer_type: trailerType,
        windows,
        items: items.map((i) => ({
          type: i.type,
          x: i.x,
          y: i.y,
          w: i.w,
          h: i.h,
          rotation: i.rotation,
        })),
      });
      setShare3DUrl(buildShared3DUrl(id));
      setCopiedShare3D(false);
    } catch (err) {
      setShared3DError(
        err instanceof Error ? err.message : "No se pudo guardar el enlace 3D en Supabase.",
      );
    } finally {
      setIsSavingShare3D(false);
    }
  }

  function handleCopyShare3D() {
    if (!share3DUrl) return;
    navigator.clipboard.writeText(share3DUrl);
    setCopiedShare3D(true);
    setTimeout(() => setCopiedShare3D(false), 2500);
  }

  function handleSelectLength(newLength: number) {
    setLength(newLength);
    setWindows((prev) =>
      prev.map((w) => {
        const norm = normalizeWindow(w);
        const clampedW = Math.min(norm.widthFt, newLength);
        return { ...norm, widthFt: clampedW, offsetFt: clamp(norm.offsetFt, 0, Math.max(0, newLength - clampedW)) };
      }),
    );
    setEmergencyWindow((prev) => {
      if (prev.wall === "right") return prev;
      return {
        ...prev,
        offsetFt: clamp(prev.offsetFt, 0.5, Math.max(0.5, newLength - prev.widthFt - 0.5)),
      };
    });
    setItems((prev) =>
      prev.map((item) => {
        if (item.type === "ac_condenser") {
          const centeredY = Number(((TRAILER_WIDTH - item.h) / 2).toFixed(2));
          return { ...item, x: Number((-item.w - 0.14).toFixed(2)), y: centeredY, rotation: 90 };
        }
        if (item.placement === "exterior") return item;
        if ((item.id === "default-sink" || item.id === "default-minisplit") && item.rotation === 90) {
          return { ...item, x: Number((newLength - item.w).toFixed(2)) };
        }
        return { ...item, x: clamp(item.x, 0, Math.max(0, newLength - item.w)) };
      }),
    );
  }

  function handleSelectKind(nextKind: TrailerType) {
    setTrailerType(nextKind);
    setItems((prev) => [
      ...prev.filter((i) => !i.id.startsWith("default-lp") && !i.id.startsWith("default-gen")),
      ...createDefaultTongueItems(nextKind),
    ]);
  }

  function handleSelectSink(inches: 63 | 74 | 92) {
    setSinkInches(inches);
    setItems((prev) => [...prev.filter((i) => i.id !== "default-sink"), createSinkItem(length, inches)]);
  }

  function handleAddExtraWindow() {
    const winW = Math.min(3.5, Math.max(2.0, length * 0.25));
    const sorted = [...windows]
      .map(normalizeWindow)
      .sort((a, b) => a.offsetFt - b.offsetFt);

    let bestOffset = 0.5;
    let cursor = 0.5;
    let found = false;

    for (const w of sorted) {
      if (w.offsetFt - cursor >= winW + 0.5) {
        bestOffset = cursor;
        found = true;
        break;
      }
      cursor = Math.max(cursor, w.offsetFt + w.widthFt + 0.5);
    }

    if (!found && length - cursor >= winW + 0.5) {
      bestOffset = cursor;
      found = true;
    }

    if (!found) {
      bestOffset = clamp(Number((length - winW - 0.5).toFixed(2)), 0.5, Math.max(0.5, length - winW));
    }

    const id = `win-${Date.now()}`;
    const nextWin: WindowPlacement = {
      id,
      offsetFt: Number(snap(bestOffset, 0.5).toFixed(2)),
      widthFt: Number(snap(winW, 0.5).toFixed(2)),
      heightFt: DEFAULT_WINDOW_HEIGHT_FT,
      sillHeightFt: DEFAULT_WINDOW_SILL_FT,
    };

    setWindows((prev) => [...prev, nextWin]);
    setSelectedWindowId(id);
  }

  function handleRemoveWindow(windowId: string) {
    setWindows((prev) => {
      if (prev.length <= 1) return prev;
      const filtered = prev.filter((w) => (w.id ?? "win-default") !== windowId);
      const nextSelected = filtered[0]?.id ?? "win-1";
      setSelectedWindowId(nextSelected);
      return filtered;
    });
  }

  function addEquipmentByModelKey(modelKey: string) {
    const template = CATALOG.find((c) => c.modelKey === modelKey);
    if (!template) return;
    const id = `${template.type}-${Date.now()}-${Math.round(Math.random() * 999)}`;
    if (template.type === "ac_condenser") {
      const centeredY = Number(((TRAILER_WIDTH - template.h) / 2).toFixed(2));
      setItems((prev) => [
        ...prev,
        {
          ...template,
          id,
          x: Number((-template.w - 0.14).toFixed(2)),
          y: centeredY,
          rotation: 90,
        },
      ]);
      setSelectedId(id);
      return;
    }
    if (template.type === "tv_ext") {
      const w = Math.min(template.w, length);
      setItems((prev) => [
        ...prev,
        { ...template, placement: "wall", x: 1, y: Number((TRAILER_WIDTH - template.h).toFixed(2)), w, h: template.h, rotation: 0, id },
      ]);
      setSelectedId(id);
      return;
    }
    const slot = findNextInteriorSlot(template, items, length, sinkRule, 0);
    setItems((prev) => alignRowToAisle([...prev, { ...template, ...slot, id }]));
    setSelectedId(id);
  }

  function removeEquipmentByModelKey(modelKey: string) {
    setItems((prev) => {
      const idx = [...prev].reverse().findIndex((i) => i.modelKey === modelKey && !i.id.startsWith("default-"));
      if (idx === -1) return prev;
      const realIndex = prev.length - 1 - idx;
      const removed = prev[realIndex];
      if (removed.id === selectedId) setSelectedId(null);
      return alignRowToAisle(prev.filter((_, i) => i !== realIndex));
    });
  }

  function startMove(item: Equipment, event: React.PointerEvent<HTMLDivElement>) {
    event.stopPropagation();
    setSelectedId(item.id);
    const startClientX = event.clientX;
    const startClientY = event.clientY;
    const origX = item.x;
    const origY = item.y;
    const baseTemplate = CATALOG.find((c) => c.type === item.type);
    const baseW = baseTemplate?.w ?? item.w;
    const baseH = baseTemplate?.h ?? item.h;

    function onMove(moveEvent: PointerEvent) {
      const dxFt = (moveEvent.clientX - startClientX) / (CELL * SCALE);
      const dyFt = (moveEvent.clientY - startClientY) / (CELL * SCALE);

      if (item.type === "ac_condenser") {
        const nextY = clamp(
          snap(origY + dyFt, 0.25),
          0.4,
          Math.max(0.4, TRAILER_WIDTH - item.h - 0.4),
        );
        setItems((prev) =>
          prev.map((e) =>
            e.id === item.id
              ? { ...e, x: Number((-e.w - 0.14).toFixed(2)), y: nextY, rotation: 90 }
              : e,
          ),
        );
        return;
      }

      if (item.placement === "exterior") {
        const nextX = clamp(snap(origX + dxFt, 0.25), 0.1, Math.max(0.2, TONGUE_ZONE_FT - item.w));
        const nextY = clamp(snap(origY + dyFt, 0.25), 0.2, Math.max(0.2, TRAILER_WIDTH - item.h));
        setItems((prev) => prev.map((e) => (e.id === item.id ? { ...e, x: nextX, y: nextY } : e)));
        return;
      }

      const rawCenterX = origX + item.w / 2 + dxFt;
      const rawCenterY = origY + item.h / 2 + dyFt;
      const nextRotation = autoWallRotation(rawCenterX, rawCenterY, length);
      const rotated = nextRotation === 90 || nextRotation === 270;
      const nextW = rotated ? baseH : baseW;
      const nextH = rotated ? baseW : baseH;
      let nextX = clamp(snap(rawCenterX - nextW / 2, snapStep), 0, Math.max(0, length - nextW));
      const nextY = clamp(snap(rawCenterY - nextH / 2, snapStep), 0, Math.max(0, TRAILER_WIDTH - nextH));

      setItems((prev) => {
        if (item.placement !== "wall") {
          const targets = prev.filter(
            (o) =>
              o.id !== item.id &&
              o.placement !== "wall" &&
              o.placement !== "exterior" &&
              !o.type.startsWith("sink"),
          );
          for (const t of targets) {
            const sameRow = nextY < t.y + t.h + 0.25 && nextY + nextH > t.y - 0.25;
            if (!sameRow) continue;
            if (Math.abs(nextX - (t.x + t.w)) <= 0.65) {
              nextX = clamp(Number((t.x + t.w).toFixed(2)), 0, Math.max(0, length - nextW));
            } else if (Math.abs(nextX + nextW - t.x) <= 0.65) {
              nextX = clamp(Number((t.x - nextW).toFixed(2)), 0, Math.max(0, length - nextW));
            }
          }
        }
        const candidate: Equipment = { ...item, w: nextW, h: nextH, x: nextX, y: nextY, rotation: nextRotation };
        if (!canPlace(candidate, prev, sinkRule, item.id)) return prev;
        return alignRowToAisle(prev.map((e) => (e.id === item.id ? candidate : e)));
      });
    }

    function onUp() {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    }
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  }

  function startWindowDrag(
    win: Required<WindowPlacement>,
    mode: "move" | "resize-left" | "resize-right",
    event: React.PointerEvent<HTMLDivElement>,
  ) {
    event.stopPropagation();
    setSelectedWindowId(win.id);
    const startX = event.clientX;
    const origOffset = win.offsetFt;
    const origWidth = win.widthFt;

    function onMove(moveEvent: PointerEvent) {
      const dxFt = (moveEvent.clientX - startX) / (CELL * SCALE);
      setWindows((prev) =>
        prev.map((w) => {
          const norm = normalizeWindow(w);
          if (norm.id !== win.id) return w;
          if (mode === "move") {
            const nextOffset = clamp(snap(origOffset + dxFt, 0.5), 0.5, Math.max(0.5, length - norm.widthFt - 0.5));
            return { ...norm, offsetFt: nextOffset };
          }
          if (mode === "resize-right") {
            const nextWidth = clamp(snap(origWidth + dxFt, 0.5), 2.0, Math.max(2.0, length - origOffset - 0.5));
            return { ...norm, widthFt: nextWidth };
          }
          const maxLeftDelta = origWidth - 2.0;
          const clampedDelta = clamp(snap(dxFt, 0.5), -origOffset + 0.5, maxLeftDelta);
          return { ...norm, offsetFt: origOffset + clampedDelta, widthFt: origWidth - clampedDelta };
        }),
      );
    }

    function onUp() {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    }
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  }

  function startEmergencyWindowDrag(event: React.PointerEvent<HTMLDivElement>) {
    event.stopPropagation();
    const startClientX = event.clientX;
    const startClientY = event.clientY;
    const origOffset = emergencyWindow.offsetFt;
    const wall = emergencyWindow.wall;
    const spanMax = wall === "right" ? TRAILER_WIDTH - emergencyWindow.widthFt - 0.5 : length - emergencyWindow.widthFt - 0.5;

    function onMove(moveEvent: PointerEvent) {
      const deltaFt =
        wall === "right"
          ? (moveEvent.clientY - startClientY) / (CELL * SCALE)
          : (moveEvent.clientX - startClientX) / (CELL * SCALE);
      const nextOffset = clamp(snap(origOffset + deltaFt, 0.5), 0.5, Math.max(0.5, spanMax));
      setEmergencyWindow((prev) => ({ ...prev, offsetFt: nextOffset }));
    }

    function onUp() {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    }
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  }

  function setEmergencyWall(wall: EmergencyWindowWall) {
    const spanMax = wall === "right" ? TRAILER_WIDTH - emergencyWindow.widthFt - 0.5 : length - emergencyWindow.widthFt - 0.5;
    setEmergencyWindow((prev) => ({
      ...prev,
      wall,
      offsetFt: clamp(prev.offsetFt, 0.5, Math.max(0.5, spanMax)),
    }));
  }

  function nudgeEmergencyOffset(delta: number) {
    const spanMax =
      emergencyWindow.wall === "right"
        ? TRAILER_WIDTH - emergencyWindow.widthFt - 0.5
        : length - emergencyWindow.widthFt - 0.5;
    setEmergencyWindow((prev) => ({
      ...prev,
      offsetFt: clamp(Number((prev.offsetFt + delta).toFixed(2)), 0.5, Math.max(0.5, spanMax)),
    }));
  }

  function handleShareWhatsApp() {
    const lines = [
      `Hola ${clientName.trim() || ""}! Te comparto tu cotización de *Kappa Food Trailers*:`,
      `• Traila: 8.5 x ${length} ft (${trailerType === "snow_cone" ? "Snowcone" : "Estándar"})`,
      `• Estado: ${quote.stateRule.name}`,
      `• Total Contado: ${formatMoneyUsd(effectiveTotalCash)} USD`,
      paymentMode === "rent2own" && quote.weeklyByTerm
        ? `• Rent2Own: Enganche ${formatMoneyUsd(quote.downPaymentUsd)} | 2y: $${quote.weeklyByTerm.years2}/sem · 3y: $${quote.weeklyByTerm.years3}/sem · 4y: $${quote.weeklyByTerm.years4}/sem`
        : "• Forma de pago: Contado",
      share3DUrl ? `• Vista 3D interactiva: ${share3DUrl}` : "",
      "Asesor: Tony Sanchez · Kappa Food Trailers",
    ].filter(Boolean);

    const text = encodeURIComponent(lines.join("\n"));
    const digits = clientPhone.replace(/\D/g, "");
    const url =
      digits.length >= 10
        ? `https://wa.me/${digits}?text=${text}`
        : `https://api.whatsapp.com/send?text=${text}`;

    const popup = window.open(url, "_blank", "noopener,noreferrer");
    if (!popup) {
      const link = document.createElement("a");
      link.href = url;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      document.body.appendChild(link);
      link.click();
      link.remove();
    }
  }

  const boardPxW = length * CELL;
  const tonguePxW = TONGUE_ZONE_FT * CELL;
  const boardPxH = TRAILER_WIDTH * CELL;

  const pdfDimLeft = 52;
  const fmtFt = (v: number) => Number(v.toFixed(1)).toString();

  const renderEmergencyWindow2D = (interactive: boolean) => {
    if (!emergencyWindow.enabled) return null;
    const isRight = emergencyWindow.wall === "right";
    const style: React.CSSProperties = isRight
      ? {
          right: -6,
          top: emergencyWindow.offsetFt * CELL,
          width: 14,
          height: emergencyWindow.widthFt * CELL,
        }
      : emergencyWindow.wall === "back"
        ? {
            left: emergencyWindow.offsetFt * CELL,
            top: -6,
            width: emergencyWindow.widthFt * CELL,
            height: 14,
          }
        : {
            left: emergencyWindow.offsetFt * CELL,
            bottom: -6,
            width: emergencyWindow.widthFt * CELL,
            height: 14,
          };

    return (
      <div
        onPointerDown={interactive ? startEmergencyWindowDrag : undefined}
        style={style}
        className={`absolute z-30 flex items-center justify-center rounded-[2px] border border-red-200 bg-red-600 text-[8px] font-black text-white shadow ${
          interactive ? "cursor-grab touch-none" : ""
        }`}
        title='Ventana de Emergencia 24"×36" (CA)'
      >
        <span
          style={isRight ? { writingMode: "vertical-rl" } : undefined}
          className="pointer-events-none whitespace-nowrap tracking-wider"
        >
          EXIT 24"
        </span>
      </div>
    );
  };

  const pdfPlan2DSnapshot = (() => {
    const interiorItems = items.filter((i) => i.placement !== "exterior");
    const exteriorItems = items.filter(
      (i) => i.placement === "exterior" && i.type !== "sign_basic",
    );

    const sinkItem = interiorItems.find((i) => i.type.startsWith("sink"));
    const sinkEdgeX = sinkItem ? sinkItem.x : length;

    const sortedInterior = [...interiorItems].sort((a, b) => a.x - b.x);
    const topRuns: { start: number; end: number }[] = [];
    for (const it of sortedInterior) {
      if (it.y > 2.2) continue;
      const last = topRuns[topRuns.length - 1];
      if (last && it.x <= last.end + 0.15) {
        last.end = Math.max(last.end, it.x + it.w);
      } else {
        topRuns.push({ start: it.x, end: it.x + it.w });
      }
    }

    const topGaps: { start: number; end: number }[] = [];
    let cursor = 0;
    for (const run of topRuns) {
      if (run.start - cursor >= 0.6) topGaps.push({ start: cursor, end: run.start });
      cursor = Math.max(cursor, run.end);
    }
    if (sinkEdgeX - cursor >= 0.6) topGaps.push({ start: cursor, end: sinkEdgeX });

    const bottomItems = interiorItems.filter((i) => i.y + i.h >= TRAILER_WIDTH - 2.6);
    const winSorted = [...windows].map(normalizeWindow).sort((a, b) => a.offsetFt - b.offsetFt);
    const bottomGaps: { start: number; end: number }[] = [];
    let bCursor = 0;
    for (const w of winSorted) {
      if (w.offsetFt - bCursor >= 0.6) bottomGaps.push({ start: bCursor, end: w.offsetFt });
      bCursor = Math.max(bCursor, w.offsetFt + w.widthFt);
    }
    if (sinkEdgeX - bCursor >= 0.6) bottomGaps.push({ start: bCursor, end: sinkEdgeX });

    const dimTopBand = 76;
    const dimBottomBand = 56;
    const totalW = pdfDimLeft + boardPxW + tonguePxW + 8;
    const totalH = dimTopBand + boardPxH + dimBottomBand;
    const scale = Math.min(0.42, 360 / totalW);

    return (
      <div
        style={{ width: totalW * scale, height: totalH * scale }}
        className="relative overflow-hidden"
      >
        <div
          style={{
            width: totalW,
            height: totalH,
            transform: `scale(${scale})`,
            transformOrigin: "top left",
          }}
          className="relative"
        >
          <div
            style={{ left: pdfDimLeft, top: 4, width: boardPxW, height: 18 }}
            className="absolute flex items-center"
          >
            <div className="h-2.5 w-[1.5px] bg-slate-800" />
            <div className="h-[1.5px] flex-1 bg-slate-800" />
            <span className="mx-1.5 whitespace-nowrap rounded bg-white px-1 font-mono text-[11px] font-black text-slate-900">
              {length}' ({length * 12}")
            </span>
            <div className="h-[1.5px] flex-1 bg-slate-800" />
            <div className="h-2.5 w-[1.5px] bg-slate-800" />
          </div>

          {topRuns.map((run, idx) => {
            const wFt = run.end - run.start;
            return (
              <div
                key={`trun-${idx}`}
                style={{ left: pdfDimLeft + run.start * CELL, top: 26, width: wFt * CELL, height: 20 }}
                className="absolute flex items-center"
              >
                <div className="h-2.5 w-[1.5px] bg-red-700" />
                <div className="h-[1.5px] flex-1 bg-red-700" />
                <span className="mx-0.5 whitespace-nowrap rounded bg-white px-1 font-mono text-[10px] font-black text-red-700">
                  {fmtFt(wFt)}' ({Math.round(wFt * 12)}")
                </span>
                <div className="h-[1.5px] flex-1 bg-red-700" />
                <div className="h-2.5 w-[1.5px] bg-red-700" />
              </div>
            );
          })}

          {topGaps.map((gap, idx) => {
            const gFt = gap.end - gap.start;
            return (
              <div
                key={`tgap-${idx}`}
                style={{ left: pdfDimLeft + gap.start * CELL, top: 26, width: gFt * CELL, height: 20 }}
                className="absolute flex items-center"
              >
                <div className="h-2.5 w-[1.5px] bg-sky-700" />
                <div className="flex-1 border-t border-dashed border-sky-700" />
                <span className="mx-0.5 whitespace-nowrap rounded bg-white px-1 font-mono text-[9.5px] font-extrabold text-sky-800">
                  {fmtFt(gFt)}' ({Math.round(gFt * 12)}")
                </span>
                <div className="flex-1 border-t border-dashed border-sky-700" />
                <div className="h-2.5 w-[1.5px] bg-sky-700" />
              </div>
            );
          })}

          {hoodZones.map((hz) => (
            <div
              key={`hood-dim-${hz.side}`}
              style={{ left: pdfDimLeft + hz.x * CELL, top: 48, width: hz.w * CELL, height: 20 }}
              className="absolute flex items-center"
            >
              <div className="h-2.5 w-[1.5px] bg-amber-700" />
              <div className="h-[1.5px] flex-1 bg-amber-700" />
              <span className="mx-0.5 whitespace-nowrap rounded border border-amber-500 bg-amber-50 px-1.5 font-mono text-[9.5px] font-black text-amber-900">
                Campana {fmtFt(hz.w)}' ({Math.round(hz.w * 12)}")
              </span>
              <div className="h-[1.5px] flex-1 bg-amber-700" />
              <div className="h-2.5 w-[1.5px] bg-amber-700" />
            </div>
          ))}

          <div
            style={{ left: 8, top: dimTopBand, width: 34, height: boardPxH }}
            className="absolute flex flex-col items-center"
          >
            <div className="h-[2px] w-3.5 bg-slate-700" />
            <div className="w-[2px] flex-1 bg-slate-700" />
            <span
              style={{ writingMode: "vertical-rl", transform: "rotate(180deg)" }}
              className="my-2 whitespace-nowrap rounded bg-white py-1 font-mono text-[13px] font-black text-slate-900"
            >
              {TRAILER_WIDTH}' ({Math.round(TRAILER_WIDTH * 12)}")
            </span>
            <div className="w-[2px] flex-1 bg-slate-700" />
            <div className="h-[2px] w-3.5 bg-slate-700" />
          </div>

          <div
            style={{ left: pdfDimLeft, top: dimTopBand, width: boardPxW + tonguePxW, height: boardPxH }}
            className="absolute flex"
          >
            <div
              style={{
                width: boardPxW,
                height: boardPxH,
                backgroundSize: `${CELL}px ${CELL}px`,
                backgroundImage:
                  "linear-gradient(to right, #e2e8f0 1px, transparent 1px), linear-gradient(to bottom, #e2e8f0 1px, transparent 1px)",
              }}
              className="relative border-[3px] border-slate-700 bg-white"
            >
              {renderEmergencyWindow2D(false)}
              {hoodZones.map((hz) => (
                <div
                  key={hz.side}
                  style={{ left: hz.x * CELL, top: 0, width: hz.w * CELL, height: hz.d * CELL }}
                  className="pointer-events-none absolute border-2 border-dashed border-amber-500 bg-amber-300/15"
                />
              ))}
              {windows.map((win) => {
                const norm = normalizeWindow(win);
                return (
                  <div
                    key={norm.id}
                    style={{
                      left: norm.offsetFt * CELL,
                      bottom: 0,
                      width: norm.widthFt * CELL,
                      height: SERVING_COUNTER_DEPTH_FT * CELL,
                    }}
                    className="absolute flex items-center justify-center border-2 border-amber-600 bg-amber-100/70"
                  >
                    <span className="font-mono text-[10px] font-extrabold text-amber-900">
                      Barra {fmtFt(norm.widthFt)}'×1.5'
                    </span>
                  </div>
                );
              })}
              {interiorItems.map((item) => (
                <div
                  key={item.id}
                  style={{ left: item.x * CELL, top: item.y * CELL, width: item.w * CELL, height: item.h * CELL }}
                  className="absolute flex flex-col items-center justify-center overflow-hidden border-2 border-slate-800 bg-slate-100 p-1 text-center"
                >
                  <span className="text-[10px] font-bold leading-tight text-slate-900">{item.name}</span>
                  <span className="mt-0.5 font-mono text-[10px] font-black leading-none text-red-700">
                    {Math.round(item.w * 12)}"×{Math.round(item.h * 12)}"
                  </span>
                </div>
              ))}
            </div>

            <div style={{ width: tonguePxW, height: boardPxH }} className="relative">
              <svg
                width={tonguePxW}
                height={boardPxH}
                viewBox={`0 0 ${tonguePxW} ${boardPxH}`}
                className="pointer-events-none absolute inset-0"
              >
                <line x1={0} y1={boardPxH * 0.18} x2={tonguePxW - 18} y2={boardPxH * 0.5} stroke="#475569" strokeWidth={10} strokeLinecap="round" />
                <line x1={0} y1={boardPxH * 0.82} x2={tonguePxW - 18} y2={boardPxH * 0.5} stroke="#475569" strokeWidth={10} strokeLinecap="round" />
                <line x1={18} y1={boardPxH * 0.5} x2={tonguePxW - 8} y2={boardPxH * 0.5} stroke="#334155" strokeWidth={8} />
                <rect x={tonguePxW - 22} y={boardPxH * 0.5 - 9} width={20} height={18} rx={3} fill="#64748b" stroke="#94a3b8" strokeWidth={1.5} />
                <circle cx={tonguePxW - 9} cy={boardPxH * 0.5} r={4} fill="#0f172a" stroke="#cbd5e1" strokeWidth={1.2} />
                <rect x={12} y={boardPxH * 0.2} width={tonguePxW - 44} height={boardPxH * 0.6} rx={4} fill="#161d29" stroke="#475569" strokeWidth={2} />
              </svg>

              {exteriorItems
                .filter((i) => i.type === "ac_condenser")
                .map((item) => (
                  <div
                    key={item.id}
                    style={{
                      left: -item.h * CELL - 4,
                      top: item.y * CELL,
                      width: item.h * CELL,
                      height: item.w * CELL,
                    }}
                    className="absolute flex items-center justify-center rounded-[2px] border border-slate-700 bg-slate-200 px-0.5 text-center font-mono text-[7.5px] font-black text-slate-900 [writing-mode:vertical-rl]"
                  >
                    A/C COND
                  </div>
                ))}

              {exteriorItems
                .filter((item) => item.type !== "ac_condenser")
                .map((item) => {
                  const isLp = item.type === "lp_tank";
                  const isGen = item.type === "gen_12kw";
                  return (
                    <div
                      key={item.id}
                      style={{ left: item.x * CELL, top: item.y * CELL, width: item.w * CELL, height: item.h * CELL }}
                      className="absolute flex flex-col items-center justify-center rounded-[3px] border-2 border-slate-700 bg-slate-900/95 p-1 text-center"
                    >
                      {isLp ? (
                        <div className="flex flex-col items-center justify-center">
                          <div className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-slate-300 bg-slate-200">
                            <div className="h-2.5 w-2.5 rounded-full bg-slate-800" />
                          </div>
                          <span className="mt-0.5 font-mono text-[8px] font-black text-amber-300">LP GAS</span>
                        </div>
                      ) : isGen ? (
                        <div className="flex h-full w-full flex-col items-center justify-center rounded-[2px] border border-slate-500 bg-slate-800 px-1">
                          <div className="mb-1 h-1 w-3/4 rounded-sm bg-slate-300" />
                          <span className="font-mono text-[8px] font-black text-amber-300">GEN 12KW</span>
                        </div>
                      ) : (
                        <span className="text-[10px] font-bold text-amber-200">{item.name}</span>
                      )}
                    </div>
                  );
                })}
            </div>
          </div>

          {winSorted.map((norm) => (
            <div
              key={`dim-${norm.id}`}
              style={{
                left: pdfDimLeft + norm.offsetFt * CELL,
                top: dimTopBand + boardPxH + 6,
                width: norm.widthFt * CELL,
                height: 20,
              }}
              className="absolute flex items-center"
            >
              <div className="h-2.5 w-[1.5px] bg-amber-700" />
              <div className="h-[1.5px] flex-1 bg-amber-700" />
              <span className="mx-1 whitespace-nowrap rounded bg-white px-1 font-mono text-[10px] font-black text-amber-800">
                Ventana {fmtFt(norm.widthFt)}' ({Math.round(norm.widthFt * 12)}")
              </span>
              <div className="h-[1.5px] flex-1 bg-amber-700" />
              <div className="h-2.5 w-[1.5px] bg-amber-700" />
            </div>
          ))}

          {bottomItems.map((it) => (
            <div
              key={`bitem-${it.id}`}
              style={{
                left: pdfDimLeft + it.x * CELL,
                top: dimTopBand + boardPxH + 30,
                width: it.w * CELL,
                height: 18,
              }}
              className="absolute flex items-center"
            >
              <div className="h-2 w-[1.5px] bg-red-700" />
              <div className="h-[1.5px] flex-1 bg-red-700" />
              <span className="mx-0.5 whitespace-nowrap rounded bg-white px-1 font-mono text-[9.5px] font-black text-red-700">
                {fmtFt(it.w)}' ({Math.round(it.w * 12)}")
              </span>
              <div className="h-[1.5px] flex-1 bg-red-700" />
              <div className="h-2 w-[1.5px] bg-red-700" />
            </div>
          ))}

          {bottomGaps.map((gap, idx) => {
            const gFt = gap.end - gap.start;
            return (
              <div
                key={`bgap-${idx}`}
                style={{
                  left: pdfDimLeft + gap.start * CELL,
                  top: dimTopBand + boardPxH + 30,
                  width: gFt * CELL,
                  height: 18,
                }}
                className="absolute flex items-center"
              >
                <div className="h-2 w-[1.5px] bg-sky-700" />
                <div className="flex-1 border-t border-dashed border-sky-700" />
                <span className="mx-0.5 whitespace-nowrap rounded bg-white px-1 font-mono text-[9px] font-extrabold text-sky-800">
                  {fmtFt(gFt)}' ({Math.round(gFt * 12)}")
                </span>
                <div className="flex-1 border-t border-dashed border-sky-700" />
                <div className="h-2 w-[1.5px] bg-sky-700" />
              </div>
            );
          })}
        </div>
      </div>
    );
  })();

  return (
    <div
      className={`flex h-screen flex-col overflow-hidden print:h-auto print:overflow-visible ${
        isLight ? "bg-slate-100 text-slate-900" : "bg-[#0a0b0e] text-zinc-100"
      }`}
    >
      <header
        className={`flex shrink-0 flex-wrap items-center justify-between gap-2 border-b px-6 py-3 print:hidden ${
          isLight ? "border-slate-200 bg-white text-slate-900" : "border-zinc-800 bg-[#0f1013] text-zinc-100"
        }`}
      >
        <div className="flex items-center gap-3">
          <span className="text-lg font-black tracking-tight">
            Kappa<span className="text-red-600">.</span>
          </span>
          <span className="text-[11px] font-bold tracking-widest text-zinc-400">
            {t.configurator} · {quote.stateRule.name.toUpperCase()}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {quote.rent2OwnEligible && (
            <button
              type="button"
              onClick={() => setShowRent2OwnModal(true)}
              className="rounded-lg border border-red-600/70 bg-red-600/15 px-3 py-1.5 text-xs font-extrabold text-red-400 hover:bg-red-600 hover:text-white"
            >
              {t.rent2OwnTable}
            </button>
          )}

          {step < 5 ? (
            <div className="flex rounded-lg border border-zinc-700 bg-zinc-950 p-0.5 text-xs font-bold">
              <button
                type="button"
                onClick={() => setView3D(false)}
                className={`rounded-md px-3 py-1 ${!view3D ? "bg-white text-black" : "text-zinc-400"}`}
              >
                {t.view2D}
              </button>
              <button
                type="button"
                onClick={() => setView3D(true)}
                className={`rounded-md px-3 py-1 ${view3D ? "bg-white text-black" : "text-zinc-400"}`}
              >
                {t.view3D}
              </button>
            </div>
          ) : (
            <div className="flex rounded-lg border border-zinc-700 bg-zinc-950 p-0.5 text-xs font-bold">
              <button
                type="button"
                onClick={() => setStep5View("pdf")}
                className={`rounded-md px-3 py-1 ${step5View === "pdf" ? "bg-white text-black" : "text-zinc-400"}`}
              >
                {t.quoteTab}
              </button>
              <button
                type="button"
                onClick={() => setStep5View("3d")}
                className={`rounded-md px-3 py-1 ${step5View === "3d" ? "bg-white text-black" : "text-zinc-400"}`}
              >
                {t.view3DTab}
              </button>
            </div>
          )}

          <div className="flex rounded-lg border border-zinc-700 bg-zinc-950 p-0.5 text-[11px] font-black">
            <button
              type="button"
              onClick={() => setLang("en")}
              className={`rounded px-2 py-0.5 ${lang === "en" ? "bg-white text-black" : "text-zinc-400"}`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => setLang("es")}
              className={`rounded px-2 py-0.5 ${lang === "es" ? "bg-white text-black" : "text-zinc-400"}`}
            >
              ES
            </button>
          </div>

          <button
            type="button"
            onClick={() => setTheme((prev) => (prev === "dark" ? "light" : "dark"))}
            className="rounded-lg border border-zinc-700 bg-zinc-900 px-2.5 py-1.5 text-xs font-bold text-white hover:bg-zinc-800"
            title="Theme"
          >
            {isLight ? "🌙" : "☀️"}
          </button>

          <button
            type="button"
            onClick={() => {
              listSavedQuotes().then(setSavedQuotes).catch(() => {});
              setShowSavedModal(true);
            }}
            className="rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs font-extrabold text-white hover:bg-zinc-800"
          >
            {t.savedQuotes} ({savedQuotes.length})
          </button>

          <button
            type="button"
            onClick={handleResetQuote}
            className="rounded-lg border border-red-600/70 bg-red-600/15 px-3 py-1.5 text-xs font-extrabold text-red-400 hover:bg-red-600 hover:text-white"
          >
            {t.reset}
          </button>

          <button
            type="button"
            onClick={() => setShowAdminPricing(true)}
            className="rounded-lg border border-amber-500/70 bg-amber-500/15 px-3 py-1.5 text-xs font-extrabold text-amber-300 hover:bg-amber-500 hover:text-black"
            title="Admin Precios"
          >
            ⚙ Precios
          </button>
        </div>
      </header>

      <div className="grid min-h-0 flex-1 grid-cols-1 overflow-hidden lg:grid-cols-[1fr_400px] print:block print:overflow-visible">
        <main className="h-full overflow-y-auto p-5 print:h-auto print:overflow-visible print:p-0">
          {shared3DError && (
            <div className="mb-3 rounded-lg border border-red-500/60 bg-red-950/50 px-4 py-2.5 text-xs font-semibold text-red-200">
              {shared3DError}
            </div>
          )}

          {step === 5 && step5View === "pdf" ? (
            <QuotePdfPreview
              clientName={clientName}
              clientPhone={clientPhone}
              lengthFt={length}
              paymentMode={paymentMode}
              quote={quoteForDisplay}
              lineItems={pdfLineItems}
              plan2DSnapshot={pdfPlan2DSnapshot}
            />
          ) : view3D || (step === 5 && step5View === "3d") ? (
            <TrailerViewer3D
              items={items}
              length={length}
              door={door}
              porch={porch}
              windows={windows}
              tvItems={tvWallItems}
              selectedWindowId={activeWindow?.id}
              onSelectWindow={(id) => setSelectedWindowId(id)}
              onUpdateWindows={setWindows}
              emergencyWindow={emergencyWindow}
              onChangeEmergencyWindow={setEmergencyWindow}
              isCalifornia={stateCode === "CA"}
              servingWindow={
                activeWindow ?? {
                  offsetFt: 5.5,
                  widthFt: 4,
                  heightFt: DEFAULT_WINDOW_HEIGHT_FT,
                  sillHeightFt: DEFAULT_WINDOW_SILL_FT,
                }
              }
            />
          ) : (
            <div
              className={`flex h-full flex-col justify-between rounded-xl border p-6 ${
                isLight ? "border-slate-200 bg-white" : "border-zinc-900 bg-[#0b0d11]"
              }`}
            >
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-[10px] font-semibold tracking-[0.2em] text-red-500">
                    — {lang === "en" ? "TECHNICAL VIEW" : "VISTA TÉCNICA"}
                  </p>
                  <h2 className="mt-1 font-serif text-2xl italic tracking-tight">
                    Plano 2D — {length}ft Enclosed Kitchen Ready
                  </h2>
                </div>
                <div className="text-right">
                  <p className="text-[9px] font-bold tracking-[0.2em] text-zinc-500">STATE</p>
                  <p className="text-xs font-extrabold tracking-widest">
                    {quote.stateRule.name.toUpperCase()}
                  </p>
                </div>
              </div>

              {emergencyWindow.enabled && (
                <div className="mx-auto mt-2 flex flex-wrap items-center gap-2 rounded-full border border-red-600/60 bg-red-950/40 px-3.5 py-1.5 text-[11px] font-bold text-red-200">
                  <span className="font-black text-red-400">EXIT 24"×36" (CA):</span>
                  {(
                    [
                      { id: "back", label: "Trasera" },
                      { id: "front", label: "Frontal" },
                      { id: "right", label: "Derecha" },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setEmergencyWall(opt.id)}
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold transition ${
                        emergencyWindow.wall === opt.id
                          ? "bg-red-600 text-white"
                          : "bg-zinc-900 text-zinc-300 hover:bg-zinc-800"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => nudgeEmergencyOffset(-0.5)}
                      className="rounded bg-zinc-900 px-1.5 py-0.5 text-white hover:bg-zinc-700"
                    >
                      ←
                    </button>
                    <button
                      type="button"
                      onClick={() => nudgeEmergencyOffset(0.5)}
                      className="rounded bg-zinc-900 px-1.5 py-0.5 text-white hover:bg-zinc-700"
                    >
                      →
                    </button>
                  </div>
                </div>
              )}

              <div className="mx-auto mt-2 flex flex-wrap items-center justify-center gap-2 rounded-full border border-zinc-800 bg-zinc-900/90 px-3.5 py-1.5 text-[11px] text-zinc-200">
                <span className="font-mono text-[10px] font-bold text-sky-400">
                  VENTANAS ({windows.length}):
                </span>
                {windows.map((w, idx) => {
                  const norm = normalizeWindow(w);
                  const isActive = activeWindow?.id === norm.id;
                  return (
                    <button
                      key={norm.id}
                      type="button"
                      onClick={() => setSelectedWindowId(norm.id)}
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold transition ${
                        isActive
                          ? "bg-sky-500 text-black"
                          : "bg-zinc-800 text-zinc-300 hover:bg-zinc-700"
                      }`}
                    >
                      #{idx + 1} · {norm.widthFt}ft
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={handleAddExtraWindow}
                  className="rounded-full bg-amber-500 px-2.5 py-0.5 text-[10px] font-black text-black hover:bg-amber-400"
                >
                  + Ventana extra
                </button>
                {windows.length > 1 && activeWindow && (
                  <button
                    type="button"
                    onClick={() => handleRemoveWindow(activeWindow.id)}
                    className="rounded-full border border-red-500/70 bg-red-600/20 px-2.5 py-0.5 text-[10px] font-bold text-red-300 hover:bg-red-600 hover:text-white"
                  >
                    Quitar #{windows.findIndex((w) => (w.id ?? "win-default") === activeWindow.id) + 1}
                  </button>
                )}
              </div>

              {selected && (
                <div className="mx-auto mt-2 flex items-center gap-3 rounded-full border border-zinc-700 bg-zinc-900/95 px-4 py-1.5 text-xs text-white shadow-lg">
                  <span className="font-semibold">{selected.name}</span>
                  <span className="text-[11px] text-zinc-400">
                    {Math.round(selected.w * 12)}" × {Math.round(selected.h * 12)}"
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setItems((prev) => prev.filter((i) => i.id !== selected.id));
                      setSelectedId(null);
                    }}
                    className="rounded-full bg-red-600 px-2.5 py-0.5 text-[11px] font-bold text-white hover:bg-red-700"
                  >
                    {t.delete}
                  </button>
                </div>
              )}

              <div className="my-auto flex flex-col items-center overflow-x-auto py-8">
                <div className="mb-1.5 font-mono text-[10px] tracking-widest text-slate-400">
                  {length} ft · {length * 12}"
                </div>

                <div
                  style={{ width: (boardPxW + tonguePxW) * SCALE + 64, height: boardPxH * SCALE + 64 }}
                  className="relative select-none"
                >
                  <div className="flex items-center">
                    <div
                      ref={boardRef}
                      onPointerDown={() => setSelectedId(null)}
                      style={{ width: boardPxW * SCALE, height: boardPxH * SCALE }}
                      className="relative border-2 border-slate-400/80 bg-[#0d1623] shadow-2xl"
                    >
                      <div
                        style={{
                          width: boardPxW,
                          height: boardPxH,
                          transform: `scale(${SCALE})`,
                          transformOrigin: "top left",
                          backgroundSize: `${CELL}px ${CELL}px`,
                          backgroundImage:
                            "linear-gradient(to right, rgba(148,163,184,0.12) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,184,0.12) 1px, transparent 1px)",
                        }}
                        className="relative"
                      >
                        {renderEmergencyWindow2D(true)}

                        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                          <span className="font-mono text-xs tracking-[0.35em] text-slate-500/50">
                            WORK AREA
                          </span>
                        </div>

                        {hoodZones.map((hz) => (
                          <div
                            key={hz.side}
                            style={{ left: hz.x * CELL, top: 0, width: hz.w * CELL, height: hz.d * CELL }}
                            className="pointer-events-none absolute border border-dashed border-amber-400/70 bg-amber-500/10"
                          />
                        ))}

                        {windows.map((win) => {
                          const norm = normalizeWindow(win);
                          const isWinSelected = activeWindow?.id === norm.id;
                          return (
                            <div key={norm.id}>
                              <div
                                onPointerDown={(e) => startWindowDrag(norm, "move", e)}
                                style={{
                                  left: norm.offsetFt * CELL,
                                  bottom: 0,
                                  width: norm.widthFt * CELL,
                                  height: SERVING_COUNTER_DEPTH_FT * CELL,
                                }}
                                className={`absolute flex cursor-grab touch-none items-center justify-center border bg-amber-950/40 ${
                                  isWinSelected ? "border-amber-400 ring-1 ring-amber-400/50" : "border-amber-500/60"
                                }`}
                              >
                                <span className="pointer-events-none font-mono text-[10px] text-amber-300/90">
                                  TABLE {norm.widthFt.toFixed(1)}×1.5
                                </span>
                                <div
                                  onPointerDown={(e) => startWindowDrag(norm, "resize-left", e)}
                                  className="absolute bottom-0 left-0 top-0 w-2.5 cursor-ew-resize bg-sky-400/70 hover:bg-sky-300"
                                />
                                <div
                                  onPointerDown={(e) => startWindowDrag(norm, "resize-right", e)}
                                  className="absolute bottom-0 right-0 top-0 w-2.5 cursor-ew-resize bg-sky-400/70 hover:bg-sky-300"
                                />
                              </div>

                              <div
                                style={{ left: norm.offsetFt * CELL, bottom: -32, width: norm.widthFt * CELL }}
                                className="pointer-events-none absolute text-center font-mono text-[10px] leading-tight text-sky-400"
                              >
                                <div>WINDOW · {norm.widthFt}ft</div>
                                <div className="text-[8px] text-slate-400">ARRASTRA O ESTIRA</div>
                              </div>
                            </div>
                          );
                        })}

                        {items
                          .filter((item) => item.placement !== "exterior")
                          .map((item) => {
                            const isSel = item.id === selectedId;
                            return (
                              <div
                                key={item.id}
                                onPointerDown={(e) => startMove(item, e)}
                                style={{ left: item.x * CELL, top: item.y * CELL, width: item.w * CELL, height: item.h * CELL }}
                                className={`absolute flex cursor-grab touch-none flex-col items-center justify-center rounded-[3px] border bg-[#1b2738]/95 px-1 text-center transition ${
                                  isSel
                                    ? "z-20 border-amber-400 shadow-[0_0_14px_rgba(251,191,36,0.45)]"
                                    : "border-slate-400/70 hover:border-slate-200"
                                }`}
                              >
                                <span className={`pointer-events-none absolute bg-amber-400 ${frontIndicator(item.rotation)}`} />
                                <span className="pointer-events-none w-full truncate text-[10px] font-semibold text-slate-100">
                                  {item.name}
                                </span>
                                <span className="pointer-events-none font-mono text-[9px] text-slate-400">
                                  {Math.round(item.w * 12)}"
                                </span>
                              </div>
                            );
                          })}
                      </div>
                    </div>

                    <div style={{ width: tonguePxW * SCALE, height: boardPxH * SCALE }} className="relative">
                      <div
                        style={{ width: tonguePxW, height: boardPxH, transform: `scale(${SCALE})`, transformOrigin: "top left" }}
                        className="relative"
                      >
                        <svg
                          width={tonguePxW}
                          height={boardPxH}
                          viewBox={`0 0 ${tonguePxW} ${boardPxH}`}
                          className="pointer-events-none absolute inset-0"
                        >
                          <line x1={0} y1={boardPxH * 0.18} x2={tonguePxW - 18} y2={boardPxH * 0.5} stroke="#475569" strokeWidth={10} strokeLinecap="round" />
                          <line x1={0} y1={boardPxH * 0.82} x2={tonguePxW - 18} y2={boardPxH * 0.5} stroke="#475569" strokeWidth={10} strokeLinecap="round" />
                          <line x1={18} y1={boardPxH * 0.5} x2={tonguePxW - 8} y2={boardPxH * 0.5} stroke="#334155" strokeWidth={8} />
                          <rect x={tonguePxW - 22} y={boardPxH * 0.5 - 9} width={20} height={18} rx={3} fill="#64748b" stroke="#94a3b8" strokeWidth={1.5} />
                          <circle cx={tonguePxW - 9} cy={boardPxH * 0.5} r={4} fill="#0f172a" stroke="#cbd5e1" strokeWidth={1.2} />
                          <rect x={12} y={boardPxH * 0.2} width={tonguePxW - 44} height={boardPxH * 0.6} rx={4} fill="#161d29" stroke="#475569" strokeWidth={2} />
                        </svg>

                        {items
                          .filter((i) => i.type === "ac_condenser")
                          .map((item) => {
                            const isSel = item.id === selectedId;
                            return (
                              <div
                                key={item.id}
                                onPointerDown={(e) => startMove(item, e)}
                                style={{
                                  left: -item.h * CELL - 8,
                                  top: item.y * CELL,
                                  width: item.h * CELL,
                                  height: item.w * CELL,
                                }}
                                className={`absolute z-20 flex cursor-grab touch-none flex-col items-center justify-center rounded-[3px] border-2 bg-zinc-200 px-1 text-zinc-900 shadow-lg transition ${
                                  isSel
                                    ? "border-amber-400 ring-2 ring-amber-400/60"
                                    : "border-zinc-500 hover:border-amber-300"
                                }`}
                                title="Condensador A/C (pared del tirón)"
                              >
                                <span className="h-4 w-4 shrink-0 rounded-full border-2 border-zinc-700 bg-zinc-800" />
                                <span className="mt-1 font-mono text-[8px] font-black tracking-tight [writing-mode:vertical-rl]">
                                  A/C COND
                                </span>
                              </div>
                            );
                          })}

                        {items
                          .filter((i) => i.placement === "exterior" && i.type !== "sign_basic" && i.type !== "ac_condenser")
                          .map((item) => {
                            const isLp = item.type === "lp_tank";
                            const isGen = item.type === "gen_12kw";
                            return (
                              <div
                                key={item.id}
                                onPointerDown={(e) => startMove(item, e)}
                                style={{ left: item.x * CELL, top: item.y * CELL, width: item.w * CELL, height: item.h * CELL }}
                                className="absolute flex cursor-grab touch-none flex-col items-center justify-center rounded-[3px] border-2 border-zinc-400/80 bg-zinc-900/90 p-1 text-center shadow-md hover:border-amber-400"
                              >
                                <span className="pointer-events-none absolute -left-0.5 -top-0.5 h-1.5 w-1.5 bg-zinc-300" />
                                <span className="pointer-events-none absolute -right-0.5 -top-0.5 h-1.5 w-1.5 bg-zinc-300" />
                                <span className="pointer-events-none absolute -bottom-0.5 -left-0.5 h-1.5 w-1.5 bg-zinc-300" />
                                <span className="pointer-events-none absolute -bottom-0.5 -right-0.5 h-1.5 w-1.5 bg-zinc-300" />
                                {isLp ? (
                                  <div className="pointer-events-none flex flex-col items-center justify-center">
                                    <div className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-slate-300 bg-slate-200/90 shadow-inner">
                                      <div className="h-3.5 w-3.5 rounded-full border border-slate-700 bg-slate-800" />
                                    </div>
                                    <span className="mt-0.5 font-mono text-[8px] font-black tracking-wider text-amber-300">LP GAS</span>
                                  </div>
                                ) : isGen ? (
                                  <div className="pointer-events-none flex h-full w-full flex-col items-center justify-center rounded-[2px] border border-zinc-600 bg-zinc-800/95 px-1">
                                    <div className="mb-1 h-1.5 w-3/4 rounded-sm bg-zinc-400/80" />
                                    <span className="font-mono text-[9px] font-black leading-tight text-amber-300">GEN 12KW</span>
                                  </div>
                                ) : (
                                  <span className="pointer-events-none font-mono text-[9px] font-bold text-amber-200">{item.name}</span>
                                )}
                              </div>
                            );
                          })}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <span className="rounded-full border border-zinc-800 bg-zinc-900/90 px-3.5 py-1 font-mono text-[11px] tracking-widest text-zinc-400">
                  8.5 X {length}' | <strong className="text-zinc-100">{userEquipment.length} EQUIPOS</strong>
                </span>
              </div>
            </div>
          )}
        </main>

        <aside
          className={`flex h-full min-w-0 flex-col overflow-hidden border-l print:hidden ${
            isLight ? "border-slate-200" : "border-zinc-800"
          }`}
        >
          <div className="min-h-0 min-w-0 flex-1 overflow-x-hidden overflow-y-auto">
            <QuoteStepperPanel
              step={step}
              setStep={setStep}
              stateCode={stateCode}
              onSelectState={setStateCode}
              trailerKind={trailerType}
              onSelectKind={handleSelectKind}
              lengthFt={length}
              onSelectLength={handleSelectLength}
              sinkInches={sinkInches}
              onSelectSink={handleSelectSink}
              promo={promo}
              setPromo={setPromo}
              sellerDiscountUsd={sellerDiscountUsd}
              setSellerDiscountUsd={setSellerDiscountUsd}
              hiddenCostUsd={hiddenCostUsd}
              setHiddenCostUsd={setHiddenCostUsd}
              miles={miles}
              setMiles={setMiles}
              paymentMode={paymentMode}
              setPaymentMode={setPaymentMode}
              customDownPayment={customDownPayment}
              setCustomDownPayment={setCustomDownPayment}
              clientName={clientName}
              setClientName={setClientName}
              clientPhone={clientPhone}
              setClientPhone={setClientPhone}
              quote={quoteForDisplay}
              onAddEquipment={addEquipmentByModelKey}
              onRemoveEquipment={removeEquipmentByModelKey}
              equipmentCounts={equipmentCounts}
              customExtras={customExtras}
              onChangeCustomExtras={setCustomExtras}
              onCustomExtrasCatalogUpdated={(map) =>
                setPricingOverrides((prev) => ({ ...map, ...prev }))
              }
              onPrintPdf={() => window.print()}
              onShareWhatsApp={handleShareWhatsApp}
              onSaveQuote={handleSaveQuote}
              isSavingQuote={isSavingQuote}
              savedQuoteOk={savedQuoteOk}
              onOpenRent2OwnTable={() => setShowRent2OwnModal(true)}
              share3DUrl={share3DUrl}
              onGenerateShare3D={handleGenerateShare3D}
              onCopyShare3D={handleCopyShare3D}
              copiedShare3D={copiedShare3D}
              isSharing3D={isSavingShare3D}
              lang={lang}
              theme={theme}
            />
          </div>
          {step === 5 && (
            <div className="shrink-0 border-t border-zinc-800 bg-[#0f1013] px-5 py-3">
              <button
                type="button"
                onClick={() => setShowProductionPlan(true)}
                className="w-full rounded-lg border border-zinc-600 bg-zinc-800 px-4 py-2 text-xs font-extrabold text-white hover:bg-zinc-700"
              >
                Plano producción
              </button>
            </div>
          )}
        </aside>
      </div>

      <footer
        className={`flex shrink-0 flex-wrap items-center justify-between gap-4 border-t px-6 py-3 print:hidden ${
          isLight ? "border-slate-200 bg-white text-slate-900" : "border-zinc-800 bg-[#0b0c0f] text-zinc-100"
        }`}
      >
        <div className="flex flex-wrap items-center gap-6">
          <div>
            <p className="text-[10px] font-bold tracking-widest text-zinc-500">{t.totalCash}</p>
            <p className="text-xl font-black">{formatMoneyUsd(effectiveTotalCash)}</p>
          </div>
          <div>
            <p className="text-[10px] font-bold tracking-widest text-zinc-500">{t.downPayment}</p>
            <p className="text-xl font-black">{formatMoneyUsd(quote.downPaymentUsd)}</p>
          </div>
          {paymentMode === "rent2own" && quote.weeklyByTerm ? (
            <>
              <div>
                <p className="text-[10px] font-bold tracking-widest text-zinc-500">{t.financed}</p>
                <p className="text-xl font-black text-red-500">{formatMoneyUsd(quote.financedAmount)}</p>
              </div>
              <div>
                <p className="text-[10px] font-bold tracking-widest text-zinc-500">{t.weeklyPay}</p>
                <p className="text-sm font-extrabold text-red-400">
                  ${quote.weeklyByTerm.years2}/wk · 2y · ${quote.weeklyByTerm.years3}/wk · 3y · ${quote.weeklyByTerm.years4}/wk · 4y
                </p>
              </div>
            </>
          ) : (
            <div>
              <p className="text-[10px] font-bold tracking-widest text-zinc-500">{t.paymentMethod}</p>
              <p className="text-lg font-bold text-red-500">{t.cash}</p>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => setStep(5)}
          className="rounded-full bg-red-600 px-6 py-2.5 text-xs font-extrabold text-white shadow hover:bg-red-700"
        >
          {t.generateQuote}
        </button>
      </footer>

      {showSavedModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 print:hidden">
          <div className="flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-zinc-800 bg-[#0f1013] text-zinc-100 shadow-2xl">
            <div className="flex items-center justify-between border-b border-zinc-800 px-5 py-3.5">
              <h3 className="text-sm font-extrabold">{t.savedQuotesTitle}</h3>
              <button
                type="button"
                onClick={() => setShowSavedModal(false)}
                className="rounded bg-red-600 px-3 py-1 text-xs font-bold text-white"
              >
                ✕
              </button>
            </div>
            <div className="flex-1 space-y-2.5 overflow-y-auto p-5">
              {savedQuotes.length === 0 ? (
                <p className="py-8 text-center text-xs text-zinc-400">{t.noSavedQuotes}</p>
              ) : (
                savedQuotes.map((rec) => (
                  <div
                    key={rec.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-800 bg-zinc-900/70 px-4 py-3"
                  >
                    <div>
                      <div className="text-sm font-extrabold text-white">{rec.client_name}</div>
                      <div className="text-[11px] text-zinc-400">
                        {rec.length_ft}ft · {rec.state_code} · {formatMoneyUsd(rec.total_cash)} ·{" "}
                        {new Date(rec.created_at).toLocaleDateString("es-MX")}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleLoadQuote(rec)}
                        className="rounded-lg bg-white px-3 py-1.5 text-xs font-extrabold text-black hover:bg-zinc-200"
                      >
                        {t.load}
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await deleteSavedQuote(rec.id);
                          setSavedQuotes((prev) => prev.filter((q) => q.id !== rec.id));
                        }}
                        className="rounded-lg border border-red-600/60 px-3 py-1.5 text-xs font-bold text-red-400 hover:bg-red-600 hover:text-white"
                      >
                        {t.delete}
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      <AdminPricingModal
        open={showAdminPricing}
        onClose={() => setShowAdminPricing(false)}
        onSaved={(map) => setPricingOverrides(map)}
      />

      <Rent2OwnSheetModal
        open={showRent2OwnModal}
        onClose={() => setShowRent2OwnModal(false)}
        lengthFt={length}
        trailerKind={trailerType}
        sinkInches={sinkInches}
        equipmentCounts={equipmentCounts}
        hasGasEquipment={hasGasEquipment}
        quote={quote}
      />

      <ProductionPlanModal
        open={showProductionPlan}
        onClose={() => setShowProductionPlan(false)}
        clientName={clientName}
        stateCode={stateCode}
        stateName={quote.stateRule.name}
        lengthFt={length}
        trailerKind={trailerType}
        paymentMode={paymentMode}
        totalCash={effectiveTotalCash}
        items={items}
        windows={windows}
        door={door}
        emergencyWindow={emergencyWindow}
      />
    </div>
  );
}
