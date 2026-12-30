import type { ReactNode } from "react";
import {
  findNextRent2OwnRow,
  formatMoneyUsd,
  formatWholeUsd,
  PaymentMode,
  type QuoteCalculationResult,
} from "../lib/kappa-quote";
import type { Rent2OwnTermWeeks } from "./Rent2OwnSheetModal";

export interface QuoteLineItem {
  qty: number;
  name: string;
  unitUsd: number;
}

interface QuotePdfPreviewProps {
  clientName: string;
  clientPhone: string;
  lengthFt: number;
  paymentMode: PaymentMode;
  quote: QuoteCalculationResult;
  lineItems: QuoteLineItem[];
  plan2DSnapshot: ReactNode;
  sheetFinancedAmount?: number;
  sheetDownPayment?: number;
  termWeeks?: Rent2OwnTermWeeks;
  onTermWeeksChange?: (weeks: Rent2OwnTermWeeks) => void;
}

const INCLUDED_COLS = [
  [
    "Ejes con Suspensión y Freno Eléctrico",
    "Aislamiento Térmico de Lana Mineral (fibra de vidrio rosa o verde)",
    "Piso de Acero Antiderrapante Tipo Diamante",
    "Ventanas de Servicio",
    "Chasis y Marco Estructural de Acero Pesado",
    "Luces y Reflectores Exteriores de Demarcación",
    "Iluminación Interior LED",
    "Instalación Eléctrica Principal 220V",
    "Contactos Duplex Grado Comercial",
  ],
  [
    "Jaula para Generador (Acero Tubular con Puerta con Cerradura)",
    "Tubería de Gas LP en Acero Negro con Válvulas de Cierre",
    "Regulador de Gas de Alta Presión",
    "Jaula Ventilada y Segura para Tanque de Gas LP",
    "Tanque de Agua Limpia de 30 Galones",
    "Tanque de Agua Sucia de 40 Galones",
    "Bomba de Agua 115V",
    "Calentador de Agua Eléctrico de 6 Galones",
  ],
  [
    "Tubería PEX para Líneas de Agua Fría y Caliente",
    "Tarja Comercial de Tres Compartimientos",
    "Lavamanos con Dispensador de Jabón y Toallas",
    "Campana de Extracción Tipo Comercial",
    "Filtros Inox para Grasa Tipo Deflector",
    "Extractor de ½ HP",
    "Mesas de Trabajo de Acero Inoxidable",
    "Gabinetes Inferiores Cerrados",
  ],
];

const WHY_KAPPA = [
  { title: "Materiales Premium", desc: "Lámina de aluminio, interior inoxidable, calidad comercial." },
  { title: "Listo para Salubridad", desc: "Cumple con los estándares de salubridad de EE. UU." },
  { title: "Flujo Optimizado", desc: "Equipo colocado para servicio rápido y ergonómico." },
  { title: "Probado en Fábrica", desc: "Cada traila pasa control de calidad antes de entrega." },
];

