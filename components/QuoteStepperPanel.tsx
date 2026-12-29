import {
  CASH_BASE_TRAILER_USD,
  CASH_EQUIPMENT_USD,
  PaymentMode,
  PromoId,
  QuoteCalculationResult,
  TrailerKind,
  US_STATES,
  formatMoneyUsd,
} from "../lib/kappa-quote";

export type QuoteStep = 1 | 2 | 3 | 4 | 5;

export interface QuoteStepperProps {
  step: QuoteStep;
  setStep: (s: QuoteStep) => void;
  stateCode: string;
  onSelectState: (code: string) => void;
  trailerKind: TrailerKind;
  onSelectKind: (kind: TrailerKind) => void;
  lengthFt: number;
  onSelectLength: (len: number) => void;
  sinkInches: 63 | 74 | 92;
  onSelectSink: (inches: 63 | 74 | 92) => void;
  promo: PromoId;
  setPromo: (p: PromoId) => void;
  sellerDiscountUsd: number;
  setSellerDiscountUsd: (v: number) => void;
  hiddenCostUsd: number;
  setHiddenCostUsd: (v: number) => void;
  miles: number;
  setMiles: (v: number) => void;
  paymentMode: PaymentMode;
  setPaymentMode: (m: PaymentMode) => void;
  customDownPayment?: number;
  setCustomDownPayment: (v?: number) => void;
  clientName: string;
  setClientName: (v: string) => void;
  clientPhone: string;
  setClientPhone: (v: string) => void;
  quote: QuoteCalculationResult;
  onAddEquipment: (modelKey: string) => void;
  onRemoveEquipment: (modelKey: string) => void;
  equipmentCounts: Record<string, number>;
  onPrintPdf: () => void;
  onShareWhatsApp: () => void;
  onOpenRent2OwnTable: () => void;
  share3DUrl: string | null;
  onGenerateShare3D: () => void;
  onCopyShare3D: () => void;
  copiedShare3D: boolean;
  isSharing3D?: boolean;
}

const LENGTH_OPTIONS = [8, 10, 12, 14, 16, 18, 20, 22, 24, 26, 28, 30];

