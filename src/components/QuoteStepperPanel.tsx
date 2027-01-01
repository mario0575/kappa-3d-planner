import { useState, type Dispatch, type SetStateAction } from "react";
import {
  CASH_EQUIPMENT_USD,
  calculateKappaQuote,
  formatMoneyUsd,
  type PaymentMode,
  type PromoId,
} from "../lib/kappa-quote";
import { CustomExtrasBox, type SelectedExtraLine } from "./CustomExtrasBox";

export type QuoteStep = 1 | 2 | 3 | 4 | 5;
type QuoteBreakdown = ReturnType<typeof calculateKappaQuote>;

const US_STATES: { code: string; name: string }[] = [
  { code: "AL", name: "Alabama" },
  { code: "AZ", name: "Arizona" },
  { code: "AR", name: "Arkansas" },
  { code: "CA", name: "California" },
  { code: "CO", name: "Colorado" },
  { code: "CT", name: "Connecticut" },
  { code: "DE", name: "Delaware" },
  { code: "FL", name: "Florida" },
  { code: "GA", name: "Georgia" },
  { code: "ID", name: "Idaho" },
  { code: "IL", name: "Illinois" },
  { code: "IN", name: "Indiana" },
  { code: "IA", name: "Iowa" },
  { code: "KS", name: "Kansas" },
  { code: "KY", name: "Kentucky" },
  { code: "LA", name: "Louisiana" },
  { code: "ME", name: "Maine" },
  { code: "MD", name: "Maryland" },
  { code: "MA", name: "Massachusetts" },
  { code: "MI", name: "Michigan" },
  { code: "MN", name: "Minnesota" },
  { code: "MS", name: "Mississippi" },
  { code: "MO", name: "Missouri" },
  { code: "MT", name: "Montana" },
  { code: "NE", name: "Nebraska" },
  { code: "NV", name: "Nevada" },
  { code: "NH", name: "New Hampshire" },
  { code: "NJ", name: "New Jersey" },
  { code: "NM", name: "New Mexico" },
  { code: "NY", name: "New York" },
  { code: "NC", name: "North Carolina" },
  { code: "ND", name: "North Dakota" },
  { code: "OH", name: "Ohio" },
  { code: "OK", name: "Oklahoma" },
  { code: "OR", name: "Oregon" },
  { code: "PA", name: "Pennsylvania" },
  { code: "RI", name: "Rhode Island" },
  { code: "SC", name: "South Carolina" },
  { code: "SD", name: "South Dakota" },
  { code: "TN", name: "Tennessee" },
  { code: "TX", name: "Texas" },
  { code: "UT", name: "Utah" },
  { code: "VT", name: "Vermont" },
  { code: "VA", name: "Virginia" },
  { code: "WA", name: "Washington" },
  { code: "WV", name: "West Virginia" },
  { code: "WI", name: "Wisconsin" },
  { code: "WY", name: "Wyoming" },
];

const SIZE_CARDS: { ft: number; descEs: string; descEn: string; fallbackUsd: number }[] = [
  { ft: 12, descEs: "Compacto listo para operar", descEn: "Compact ready-to-roll build", fallbackUsd: 24500 },
  { ft: 14, descEs: "Balance ideal para línea media", descEn: "Balanced mid-line kitchen", fallbackUsd: 26000 },
  { ft: 16, descEs: "Estándar de alta producción", descEn: "Full prep-ready kitchen build", fallbackUsd: 27250 },
  { ft: 18, descEs: "Espacio ampliado para 2–3 estaciones", descEn: "Extended multi-station layout", fallbackUsd: 29500 },
  { ft: 20, descEs: "Configuración comercial grande", descEn: "Large commercial footprint", fallbackUsd: 32000 },
  { ft: 24, descEs: "Máxima capacidad en remolque", descEn: "Maximum trailer capacity", fallbackUsd: 36500 },
  { ft: 26, descEs: "Operación de volumen alto", descEn: "High-volume operations", fallbackUsd: 39000 },
  { ft: 28, descEs: "Cocina móvil de gran formato", descEn: "Full-scale mobile kitchen", fallbackUsd: 42000 },
];