export function QuotePdfPreview({
  clientName,
  clientPhone,
  lengthFt,
  paymentMode,
  quote,
  lineItems,
  plan2DSnapshot,
  sheetFinancedAmount,
  sheetDownPayment,
  termWeeks,
  onTermWeeksChange,
}: QuotePdfPreviewProps) {
  const today = new Date();
  const validUntil = new Date(today.getTime() + 15 * 24 * 60 * 60 * 1000);
  const fmtDate = (d: Date) =>
    d.toLocaleDateString("es-MX", { day: "2-digit", month: "short", year: "numeric" });

  const effectiveFinanced =
    sheetFinancedAmount !== undefined ? sheetFinancedAmount : quote.financedAmount;
  const effectiveDownPayment =
    sheetDownPayment !== undefined ? sheetDownPayment : quote.downPaymentUsd;
  const r2oRow =
    paymentMode === "rent2own" && quote.rent2OwnEligible
      ? findNextRent2OwnRow(effectiveFinanced)
      : quote.rent2OwnRow;

  return (
    <div className="mx-auto max-w-[1060px] rounded-xl bg-white p-7 text-slate-900 shadow-2xl print:max-w-none print:rounded-none print:p-4 print:shadow-none">
      {/* Encabezado */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-red-600 pb-4">
        <div>
          <div className="text-2xl font-black tracking-tight text-slate-950">
            KAPPA FOOD TRAILERS<span className="text-red-600">.</span>
          </div>
          <div className="mt-0.5 text-xs text-slate-500">
            South Houston, TX · Stanton, CA · 830 244 8110 · kappafoodtrailers.com
          </div>
        </div>
        <div className="text-right text-xs text-slate-500">
          <div>
            Emitida <strong className="text-slate-800">{fmtDate(today)}</strong> · Válida hasta{" "}
            <strong className="text-slate-800">{fmtDate(validUntil)}</strong>
          </div>
        </div>
      </div>

      {/* Preparada para / por */}
      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="rounded-lg border border-slate-200 px-4 py-2.5">
          <div className="text-[10px] font-extrabold tracking-widest text-red-600">
            PREPARADA PARA
          </div>
          <div className="text-sm font-black text-slate-900">
            {clientName.trim() || `${lengthFt}ft ${quote.stateRule.name}`}
          </div>
          {clientPhone && <div className="text-xs text-slate-500">{clientPhone}</div>}
        </div>
        <div className="flex items-center justify-between rounded-lg border border-slate-200 px-4 py-2.5">
          <div>
            <div className="text-[10px] font-extrabold tracking-widest text-slate-400">
              PREPARADA POR
            </div>
            <div className="text-sm font-black text-slate-900">Tony Sanchez</div>
          </div>
          <div className="text-right text-xs text-slate-500">
            <div>830 244 8110</div>
            <div>{quote.stateRule.name}</div>
          </div>
        </div>
      </div>

      {/* Cuerpo 2 columnas */}
      <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-[1.15fr_0.85fr]">
        {/* Columna izquierda */}
        <div>
          <div className="mb-2 flex items-baseline justify-between border-b border-slate-900 pb-1">
            <h3 className="text-xs font-black tracking-wide text-slate-900">
              <span className="mr-1.5 text-red-600">01</span>Conceptos
            </h3>
            <span className="text-[11px] text-slate-400">{lineItems.length} líneas</span>
          </div>

          <table className="w-full border-collapse text-xs">
            <thead>
              <tr className="bg-slate-900 text-[10px] font-extrabold uppercase tracking-wider text-white">
                <th className="px-2.5 py-2 text-left">Cant</th>
                <th className="px-2.5 py-2 text-left">Descripción</th>
                <th className="px-2.5 py-2 text-right">Unit</th>
                <th className="px-2.5 py-2 text-right">Total</th>
              </tr>
            </thead>
            <tbody>
              {lineItems.map((line, idx) => (
                <tr key={idx} className="border-b border-slate-200">
                  <td className="px-2.5 py-2 font-bold text-slate-700">{line.qty}</td>
                  <td className="px-2.5 py-2 font-medium text-slate-900">{line.name}</td>
                  <td className="px-2.5 py-2 text-right text-slate-600">
                    {formatMoneyUsd(line.unitUsd)}
                  </td>
                  <td className="px-2.5 py-2 text-right font-extrabold text-slate-950">
                    {formatMoneyUsd(line.qty * line.unitUsd)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="mt-6">
            <div className="mb-2 flex items-baseline justify-between border-b border-slate-900 pb-1">
              <h3 className="text-xs font-black tracking-wide text-slate-900">
                <span className="mr-1.5 text-red-600">02</span>Equipo Incluido
              </h3>
              <span className="text-[11px] text-slate-400">Estándar en cada construcción</span>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {INCLUDED_COLS.map((col, cIdx) => (
                <div key={cIdx} className="rounded-lg border border-slate-200 p-3">
                  <ul className="space-y-1.5 text-[11px] leading-snug text-slate-700">
                    {col.map((txt) => (
                      <li key={txt} className="flex items-start gap-1.5">
                        <span className="mt-0.5 font-black text-red-600">✓</span>
                        <span>{txt}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Columna derecha */}
        <div className="space-y-5">
          <div>
            <div className="mb-2 flex items-baseline justify-between border-b border-slate-900 pb-1">
              <h3 className="text-xs font-black tracking-wide text-slate-900">
                <span className="mr-1.5 text-red-600">03</span>Plano 2D
              </h3>
              <span className="text-[11px] text-slate-400">
                8.5 × {lengthFt}' · 1 cuadro = 1 ft
              </span>
            </div>
            <div className="flex items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-slate-50/60 p-3">
              {plan2DSnapshot}
            </div>
          </div>

          {/* 04 FORMA DE PAGO */}
          <div>
            <div className="mb-2 flex items-baseline justify-between border-b border-slate-900 pb-1">
              <h3 className="text-xs font-black tracking-wide text-slate-900">
                <span className="mr-1.5 text-red-600">04</span>Forma de Pago
              </h3>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50/70 px-4 py-3">
              {paymentMode === "rent2own" && r2oRow ? (
                <>
                  <div className="text-sm font-black text-slate-950">
                    Rent2Own · 104 / 156 / 208 weeks
                  </div>
                  <div className="mt-0.5 text-[11px] text-slate-500">
                    Monto fijo financiado por Rent2Own; el resto se paga como enganche.
                  </div>
                </>
              ) : (
                <>
                  <div className="text-sm font-black text-slate-950">Contado (Pago Total)</div>
                  <div className="mt-0.5 text-[11px] text-slate-500">
                    Liquidación directa de fábrica.
                  </div>
                </>
              )}
            </div>
          </div>

          {/* 05 RESUMEN */}
          <div>
            <div className="mb-2 flex items-baseline justify-between border-b border-slate-900 pb-1">
              <h3 className="text-xs font-black tracking-wide text-slate-900">
                <span className="mr-1.5 text-red-600">05</span>Resumen
              </h3>
            </div>

            <div className="overflow-hidden rounded-lg border border-slate-200">
              <div className="flex items-center justify-between border-b border-slate-100 px-4 py-2 text-xs">
                <span className="text-slate-600">Subtotal de Equipo</span>
                <span className="font-extrabold text-slate-900">
                  {formatWholeUsd(quote.totalCash)}
                </span>
              </div>
              <div className="flex items-center justify-between px-4 py-2 text-xs">
                <span className="text-slate-600">Impuestos</span>
                <span className="font-bold text-slate-900">Se cotizan aparte</span>
              </div>

              <div className="flex items-center justify-between border-t-2 border-red-600 bg-slate-950 px-4 py-3 text-white">
                <div>
                  <div className="text-[9px] font-extrabold uppercase tracking-widest text-slate-400">
                    PRECIO TOTAL CONTADO
                  </div>
                  <div className="text-2xl font-black tracking-tight">
                    {formatWholeUsd(quote.totalCash)}
                  </div>
                </div>
                {paymentMode === "rent2own" && r2oRow && (
                  <div className="space-y-0.5 text-right text-xs">
                    <div>
                      <span className="text-slate-400">Enganche </span>
                      <strong className="font-black text-white">
                        {formatWholeUsd(effectiveDownPayment)}
                      </strong>
                    </div>
                    <div>
                      <span className="text-slate-400">Financiado </span>
                      <strong className="font-black text-white">
                        {formatWholeUsd(effectiveFinanced)}
                      </strong>
                    </div>
                  </div>
                )}
              </div>

              {paymentMode === "rent2own" && r2oRow && (
                <div className="border-t border-slate-200 bg-slate-50/70 px-4 py-3">
                  <div className="text-[11px] font-extrabold text-slate-900">
                    Rent2Own · Opciones de Pago Semanal
                  </div>
                  <div className="mt-0.5 text-[10px] text-slate-500">
                    Monto Aprobado:{" "}
                    <strong className="text-slate-800">
                      {formatWholeUsd(r2oRow.approvedAmount)}
                    </strong>
                  </div>

                  <div className="mt-2.5 grid grid-cols-3 gap-2">
                    {(
                      [
                        { weeks: 104 as const, amount: r2oRow.wk104, label: "104 WK · 2 YR" },
                        { weeks: 156 as const, amount: r2oRow.wk156, label: "156 WK · 3 YR" },
                        { weeks: 208 as const, amount: r2oRow.wk208, label: "208 WK · 4 YR" },
                      ] as const
                    ).map((opt) => {
                      const isSelected = termWeeks === opt.weeks;
                      return (
                        <button
                          key={opt.weeks}
                          type="button"
                          onClick={() => onTermWeeksChange?.(opt.weeks)}
                          className={`rounded-lg border px-2 py-2 text-center transition ${
                            isSelected
                              ? "border-red-600 bg-red-50/70 ring-1 ring-red-600"
                              : "border-slate-200 bg-white hover:border-slate-300"
                          }`}
                        >
                          <div className="text-base font-black text-red-600">${opt.amount}</div>
                          <div className="mt-0.5 text-[9px] font-bold tracking-wider text-slate-500">
                            {opt.label}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* 06 POR QUÉ KAPPA */}
          <div>
            <div className="mb-2 flex items-baseline justify-between border-b border-slate-900 pb-1">
              <h3 className="text-xs font-black tracking-wide text-slate-900">
                <span className="mr-1.5 text-red-600">06</span>Por qué Kappa
              </h3>
              <span className="text-[11px] text-slate-400">Diseñado para el servicio</span>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              {WHY_KAPPA.map((box) => (
                <div key={box.title} className="rounded-lg border border-slate-200 p-2.5">
                  <div className="text-xs font-black text-slate-900">{box.title}</div>
                  <div className="mt-0.5 text-[10px] leading-snug text-slate-500">{box.desc}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Pie */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t-2 border-red-600 pt-3 text-[11px]">
        <div>
          <strong className="text-red-600">GARANTÍA:</strong> 1 año en estructura y mano de obra.
        </div>
        <div className="text-slate-500">
          <strong className="text-slate-800">ENTREGA:</strong> 4–6 semanas desde confirmación · Envíos a todo EE. UU.
        </div>
      </div>
    </div>
  );
}