const EQUIPMENT_SECTIONS = [
  {
    title: "ESTRUCTURA Y ALMACENAMIENTO",
    items: [
      { key: "gabinete_almacenamiento", label: "Gabinetes de Almacenamiento" },
      { key: "repisa_inox", label: "Repisas de Acero Inoxidable" },
      { key: "mesa_trabajo_1ft", label: "Mesa de Trabajo 1 ft (Gratis)" },
      { key: "mesa_trabajo_2ft", label: "Mesa de Trabajo 2 ft (Gratis)" },
      { key: "mesa_trabajo_3ft", label: "Mesa de Trabajo 3 ft (Gratis)" },
      { key: "mesa_trabajo_4ft", label: "Mesa de Trabajo 4 ft (Gratis)" },
    ],
  },
  {
    title: "COCCIÓN",
    items: [
      { key: "plancha_2ft", label: "Plancha 2 ft" },
      { key: "plancha_3ft", label: "Plancha 3 ft" },
      { key: "plancha_4ft", label: "Plancha 4 ft" },
      { key: "asador_2ft", label: "Asador Radiante de Gas 2 ft" },
      { key: "asador_3ft", label: "Asador Radiante de Gas 3 ft" },
      { key: "freidora_40lb", label: "Freidora 40 lb — 2 Canastas" },
      { key: "freidora_1gal", label: "Freidora 1 Galón" },
      { key: "plancha_4ft_refrig", label: "Plancha 4 ft con Refrigeración" },
      { key: "plancha_horno", label: "Plancha con Horno" },
      { key: "estufa_2q", label: "Estufa — 2 Quemadores" },
      { key: "estufa_4q_horno", label: "Estufa — 4 Quemadores + Horno" },
      { key: "estufa_6q_horno", label: "Estufa — 6 Quemadores + Horno" },
      { key: "estufon_ksp18", label: "Quemador de Olla" },
      { key: "trompo_vb203", label: "Shawarma / Trompo 40 lb" },
    ],
  },
  {
    title: "MANTENIMIENTO EN CALIENTE",
    items: [
      { key: "bano_maria_bme2", label: "Baño María 2 Charolas (120V)" },
      { key: "bano_maria_bme3", label: "Baño María 3 Charolas (120V)" },
      { key: "bano_maria_w50", label: "Calentador Avantco 14\"×20\"" },
      { key: "vitrina_caliente_12", label: "Vitrina Caliente de Mostrador 12\"" },
    ],
  },
  {
    title: "REFRIGERACIÓN",
    items: [
      { key: "mesa_fria_kms29", label: "Mesa Fría con Insertos 27\" NSF" },
      { key: "mesa_fria_48", label: "Mesa Fría con Insertos 48\"" },
      { key: "refrigerador_1p", label: "Refrigerador 1 Puerta Inox 30\"" },
      { key: "refrigerador_2p", label: "Refrigerador 2 Puertas Inox 30\"" },
      { key: "refrig_bajomostrador_2p", label: "Refrigerador Bajo Mostrador 2 Puertas" },
      { key: "refrig_vidrio_1p", label: "Refrigerador Vidrio 1 Puerta 19 ft³" },
      { key: "refrig_vidrio_2p", label: "Refrigerador Vidrio 2 Puertas 49 ft³" },
    ],
  },
  {
    title: "CONGELADORES",
    items: [
      { key: "congelador_cofre_7ft", label: "Congelador de Cofre 7 ft³" },
      { key: "congelador_1p", label: "Congelador 1 Puerta Inox 23 ft³" },
      { key: "congelador_2p", label: "Congelador 2 Puertas Inox 43\"" },
    ],
  },
  {
    title: "BRANDING Y EXTRAS",
    items: [
      { key: "letrero_3d_7ft", label: "Letrero 3D Iluminado 7ft" },
      { key: "letrero_basico", label: "Letrero Básico" },
      { key: "luces_rgb", label: "Luces Decorativas RGB" },
      { key: "tv_box_ventana", label: "TV Box / Ventana Extra" },
      { key: "tv_48_exterior", label: "TV 48\" para Exterior" },
      { key: "tv_48_menubox", label: "TV 48\" Menu Box" },
      { key: "toldo_manual", label: "Toldo Manual para Sol" },
      { key: "generador_12kw", label: "Generador 12,000W" },
      { key: "tanque_lp", label: "Tanque de Gas Propano" },
      { key: "area_porche", label: "Área de Porche" },
    ],
  },
  {
    title: "ESPECIALIDAD",
    items: [
      { key: "tortilladora_maiz", label: "Tortilladora Automática de Maíz (NSF)" },
    ],
  },
];