const EQUIPMENT_CATEGORIES: {
  title: string;
  items: { modelKey: string; name: string }[];
}[] = [
  {
    title: "COCCIÓN",
    items: [
      { modelKey: "freidora_40lb", name: "Freidora 40 lb – 2 Canastas (KF-30)" },
      { modelKey: "plancha_2ft", name: "Plancha 2 ft (KG-24)" },
      { modelKey: "plancha_3ft", name: "Plancha 3 ft (KG-36)" },
      { modelKey: "plancha_4ft", name: "Plancha 4 ft" },
      { modelKey: "asador_2ft", name: "Asador Radiante de Gas 2 ft" },
      { modelKey: "asador_3ft", name: "Asador Radiante de Gas 3 ft" },
      { modelKey: "estufa_2q", name: "Estufa – 2 Quemadores (KHPA-12)" },
      { modelKey: "estufa_4q", name: "Estufa – 4 Quemadores (KHPA-24)" },
      { modelKey: "estufon_ksp18", name: "Quemador de Olla / Estufón (KSP-18)" },
      { modelKey: "trompo_vb203", name: "Shawarma / Trompo 40–65 lb (VB203)" },
      { modelKey: "horno_pizza_dpo18", name: "Horno Pizza Doble Avantco DPO-18-DD" },
      { modelKey: "estufa_4q_horno", name: "Estufa – 4 Quemadores + Horno" },
      { modelKey: "estufa_6q_horno", name: "Estufa – 6 Quemadores + Horno" },
      { modelKey: "plancha_horno", name: "Plancha con Horno" },
    ],
  },
  {
    title: "CALIENTE",
    items: [
      { modelKey: "bano_maria_bme2", name: "Baño María 2 Charolas (BME-2-120-EG)" },
      { modelKey: "bano_maria_bme3", name: "Baño María 3 Charolas (BME-3-120-EG)" },
      { modelKey: "bano_maria_w50", name: "Calentador Avantco 14\"×20\" (W50)" },
      { modelKey: "vitrina_caliente_12", name: "Vitrina Caliente de Mostrador 12\"" },
    ],
  },
  {
    title: "REFRIGERACIÓN",
    items: [
      { modelKey: "refrigerador_1p", name: "Refrigerador 1 Puerta Inox 30\" (KRT-1SD)" },
      { modelKey: "refrigerador_2p", name: "Refrigerador 2 Puertas Inox" },
      { modelKey: "mesa_fria_kms29", name: "Mesa Fría con Insertos 27\"/29\" (KMS-29)" },
      { modelKey: "mesa_fria_48", name: "Mesa Fría con Insertos 48\"" },
      { modelKey: "base_chef_kcb36", name: "Base Refrigerada para Chef 36\" (KCB-36)" },
      { modelKey: "refrig_bajomostrador_2p", name: "Refrigerador Bajo Mostrador 2 Puertas" },
      { modelKey: "refrig_vidrio_1p", name: "Refrigerador Vidrio 1 Puerta 19 ft³" },
      { modelKey: "refrig_vidrio_2p", name: "Refrigerador Vidrio 2 Puertas 49 ft³" },
    ],
  },
  {
    title: "CONGELADORES",
    items: [
      { modelKey: "congelador_1p", name: "Congelador 1 Puerta Inox 23 ft³" },
      { modelKey: "congelador_2p", name: "Congelador 2 Puertas Inox 43\"" },
      { modelKey: "congelador_cofre_7ft", name: "Congelador de Cofre 7 ft³" },
    ],
  },
  {
    title: "MESAS Y EXTRAS",
    items: [
      { modelKey: "mesa_trabajo_2ft", name: "Mesa de Trabajo 2 ft" },
      { modelKey: "mesa_trabajo_3ft", name: "Mesa de Trabajo 3 ft" },
      { modelKey: "mesa_trabajo_4ft", name: "Mesa de Trabajo 4 ft" },
      { modelKey: "repisa_inox", name: "Repisas de Acero Inoxidable (4 ft)" },
      { modelKey: "gabinete_almacenamiento", name: "Gabinetes de Almacenamiento (Aéreos)" },
      { modelKey: "generador_12kw", name: "Generador 12,000W" },
      { modelKey: "tanque_lp", name: "Tanque de Gas Propano (LP)" },
      { modelKey: "toldo_manual", name: "Toldo Manual para Sol" },
      { modelKey: "letrero_3d_7ft", name: "Letrero 3D Iluminado 7 ft" },
      { modelKey: "tv_48_menubox", name: "TV 48\" Menu Box" },
      { modelKey: "area_porche", name: "Área de Porche" },
    ],
  },
  {
    title: "ESPECIALIDAD",
    items: [
      { modelKey: "tortilladora_maiz", name: "Tortilladora Automática de Maíz (NSF)" },
    ],
  },
];

interface QuoteStepperPanelProps {
  step: QuoteStep;
  setStep: Dispatch<SetStateAction<QuoteStep>>;
  stateCode: string;
  onSelectState: (code: string) => void;
  trailerKind: "kitchen" | "snow_cone";
  onSelectKind: (kind: "kitchen" | "snow_cone") => void;
  lengthFt: number;
  onSelectLength: (ft: number) => void;
  sinkInches: 63 | 74 | 92;
  onSelectSink: (inches: 63 | 74 | 92) => void;
  promo: PromoId;
  setPromo: Dispatch<SetStateAction<PromoId>>;
  sellerDiscountUsd: number;
  setSellerDiscountUsd: Dispatch<SetStateAction<number>>;
  hiddenCostUsd: number;
  setHiddenCostUsd: Dispatch<SetStateAction<number>>;
  miles: number;
  setMiles: Dispatch<SetStateAction<number>>;
  paymentMode: PaymentMode;
  setPaymentMode: Dispatch<SetStateAction<PaymentMode>>;
  customDownPayment: number | undefined;
  setCustomDownPayment: Dispatch<SetStateAction<number | undefined>>;
  clientName: string;
  setClientName: Dispatch<SetStateAction<string>>;
  clientPhone: string;
  setClientPhone: Dispatch<SetStateAction<string>>;
  quote: QuoteBreakdown;
  onAddEquipment: (modelKey: string) => void;
  onRemoveEquipment: (modelKey: string) => void;
  equipmentCounts: Record<string, number>;
  customExtras?: SelectedExtraLine[];
  onChangeCustomExtras?: Dispatch<SetStateAction<SelectedExtraLine[]>>;
  onCustomExtrasCatalogUpdated?: (map: Record<string, number>) => void;
  onPrintPdf: () => void;
  onShareWhatsApp: () => void;
  onSaveQuote: () => void;
  isSavingQuote: boolean;
  savedQuoteOk: boolean;
  onOpenRent2OwnTable: () => void;
  share3DUrl: string | null;
  onGenerateShare3D: () => void;
  onCopyShare3D: () => void;
  copiedShare3D: boolean;
  isSharing3D: boolean;
  lang: "es" | "en";
  theme: "dark" | "light";
}