export function QuoteStepperPanel(props: QuoteStepperProps) {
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
    onPrintPdf,
    onShareWhatsApp,
    onOpenRent2OwnTable,
    share3DUrl,
    onGenerateShare3D,
    onCopyShare3D,
    copiedShare3D,
    isSharing3D = false,
  } = props;

  return (
    <div className="flex h-full flex-col overflow-hidden bg-[#0f1013] text-zinc-100">
      <div className="shrink-0 border-b border-zinc-800 px-5 py-3.5">
        <div className="flex items-center justify-between text-[11px] font-bold tracking-widest text-zinc-400">
          <span>PASO 0{step} DE 05</span>
          <span className="text-red-500">
            {step === 1 && "ESTADO"}
            {step === 2 && "TIPO"}
            {step === 3 && "TRAILA"}
            {step === 4 && "EQUIPO"}
            {step === 5 && "COTIZACIÓN"}
          </span>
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
            />
          ))}
        </div>
      </div>

      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5">
        {step === 1 && (
          <>
            <div>
              <h2 className="text-xl font-extrabold">Configura Tu Kappa Food Trailer</h2>
              <p className="text-xs text-zinc-400">Selecciona el estado donde operará la traila.</p>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {US_STATES.map((st) => {
                const active = st.code === stateCode;
                return (
                  <button
                    key={st.code}
                    type="button"
                    onClick={() => onSelectState(st.code)}
                    className={`rounded-xl border p-3 text-left transition ${
                      active
                        ? "border-red-500 bg-red-500/10"
                        : "border-zinc-800 bg-zinc-900/60 hover:border-zinc-600"
                    }`}
                  >
                    <div className="text-sm font-bold">{st.name}</div>
                    <div className="mt-0.5 text-[11px] text-zinc-400">
                      {st.code}
                      {st.cashOnly && <span className="ml-1.5 font-semibold text-red-400">· Solo contado</span>}
                    </div>
                  </button>
                );
              })}
            </div>
          </>
        )}

        {step === 2 && (
          <>
            <div>
              <h2 className="text-xl font-extrabold">Tipo de Traila</h2>
              <p className="text-xs text-zinc-400">Elige el tipo de traila a configurar.</p>
            </div>
            <div className="space-y-3">
              <button
                type="button"
                onClick={() => onSelectKind("kitchen")}
                className={`w-full rounded-xl border p-4 text-left transition ${
                  trailerKind === "kitchen"
                    ? "border-white bg-zinc-900"
                    : "border-zinc-800 bg-zinc-900/40 hover:border-zinc-600"
                }`}
              >
                <div className="text-base font-bold">Traila Estándar</div>
                <p className="mt-1 text-xs text-zinc-400">
                  Construcción de cocina comercial completa con sistema de gas y contra incendios.
                </p>
              </button>

              <button
                type="button"
                onClick={() => onSelectKind("snow_cone")}
                className={`w-full rounded-xl border p-4 text-left transition ${
                  trailerKind === "snow_cone"
                    ? "border-white bg-zinc-900"
                    : "border-zinc-800 bg-zinc-900/40 hover:border-zinc-600"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-base font-bold">Traila Snowcone</span>
                  <span className="rounded bg-red-600 px-2 py-0.5 text-[10px] font-extrabold text-white">
                    $1,000 MENOS
                  </span>
                </div>
                <p className="mt-1 text-xs text-zinc-400">Sin sistema de gas ni contra incendios.</p>
              </button>
            </div>
          </>
        )}

        {step === 3 && (
          <>
            <div>
              <h2 className="text-xl font-extrabold">Selecciona el Tamaño</h2>
              <p className="text-xs text-zinc-400">La base de tu construcción (8.5 ft de ancho).</p>
            </div>
            <div className="space-y-2">
              {LENGTH_OPTIONS.map((ft) => {
                const price = CASH_BASE_TRAILER_USD[ft] ?? 24000;
                const active = ft === lengthFt;
                return (
                  <button
                    key={ft}
                    type="button"
                    onClick={() => onSelectLength(ft)}
                    className={`flex w-full items-center justify-between rounded-xl border px-4 py-3 text-left transition ${
                      active
                        ? "border-red-500 bg-red-500/10"
                        : "border-zinc-800 bg-zinc-900/50 hover:border-zinc-600"
                    }`}
                  >
                    <div>
                      <div className="text-sm font-bold">{ft}ft Enclosed Kitchen Ready</div>
                      <div className="text-[11px] text-zinc-400">
                        8.5 × {ft} ft {[12, 16, 20].includes(ft) ? "· Elegible Rent2Own" : "· Solo contado"}
                      </div>
                    </div>
                    <div className="text-sm font-extrabold">{formatMoneyUsd(price)}</div>
                  </button>
                );
              })}
            </div>
          </>
        )}

        {step === 4 && (
          <>
            <div>
              <h2 className="text-xl font-extrabold">Arma tu cocina</h2>
              <p className="text-xs text-zinc-400">Toca + para agregar, − para quitar.</p>
            </div>

            <div className="rounded-xl border border-red-900/60 bg-zinc-900/60 p-3">
              <p className="text-[11px] font-bold tracking-wider text-red-400">PROMOCIONES · ELIGE UNA (GRATIS)</p>
              <div className="mt-2 grid grid-cols-3 gap-1.5">
                {(
                  [
                    ["extension_2ft", "2ft Extension"],
                    ["vinyl_wrap", "Full Vinyl Wrap"],
                    ["discount_2000", "$2,000 Discount"],
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setPromo(promo === id ? "none" : id)}
                    className={`rounded-lg border p-2 text-center text-[11px] font-bold ${
                      promo === id ? "border-red-500 bg-red-600/20 text-white" : "border-zinc-800 bg-zinc-950 text-zinc-400"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-3">
                <label className="text-[10px] font-bold text-zinc-400">DESCUENTO VENDEDOR ($)</label>
                <input
                  type="number"
                  min={0}
                  value={sellerDiscountUsd}
                  onChange={(e) => setSellerDiscountUsd(Number(e.target.value) || 0)}
                  className="mt-1 w-full rounded-md border border-zinc-700 bg-zinc-950 px-2.5 py-1.5 text-xs font-bold"
                />
              </div>
              <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-3">
                <label className="text-[10px] font-bold text-zinc-400">COSTO OCULTO ($)</label>
                <input
                  type="number"
                  min={0}
                  value={hiddenCostUsd}
                  onChange={(e) => setHiddenCostUsd(Number(e.target.value) || 0)}
                  className="mt-1 w-full rounded-md border border-zinc-700 bg-zinc-950 px-2.5 py-1.5 text-xs font-bold"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <p className="border-b border-zinc-800 pb-1 text-[10px] font-bold tracking-widest text-zinc-400">
                SEGURIDAD Y CUMPLIMIENTO
              </p>
              <div className="flex items-center justify-between rounded-xl border border-red-700/70 bg-red-950/20 px-3 py-2.5">
                <div>
                  <div className="flex items-center gap-2 text-xs font-bold">
                    <span>Sistema Contra Incendios</span>
                    {quote.fireSuppressionCash > 0 && (
                      <span className="rounded bg-red-600 px-1.5 py-0.5 text-[9px] font-extrabold">OBLIGATORIO</span>
                    )}
                  </div>
                  <div className="text-[11px] text-zinc-400">
                    {quote.fireSuppressionCash > 0 ? formatMoneyUsd(quote.fireSuppressionCash) : "No aplica en Snowcone"}
                  </div>
                </div>
                <span className="text-xs font-extrabold text-zinc-300">
                  {quote.fireSuppressionCash > 0 ? "1" : "0"}
                </span>
              </div>
              {quote.caWaBadgeCash > 0 && (
                <div className="flex items-center justify-between rounded-xl border border-amber-700/70 bg-amber-950/20 px-3 py-2.5">
                  <div>
                    <div className="text-xs font-bold">Insignia California / WA (HCD)</div>
                    <div className="text-[11px] text-zinc-400">{formatMoneyUsd(quote.caWaBadgeCash)}</div>
                  </div>
                  <span className="text-xs font-extrabold text-amber-400">1</span>
                </div>
              )}
            </div>

            {EQUIPMENT_SECTIONS.map((section) => (
              <div key={section.title} className="space-y-1.5 pt-1">
                <p className="border-b border-zinc-800 pb-1 text-[10px] font-bold tracking-widest text-zinc-400">
                  {section.title}
                </p>
                {section.items.map((eq) => {
                  const qty = equipmentCounts[eq.key] ?? 0;
                  const price = CASH_EQUIPMENT_USD[eq.key] ?? 0;
                  return (
                    <div
                      key={eq.key}
                      className={`flex items-center justify-between rounded-xl border px-3 py-2.5 transition ${
                        qty > 0
                          ? "border-red-600/80 bg-red-950/15"
                          : "border-zinc-800 bg-zinc-900/60"
                      }`}
                    >
                      <div className="pr-2">
                        <div className="text-xs font-bold">{eq.label}</div>
                        <div className="text-[11px] text-zinc-400">{formatMoneyUsd(price)}</div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        {qty > 0 && (
                          <>
                            <button
                              type="button"
                              onClick={() => onRemoveEquipment(eq.key)}
                              className="flex h-7 w-7 items-center justify-center rounded-full border border-zinc-700 bg-zinc-900 text-sm font-black text-white hover:border-red-500 hover:bg-red-600"
                            >
                              −
                            </button>
                            <span className="min-w-[20px] text-center text-xs font-extrabold">{qty}</span>
                          </>
                        )}
                        <button
                          type="button"
                          onClick={() => onAddEquipment(eq.key)}
                          className={`flex h-7 w-7 items-center justify-center rounded-full text-sm font-black text-white transition ${
                            qty > 0 ? "bg-red-600 hover:bg-red-700" : "bg-zinc-800 hover:bg-red-600"
                          }`}
                        >
                          +
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            ))}

            <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-3">
              <div className="flex items-center justify-between text-[11px] font-bold">
                <span>ENVÍO ({quote.stateRule.freightOrigin})</span>
                <span className="text-zinc-400">${quote.stateRule.ratePerMile.toFixed(2)} / milla</span>
              </div>
              <div className="mt-2 flex items-center gap-2">
                <input
                  type="number"
                  min={0}
                  placeholder="Millas"
                  value={miles || ""}
                  onChange={(e) => setMiles(Number(e.target.value) || 0)}
                  className="w-28 rounded-md border border-zinc-700 bg-zinc-950 px-2.5 py-1.5 text-xs font-bold"
                />
                <span className="text-xs font-bold text-zinc-300">{formatMoneyUsd(quote.freightUsd)}</span>
              </div>
            </div>

            <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-3">
              <p className="text-[10px] font-bold text-zinc-400">TARJA (INCLUYE LAVAMANOS)</p>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {([92, 74, 63] as const).map((size) => (
                  <button
                    key={size}
                    type="button"
                    onClick={() => onSelectSink(size)}
                    className={`rounded-lg border py-1.5 text-xs font-extrabold ${
                      sinkInches === size ? "border-red-500 bg-red-600/20 text-white" : "border-zinc-800 bg-zinc-950 text-zinc-400"
                    }`}
                  >
                    {size}"
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-3">
              <p className="text-[10px] font-bold tracking-wider text-zinc-400">FINANCIAMIENTO</p>
              <div className="mt-2 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setPaymentMode("cash")}
                  className={`rounded-lg border p-2.5 text-left ${
                    paymentMode === "cash" ? "border-red-500 bg-red-600/15" : "border-zinc-800 bg-zinc-950"
                  }`}
                >
                  <div className="text-xs font-bold">Contado</div>
                  <div className="text-[10px] text-zinc-400">Pago total</div>
                </button>
                <button
                  type="button"
                  disabled={!quote.rent2OwnEligible}
                  onClick={() => setPaymentMode("rent2own")}
                  className={`rounded-lg border p-2.5 text-left disabled:opacity-40 ${
                    paymentMode === "rent2own" ? "border-red-500 bg-red-600/15" : "border-zinc-800 bg-zinc-950"
                  }`}
                >
                  <div className="text-xs font-bold">Rent2Own</div>
                  <div className="text-[10px] text-zinc-400">
                    {quote.rent2OwnEligible ? "12' / 16' / 20'" : "No disponible"}
                  </div>
                </button>
              </div>

              {paymentMode === "rent2own" && quote.rent2OwnEligible && (
                <div className="mt-3 space-y-2 border-t border-zinc-800 pt-2.5">
                  <label className="block text-[10px] font-bold text-zinc-400">
                    DOWN PAYMENT PERSONALIZADO ($) · Mínimo{" "}
                    {formatMoneyUsd(Math.max(0, quote.totalCash - quote.financedAmount))}
                  </label>
                  <input
                    type="number"
                    value={customDownPayment ?? ""}
                    placeholder={String(Math.round(quote.downPaymentUsd))}
                    onChange={(e) =>
                      setCustomDownPayment(e.target.value ? Number(e.target.value) : undefined)
                    }
                    className="w-full rounded-md border border-zinc-700 bg-zinc-950 px-2.5 py-1.5 text-xs font-bold"
                  />
                  <button
                    type="button"
                    onClick={onOpenRent2OwnTable}
                    className="w-full rounded-lg border border-red-600/80 bg-red-600/15 py-2 text-xs font-extrabold text-red-400 hover:bg-red-600 hover:text-white"
                  >
                    Ver Tabla Rent2Own Actualizada
                  </button>
                </div>
              )}
            </div>
          </>
        )}

        {step === 5 && (
          <>
            <div>
              <h2 className="text-xl font-extrabold">Completa la cotización</h2>
              <p className="text-xs text-zinc-400">
                Los datos aparecen al instante en la vista previa del PDF y en el link 3D.
              </p>
            </div>
            <div className="space-y-3">
              <div>
                <label className="text-[10px] font-bold text-zinc-400">NOMBRE DEL CLIENTE</label>
                <input
                  type="text"
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                  placeholder="Ej. Luis Machado"
                  className="mt-1 w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold text-zinc-400">TELÉFONO</label>
                <input
                  type="tel"
                  value={clientPhone}
                  onChange={(e) => setClientPhone(e.target.value)}
                  placeholder="+1 555 123 4567"
                  className="mt-1 w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm"
                />
              </div>
              <p className="text-xs text-zinc-400">
                Asesor: <strong className="text-white">Tony Sanchez</strong>
              </p>

              <div className="grid grid-cols-2 gap-2 pt-2">
                <button
                  type="button"
                  onClick={onPrintPdf}
                  className="rounded-full bg-red-600 px-3 py-2.5 text-xs font-extrabold text-white hover:bg-red-700"
                >
                  Descargar PDF
                </button>
                <button
                  type="button"
                  onClick={onShareWhatsApp}
                  className="rounded-full border border-zinc-700 bg-zinc-900 px-3 py-2.5 text-xs font-extrabold text-white hover:bg-zinc-800"
                >
                  WhatsApp
                </button>
              </div>

              <button
                type="button"
                onClick={onGenerateShare3D}
                disabled={isSharing3D}
                className="w-full rounded-full bg-white px-4 py-2.5 text-xs font-extrabold text-black hover:bg-zinc-200 disabled:opacity-60"
              >
                {isSharing3D ? "Guardando enlace 3D..." : "Compartir vista 3D con cliente"}
              </button>

              {share3DUrl && (
                <div className="rounded-xl border border-zinc-700 bg-zinc-950 p-3">
                  <div className="flex items-center justify-between text-[10px] font-bold tracking-widest text-zinc-400">
                    <span>ENLACE DE SOLO VISTA 3D</span>
                    <div className="flex items-center gap-2">
                      <a
                        href={share3DUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="rounded bg-zinc-800 px-2 py-0.5 text-[10px] font-extrabold text-sky-400 hover:bg-zinc-700 hover:text-sky-300"
                      >
                        ABRIR
                      </a>
                      <button
                        type="button"
                        onClick={onCopyShare3D}
                        className="font-extrabold text-white hover:text-red-400"
                      >
                        {copiedShare3D ? "COPIADO ✓" : "COPIAR"}
                      </button>
                    </div>
                  </div>
                  <a
                    href={share3DUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-1.5 block break-all font-mono text-[10px] text-sky-400 underline hover:text-sky-300"
                  >
                    {share3DUrl}
                  </a>
                </div>
              )}

              {quote.rent2OwnEligible && (
                <button
                  type="button"
                  onClick={onOpenRent2OwnTable}
                  className="w-full rounded-full border border-red-600/80 bg-transparent px-3 py-2.5 text-xs font-extrabold text-red-400 hover:bg-red-600 hover:text-white"
                >
                  Calculadora Rent 2 Own (Tabla)
                </button>
              )}
            </div>
          </>
        )}
      </div>

      <div className="flex shrink-0 items-center justify-between border-t border-zinc-800 bg-[#0f1013] px-5 py-3">
        <button
          type="button"
          disabled={step === 1}
          onClick={() => setStep((step - 1) as QuoteStep)}
          className="rounded-full border border-zinc-700 px-4 py-2 text-xs font-bold hover:border-zinc-500 disabled:opacity-30"
        >
          ← Atrás
        </button>
        {step < 5 ? (
          <button
            type="button"
            onClick={() => setStep((step + 1) as QuoteStep)}
            className="rounded-full bg-white px-5 py-2 text-xs font-extrabold text-black hover:bg-zinc-200"
          >
            {step === 4 ? "Generar Cotización →" : "Continuar →"}
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setStep(4)}
            className="rounded-full border border-zinc-700 px-4 py-2 text-xs font-bold hover:border-zinc-500"
          >
            ← Volver a equipo
          </button>
        )}
      </div>
    </div>
  );
}