export function QuoteStepperPanel(props: QuoteStepperPanelProps) {
  const {
    step,
    setStep,
    stateCode,
    onSelectState,
    trailerKind,
    onSelectKind,
    lengthFt,
    onSelectLength,
    sinkInches,
    onSelectSink,
    promo,
    setPromo,
    sellerDiscountUsd,
    setSellerDiscountUsd,
    hiddenCostUsd,
    setHiddenCostUsd,
    miles,
    setMiles,
    paymentMode,
    setPaymentMode,
    customDownPayment,
    setCustomDownPayment,
    clientName,
    setClientName,
    clientPhone,
    setClientPhone,
    quote,
    onAddEquipment,
    onRemoveEquipment,
    equipmentCounts,
    customExtras = [],
    onChangeCustomExtras,
    onCustomExtrasCatalogUpdated,
    onPrintPdf,
    onShareWhatsApp,
    onSaveQuote,
    isSavingQuote,
    savedQuoteOk,
    onOpenRent2OwnTable,
    share3DUrl,
    onGenerateShare3D,
    onCopyShare3D,
    copiedShare3D,
    isSharing3D,
    lang,
    theme,
  } = props;

  const isEn = lang === "en";
  const isLight = theme === "light";
  const [searchEq, setSearchEq] = useState("");
  const [showSellerControls, setShowSellerControls] = useState(false);

  const stepLabels = isEn
    ? ["STATE", "TYPE", "SIZE", "EQUIPMENT", "QUOTE"]
    : ["ESTADO", "TIPO", "TAMAÑO", "EQUIPOS", "COTIZACIÓN"];

  const cardBase = isLight
    ? "border-slate-200 bg-white text-slate-900"
    : "border-zinc-800 bg-[#12141a] text-zinc-100";

  const baseTrailerPrice =
    lengthFt === quote.lengthFt
      ? quote.cashTrailerBase - quote.snowconeDiscount
      : (SIZE_CARDS.find((s) => s.ft === lengthFt)?.fallbackUsd ?? 27250);

  return (
    <div
      className={`flex h-full w-full min-w-0 flex-col overflow-x-hidden ${
        isLight ? "bg-slate-50 text-slate-900" : "bg-[#0f1013] text-zinc-100"
      }`}
    >
      <div className="border-b border-zinc-800/80 px-5 pt-4 pb-3">
        <div className="flex items-center justify-between text-[11px] font-bold tracking-wider text-zinc-400">
          <span>
            {isEn ? "STEP" : "PASO"} 0{step} {isEn ? "OF" : "DE"} 05
          </span>
          <span className="text-red-500">{stepLabels[step - 1]}</span>
        </div>
        <div className="mt-2 grid grid-cols-5 gap-1.5">
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => setStep(n as QuoteStep)}
              className={`h-1.5 rounded-full transition ${
                n <= step ? "bg-red-600" : "bg-zinc-800"
              }`}
              title={stepLabels[n - 1]}
            />
          ))}
        </div>
      </div>

      <div className="min-w-0 flex-1 space-y-4 overflow-y-auto overflow-x-hidden px-5 py-4">
        {/* PASO 1: ESTADO */}
        {step === 1 && (
          <div className="space-y-3">
            <div>
              <h3 className="text-base font-extrabold">
                {isEn ? "Configure Your Kappa Food Trailer" : "Configura Tu Kappa Food Trailer"}
              </h3>
              <p className="text-xs text-zinc-400">
                {isEn
                  ? "Select the state where the trailer will operate."
                  : "Selecciona el estado donde operará la traila."}
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {US_STATES.map((st) => {
                const active = st.code === stateCode;
                return (
                  <button
                    key={st.code}
                    type="button"
                    onClick={() => onSelectState(st.code)}
                    className={`rounded-lg border px-3 py-2.5 text-left transition ${
                      active
                        ? "border-red-600 bg-red-600/15 ring-1 ring-red-600"
                        : `${cardBase} hover:border-zinc-600`
                    }`}
                  >
                    <div className="text-xs font-extrabold">{st.name}</div>
                    <div className="mt-0.5 text-[10px] text-zinc-400">{st.code}</div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* PASO 2: TIPO DE TRAILA */}
        {step === 2 && (
          <div className="space-y-4">
            <div>
              <h3 className="text-base font-extrabold">
                {isEn ? "Trailer Type" : "Tipo de Traila"}
              </h3>
              <p className="text-xs text-zinc-400">
                {isEn ? "Choose the trailer type to configure." : "Elige el tipo de traila a configurar."}
              </p>
            </div>
            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => onSelectKind("kitchen")}
                className={`w-full rounded-xl border p-3.5 text-left ${
                  trailerKind === "kitchen"
                    ? "border-red-600 bg-red-600/15 ring-1 ring-red-600"
                    : cardBase
                }`}
              >
                <div className="text-xs font-black">
                  {isEn ? "Standard Trailer" : "Traila Estándar"}
                </div>
                <div className="mt-1 text-[11px] text-zinc-400">
                  {isEn
                    ? "Complete commercial kitchen build with gas & fire suppression."
                    : "Construcción de cocina comercial completa con sistema de gas y contra incendios."}
                </div>
              </button>
              <button
                type="button"
                onClick={() => onSelectKind("snow_cone")}
                className={`w-full rounded-xl border p-3.5 text-left ${
                  trailerKind === "snow_cone"
                    ? "border-red-600 bg-red-600/15 ring-1 ring-red-600"
                    : cardBase
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-black">Snowcone Trailer</span>
                  <span className="rounded bg-red-600 px-2 py-0.5 text-[10px] font-black text-white">
                    $1,000 MENOS
                  </span>
                </div>
                <div className="mt-1 text-[11px] text-zinc-400">
                  {isEn
                    ? "No gas or fire suppression system."
                    : "Sin sistema de gas ni contra incendios."}
                </div>
              </button>
            </div>
          </div>
        )}

        {/* PASO 3: TAMAÑO DE TRAILA (formato lista con precio a la derecha) */}
        {step === 3 && (
          <div className="space-y-4">
            <div>
              <h3 className="text-lg font-extrabold">
                {isEn ? "Select Size" : "Selecciona el Tamaño"}
              </h3>
              <p className="text-xs text-zinc-400">
                {isEn ? "The base of your build." : "La base de tu construcción."}
              </p>
            </div>
            <div className="space-y-2.5">
              {SIZE_CARDS.map((sz) => {
                const active = sz.ft === lengthFt;
                const priceUsd =
                  sz.ft === lengthFt
                    ? baseTrailerPrice
                    : sz.fallbackUsd - (trailerKind === "snow_cone" ? 1000 : 0);
                return (
                  <button
                    key={sz.ft}
                    type="button"
                    onClick={() => onSelectLength(sz.ft)}
                    className={`flex w-full items-center justify-between gap-3 rounded-xl border px-4 py-3.5 text-left transition ${
                      active
                        ? "border-red-600 bg-red-600/15 ring-1 ring-red-600"
                        : `${cardBase} hover:border-zinc-600`
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        className={`h-2.5 w-3.5 shrink-0 rounded-[2px] border ${
                          active ? "border-red-400 bg-red-500" : "border-zinc-500 bg-zinc-800"
                        }`}
                      />
                      <div className="min-w-0">
                        <div className="text-sm font-extrabold">
                          {sz.ft}ft Enclosed Kitchen Ready
                        </div>
                        <div className="text-[11px] text-zinc-400">
                          8.5 × {sz.ft} · {isEn ? sz.descEn : sz.descEs}
                        </div>
                      </div>
                    </div>
                    <div className="shrink-0 font-mono text-sm font-black text-white">
                      {formatMoneyUsd(priceUsd)}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* PASO 4: EQUIPOS + EXTRAS (solo aquí, debajo de tortilladora) */}
        {step === 4 && (
          <div className="space-y-4">
            <div>
              <h3 className="text-base font-extrabold">
                {isEn ? "Equipment & Quote" : "Equipos y Cotización"}
              </h3>
              <input
                type="text"
                value={searchEq}
                onChange={(e) => setSearchEq(e.target.value)}
                placeholder={isEn ? "Search equipment..." : "Buscar equipo..."}
                className="mt-2 w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-xs text-white placeholder:text-zinc-500"
              />
            </div>

            {EQUIPMENT_CATEGORIES.map((cat) => {
              const filtered = cat.items.filter((it) =>
                it.name.toLowerCase().includes(searchEq.trim().toLowerCase()),
              );
              if (!filtered.length) return null;
              return (
                <div key={cat.title} className="space-y-2">
                  <div className="text-[10px] font-extrabold tracking-widest text-zinc-400">
                    {cat.title}
                  </div>
                  {filtered.map((it) => {
                    const qty = equipmentCounts[it.modelKey] ?? 0;
                    const price = CASH_EQUIPMENT_USD[it.modelKey] ?? 0;
                    return (
                      <div key={it.modelKey} className="space-y-2">
                        <div
                          className={`flex items-center justify-between rounded-lg border px-3 py-2 ${cardBase}`}
                        >
                          <div className="min-w-0 pr-2">
                            <div className="truncate text-xs font-bold">{it.name}</div>
                            <div className="font-mono text-[11px] text-zinc-400">
                              {formatMoneyUsd(price)}
                            </div>
                          </div>
                          <div className="flex shrink-0 items-center gap-1.5">
                            {qty > 0 && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => onRemoveEquipment(it.modelKey)}
                                  className="h-7 w-7 rounded-md bg-zinc-800 text-sm font-black text-white hover:bg-zinc-700"
                                >
                                  -
                                </button>
                                <span className="w-5 text-center text-xs font-extrabold">{qty}</span>
                              </>
                            )}
                            <button
                              type="button"
                              onClick={() => onAddEquipment(it.modelKey)}
                              className="h-7 w-7 rounded-md bg-red-600 text-sm font-black text-white hover:bg-red-700"
                            >
                              +
                            </button>
                          </div>
                        </div>

                        {it.modelKey === "tortilladora_maiz" && onChangeCustomExtras && (
                          <CustomExtrasBox
                            selectedExtras={customExtras}
                            onChangeSelectedExtras={onChangeCustomExtras}
                            onCatalogUpdated={onCustomExtrasCatalogUpdated}
                          />
                        )}
                      </div>
                    );
                  })}
                </div>
              );
            })}

            <div className={`rounded-xl border p-3 ${cardBase}`}>
              <div className="flex items-center justify-between text-xs font-bold">
                <span>
                  {isEn ? "SHIPPING" : "ENVÍO"} ({quote.stateRule.hub})
                </span>
                <span className="font-mono text-red-400">{formatMoneyUsd(quote.freightUsd)}</span>
              </div>
              <div className="mt-2 flex items-center gap-2">
                <input
                  type="number"
                  min={0}
                  value={miles || ""}
                  onChange={(e) => setMiles(Math.max(0, Number(e.target.value) || 0))}
                  placeholder="Miles"
                  className="w-28 rounded-lg border border-zinc-700 bg-zinc-950 px-2.5 py-1.5 text-xs text-white"
                />
                <span className="text-[11px] text-zinc-400">$2.30 / mi</span>
              </div>
            </div>

            <div className={`rounded-xl border p-3 ${cardBase}`}>
              <div className="text-[10px] font-extrabold tracking-widest text-zinc-400">
                SINK / TARJA
              </div>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {([92, 74, 63] as const).map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => onSelectSink(sz)}
                    className={`rounded-lg border py-2 text-xs font-extrabold ${
                      sinkInches === sz
                        ? "border-red-600 bg-red-600 text-white"
                        : "border-zinc-700 bg-zinc-950 text-zinc-300"
                    }`}
                  >
                    {sz}"
                  </button>
                ))}
              </div>
            </div>

            <div className={`space-y-3 rounded-xl border p-3 ${cardBase}`}>
              <div className="text-[10px] font-extrabold tracking-widest text-zinc-400">
                {isEn ? "PAYMENT METHOD" : "FORMA DE PAGO"}
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setPaymentMode("cash")}
                  className={`rounded-xl border p-2.5 text-left ${
                    paymentMode === "cash"
                      ? "border-red-600 bg-red-600/15 ring-1 ring-red-600"
                      : "border-zinc-700 bg-zinc-950"
                  }`}
                >
                  <div className="text-xs font-black">{isEn ? "Cash" : "Contado"}</div>
                  <div className="mt-0.5 text-[10px] text-zinc-400">
                    {isEn ? "Full payment" : "Pago total"}
                  </div>
                </button>
                <button
                  type="button"
                  disabled={!quote.rent2OwnEligible}
                  onClick={() => setPaymentMode("rent2own")}
                  className={`rounded-xl border p-2.5 text-left ${
                    paymentMode === "rent2own"
                      ? "border-red-600 bg-red-600/15 ring-1 ring-red-600"
                      : "border-zinc-700 bg-zinc-950"
                  } disabled:cursor-not-allowed disabled:opacity-40`}
                >
                  <div className="text-xs font-black">Rent2Own</div>
                  <div className="mt-0.5 font-mono text-[10px] text-red-400">
                    {quote.rent2OwnEligible
                      ? `${formatMoneyUsd(quote.financedAmount)} ${isEn ? "financed" : "financiado"}`
                      : isEn
                        ? "Not available"
                        : "No disponible"}
                  </div>
                </button>
              </div>

              {paymentMode === "rent2own" && quote.rent2OwnEligible && (
                <div className="space-y-2 border-t border-zinc-800 pt-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-zinc-400">
                      {isEn ? "Min. Down Payment" : "Enganche mínimo"}
                    </span>
                    <span className="font-mono font-bold">
                      {formatMoneyUsd(quote.minDownPaymentUsd)}
                    </span>
                  </div>
                  <input
                    type="number"
                    min={quote.minDownPaymentUsd}
                    step={50}
                    value={customDownPayment ?? quote.downPaymentUsd}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      setCustomDownPayment(Number.isFinite(v) ? v : undefined);
                    }}
                    className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-1.5 font-mono text-xs font-bold text-white"
                  />
                  <button
                    type="button"
                    onClick={onOpenRent2OwnTable}
                    className="w-full rounded-lg border border-red-600/70 bg-red-600/15 py-1.5 text-xs font-extrabold text-red-400 hover:bg-red-600 hover:text-white"
                  >
                    {isEn ? "View Rent2Own Table" : "Tabla Rent2Own"}
                  </button>
                </div>
              )}
            </div>

            <div className={`space-y-2 rounded-xl border p-3 ${cardBase}`}>
              <div className="text-[10px] font-extrabold tracking-widest text-zinc-400">
                {isEn ? "CLIENT INFO" : "DATOS DEL CLIENTE"}
              </div>
              <input
                type="text"
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
                placeholder={isEn ? "Client name" : "Nombre del cliente"}
                className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-xs text-white"
              />
              <input
                type="tel"
                value={clientPhone}
                onChange={(e) => setClientPhone(e.target.value)}
                placeholder={isEn ? "WhatsApp / Phone" : "WhatsApp / Teléfono"}
                className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-xs text-white"
              />
            </div>

            <div className={`rounded-xl border p-3 ${cardBase}`}>
              <button
                type="button"
                onClick={() => setShowSellerControls((s) => !s)}
                className="flex w-full items-center justify-between text-xs font-bold text-zinc-300"
              >
                <span>{isEn ? "Seller Adjustments" : "Ajustes del Vendedor"}</span>
                <span>{showSellerControls ? "−" : "+"}</span>
              </button>
              {showSellerControls && (
                <div className="mt-3 space-y-2.5 border-t border-zinc-800 pt-3">
                  <div>
                    <label className="text-[10px] font-bold uppercase text-zinc-400">Promo</label>
                    <select
                      value={promo}
                      onChange={(e) => setPromo(e.target.value as PromoId)}
                      className="mt-1 w-full rounded-lg border border-zinc-700 bg-zinc-950 px-2.5 py-1.5 text-xs text-white"
                    >
                      <option value="none">{isEn ? "None" : "Ninguna"}</option>
                      <option value="discount_2000">$2,000 USD Discount</option>
                      <option value="free_ac_hood">Free A/C + Hood</option>
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[10px] font-bold uppercase text-zinc-400">
                        {isEn ? "Discount ($)" : "Descuento ($)"}
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={sellerDiscountUsd || ""}
                        onChange={(e) =>
                          setSellerDiscountUsd(Math.max(0, Number(e.target.value) || 0))
                        }
                        className="mt-1 w-full rounded-lg border border-zinc-700 bg-zinc-950 px-2.5 py-1.5 text-xs text-white"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold uppercase text-zinc-400">
                        {isEn ? "Extra Cost ($)" : "Costo oculto ($)"}
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={hiddenCostUsd || ""}
                        onChange={(e) =>
                          setHiddenCostUsd(Math.max(0, Number(e.target.value) || 0))
                        }
                        className="mt-1 w-full rounded-lg border border-zinc-700 bg-zinc-950 px-2.5 py-1.5 text-xs text-white"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* PASO 5: COTIZACIÓN FINAL */}
        {step === 5 && (
          <div className="space-y-3">
            <h3 className="text-base font-extrabold">{isEn ? "Quote Summary" : "Resumen"}</h3>
            <div className={`space-y-2 rounded-xl border p-4 text-xs ${cardBase}`}>
              <div className="flex justify-between">
                <span className="text-zinc-400">{isEn ? "Client" : "Cliente"}</span>
                <span className="font-bold">{clientName || "—"}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-400">{isEn ? "State" : "Estado"}</span>
                <span className="font-bold">{quote.stateRule.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-400">{isEn ? "Trailer" : "Traila"}</span>
                <span className="font-bold">8.5 × {lengthFt} ft</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-400">{isEn ? "Cash Total" : "Total Contado"}</span>
                <span className="font-mono font-black">{formatMoneyUsd(quote.totalCash)}</span>
              </div>
              {paymentMode === "rent2own" && quote.weeklyByTerm && (
                <>
                  <div className="flex justify-between">
                    <span className="text-zinc-400">{isEn ? "Down Payment" : "Enganche"}</span>
                    <span className="font-mono font-black text-red-400">
                      {formatMoneyUsd(quote.downPaymentUsd)}
                    </span>
                  </div>
                  <div className="border-t border-zinc-800 pt-2 text-[11px] text-zinc-300">
                    2y: <strong>${quote.weeklyByTerm.years2}/wk</strong> · 3y:{" "}
                    <strong>${quote.weeklyByTerm.years3}/wk</strong> · 4y:{" "}
                    <strong>${quote.weeklyByTerm.years4}/wk</strong>
                  </div>
                </>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={onSaveQuote}
                disabled={isSavingQuote}
                className="rounded-lg bg-white px-3 py-2.5 text-xs font-extrabold text-black hover:bg-zinc-200 disabled:opacity-60"
              >
                {savedQuoteOk
                  ? isEn
                    ? "Saved!"
                    : "¡Guardada!"
                  : isSavingQuote
                    ? "..."
                    : isEn
                      ? "Save Quote"
                      : "Guardar"}
              </button>
              <button
                type="button"
                onClick={onPrintPdf}
                className="rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2.5 text-xs font-extrabold text-white hover:bg-zinc-800"
              >
                {isEn ? "Print / PDF" : "Imprimir / PDF"}
              </button>
            </div>

            <button
              type="button"
              onClick={onShareWhatsApp}
              className="w-full rounded-lg bg-emerald-600 px-3 py-2.5 text-xs font-extrabold text-white hover:bg-emerald-700"
            >
              WhatsApp
            </button>

            <div className={`space-y-2 rounded-xl border p-3 ${cardBase}`}>
              <button
                type="button"
                onClick={onGenerateShare3D}
                disabled={isSharing3D}
                className="w-full rounded-lg border border-sky-500/60 bg-sky-500/15 px-3 py-2 text-xs font-extrabold text-sky-300 hover:bg-sky-500 hover:text-black disabled:opacity-60"
              >
                {isSharing3D ? "Generando enlace 3D..." : "Compartir vista 3D"}
              </button>
              {share3DUrl && (
                <div className="space-y-1.5">
                  <input
                    type="text"
                    readOnly
                    value={share3DUrl}
                    className="w-full rounded border border-zinc-700 bg-zinc-950 px-2.5 py-1.5 font-mono text-[10px] text-zinc-300"
                  />
                  <button
                    type="button"
                    onClick={onCopyShare3D}
                    className="w-full rounded bg-zinc-800 py-1.5 text-[11px] font-bold text-white hover:bg-zinc-700"
                  >
                    {copiedShare3D ? "¡Enlace 3D copiado!" : "Copiar enlace 3D"}
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      <div className="flex items-center justify-between border-t border-zinc-800 px-5 py-3">
        <button
          type="button"
          disabled={step === 1}
          onClick={() => setStep((s) => Math.max(1, s - 1) as QuoteStep)}
          className="rounded-lg border border-zinc-700 px-4 py-2 text-xs font-bold text-zinc-300 hover:bg-zinc-800 disabled:opacity-30"
        >
          ← {isEn ? "Back" : "Atrás"}
        </button>
        {step < 4 ? (
          <button
            type="button"
            onClick={() => setStep((s) => Math.min(5, s + 1) as QuoteStep)}
            className="rounded-lg bg-white px-5 py-2 text-xs font-extrabold text-black hover:bg-zinc-200"
          >
            {isEn ? "Continue →" : "Continuar →"}
          </button>
        ) : step === 4 ? (
          <button
            type="button"
            onClick={() => setStep(5)}
            className="rounded-lg bg-white px-5 py-2 text-xs font-extrabold text-black hover:bg-zinc-200"
          >
            {isEn ? "Generate Quote" : "Generar Cotización"}
          </button>
        ) : (
          <button
            type="button"
            onClick={onPrintPdf}
            className="rounded-lg bg-red-600 px-5 py-2 text-xs font-extrabold text-white hover:bg-red-700"
          >
            {isEn ? "Print / PDF" : "Imprimir / PDF"}
          </button>
        )}
      </div>
    </div>
  );
}
