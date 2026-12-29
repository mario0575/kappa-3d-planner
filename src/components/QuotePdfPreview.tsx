import { PaymentMode, QuoteCalculationResult, formatMoneyUsd } from "../lib/kappa-quote";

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
  plan2DSnapshot?: React.ReactNode;
}

const INCLUDED_COL_1 = [
  "Ejes con Suspensión y Freno Eléctrico",
  "Aislamiento Térmico de Lana Mineral (fibra de vidrio rosa o verde)",
  "Piso de Acero Antiderrapante Tipo Diamante",
  "Ventanas de Servicio",
  "Chasis y Marco Estructural de Acero Pesado",
  "Luces y Reflectores Exteriores de Demarcación",
  "Iluminación Interior LED",
  "Instalación Eléctrica Principal 220V",
  "Contactos Duplex Grado Comercial",
];

const INCLUDED_COL_2 = [
  "Jaula para Generador (Acero Tubular con Puerta con Cerradura)",
  "Tubería de Gas LP en Acero Negro con Válvulas de Cierre",
  "Regulador de Gas de Alta Presión",
  "Conexión Exterior de Gas LP",
  "Jaula Ventilada y Segura para Tanque de Gas LP",
  "Tanque de Agua Limpia de 30 Galones",
  "Tanque de Agua Sucia de 40 Galones",
  "Bomba de Agua 115V",
  "Calentador de Agua Eléctrico de 6 Galones",
];

const INCLUDED_COL_3 = [
  "Tubería PEX para Líneas de Agua Fría y Caliente",
  "Tarja Comercial de Tres Compartimentos",
  "Lavamanos con Dispensador de Jabón y Toallas",
  "Campana de Extracción Tipo Comercial",
  "Filtros Inox para Grasa Tipo Deflector",
  "Extractor de ½ HP",
  "Mesas de Trabajo de Acero Inoxidable",
  "Gabinetes Inferiores Cerrados",
];

export function QuotePdfPreview({
  clientName,
  clientPhone,
  lengthFt,
  paymentMode,
  quote,
  lineItems,
  plan2DSnapshot,
}: QuotePdfPreviewProps) {
  const today = new Date();
  const validUntil = new Date(today.getTime() + 15 * 24 * 60 * 60 * 1000);
  const fmtDate = (d: Date) =>
    d.toLocaleDateString("es-MX", { day: "2-digit", month: "short", year: "numeric" });

  return (
    <div className="mx-auto max-w-[940px] rounded-xl bg-white p-8 text-slate-900 shadow-xl print:max-w-none print:rounded-none print:p-4 print:shadow-none">
      {/* Encabezado */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-slate-900 pb-4">
        <div>
          <p className="text-[10px] font-extrabold tracking-widest text-red-600">
            TRAILERS PREMIUM · DESDE 2018
          </p>
          <h1 className="text-2xl font-black tracking-tight">
            KAPPA FOOD TRAILERS<span className="text-red-600">.</span>
          </h1>
          <p className="text-[11px] text-slate-500">
            South Houston, TX · Stanton, CA · 830 244 8110 · kappafoodtrailers.com
          </p>
        </div>
        <div className="text-right">
          <span className="inline-block rounded bg-slate-900 px-3 py-1 text-xs font-extrabold tracking-wider text-white">
            COTIZACIÓN
          </span>
          <p className="mt-1.5 text-[11px] text-slate-500">
            Emitida <strong>{fmtDate(today)}</strong> · Válida hasta <strong>{fmtDate(validUntil)}</strong>
          </p>
        </div>
      </div>

      {/* Preparada para / por */}
      <div className="mt-4 grid grid-cols-2 gap-4">
        <div className="rounded-lg border border-slate-200 border-l-4 border-l-red-600 p-3">
          <p className="text-[10px] font-bold tracking-wider text-slate-500">PREPARADA PARA</p>
          <p className="mt-0.5 text-sm font-extrabold">{clientName || "—"}</p>
          {clientPhone && <p className="text-xs text-slate-500">{clientPhone}</p>}
        </div>
        <div className="flex items-center justify-between rounded-lg border border-slate-200 border-l-4 border-l-slate-900 p-3">
          <div>
            <p className="text-[10px] font-bold tracking-wider text-slate-500">PREPARADA POR</p>
            <p className="mt-0.5 text-sm font-extrabold">Tony Sanchez</p>
          </div>
          <div className="text-right text-xs text-slate-500">
            <div>830 244 8110</div>
            <div className="font-semibold text-slate-700">{quote.stateRule.name}</div>
          </div>
        </div>
      </div>

      {/* Cuerpo 2 columnas */}
      <div className="mt-5 grid grid-cols-1 gap-6 md:grid-cols-[1.25fr_1fr]">
        {/* Columna izquierda: 01 Conceptos + 02 Equipo Incluido (3 columnas) */}
        <div className="space-y-5">
          <div>
            <div className="mb-2 flex items-center justify-between">
              <h2 className="text-xs font-black tracking-wider">
                <span className="mr-1.5 text-red-600">01</span> Conceptos
              </h2>
              <span className="text-[11px] text-slate-400">{lineItems.length} líneas</span>
            </div>
            <table className="w-full border-collapse text-xs">
              <thead>
                <tr className="bg-slate-900 text-left text-[10px] text-white">
                  <th className="px-2 py-1.5">CANT</th>
                  <th className="px-2 py-1.5">DESCRIPCIÓN</th>
                  <th className="px-2 py-1.5 text-right">UNIT</th>
                  <th className="px-2 py-1.5 text-right">TOTAL</th>
                </tr>
              </thead>
              <tbody>
                {lineItems.map((row, idx) => (
                  <tr key={idx} className="border-b border-slate-100">
                    <td className="px-2 py-2 font-bold">{row.qty}</td>
                    <td className="px-2 py-2 font-medium">{row.name}</td>
                    <td className="px-2 py-2 text-right text-slate-600">{formatMoneyUsd(row.unitUsd)}</td>
                    <td className="px-2 py-2 text-right font-extrabold">
                      {formatMoneyUsd(row.qty * row.unitUsd)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* 02 Equipo Incluido exacto en 3 tarjetas */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <h2 className="text-xs font-black tracking-wider">
                <span className="mr-1.5 text-red-600">02</span> Equipo Incluido
              </h2>
              <span className="text-[10px] text-slate-400">Estándar en cada construcción</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {[INCLUDED_COL_1, INCLUDED_COL_2, INCLUDED_COL_3].map((col, i) => (
                <ul
                  key={i}
                  className="space-y-1.5 rounded-lg border border-slate-200 bg-slate-50/70 p-2.5 text-[9.5px] leading-snug text-slate-700"
                >
                  {col.map((feat) => (
                    <li key={feat} className="flex items-start gap-1">
                      <span className="font-bold text-red-600">✓</span>
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              ))}
            </div>
          </div>
        </div>

        {/* Columna derecha: 03 Plano 2D + 04 Forma de Pago + 05 Resumen + 06 Por qué Kappa */}
        <div className="space-y-4">
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <h2 className="text-xs font-black tracking-wider">
                <span className="mr-1.5 text-red-600">03</span> Plano 2D
              </h2>
              <span className="text-[10px] text-slate-400">8.5 × {lengthFt}' · 1 cuadro = 1 ft</span>
            </div>
            <div className="flex items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-slate-50 p-2">
              {plan2DSnapshot}
            </div>
          </div>

          <div>
            <h2 className="mb-1.5 text-xs font-black tracking-wider">
              <span className="mr-1.5 text-red-600">04</span> Forma de Pago
            </h2>
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs">
              {paymentMode === "rent2own" && quote.weeklyByTerm ? (
                <>
                  <p className="font-extrabold">Rent2Own · 104 / 156 / 208 weeks</p>
                  <p className="mt-0.5 text-[10.5px] text-slate-500">
                    Monto fijo financiado por Rent2Own; el resto se paga como enganche.
                  </p>
                </>
              ) : (
                <>
                  <p className="font-extrabold">Cash Purchase (Contado)</p>
                  <p className="mt-0.5 text-[10.5px] text-slate-500">Pago completo a la entrega.</p>
                </>
              )}
            </div>
          </div>

          <div>
            <h2 className="mb-1.5 text-xs font-black tracking-wider">
              <span className="mr-1.5 text-red-600">05</span> Resumen
            </h2>
            <div className="overflow-hidden rounded-lg border border-slate-200">
              <div className="flex justify-between px-3 py-2 text-xs">
                <span className="text-slate-500">Subtotal de Equipo y Traila</span>
                <span className="font-bold">{formatMoneyUsd(quote.totalCash - quote.freightUsd)}</span>
              </div>
              {quote.freightUsd > 0 && (
                <div className="flex justify-between border-t border-slate-100 px-3 py-2 text-xs">
                  <span className="text-slate-500">Envío ({quote.stateRule.freightOrigin})</span>
                  <span className="font-bold">{formatMoneyUsd(quote.freightUsd)}</span>
                </div>
              )}
              <div className="flex justify-between border-t border-slate-100 px-3 py-1.5 text-xs">
                <span className="text-slate-500">Impuestos</span>
                <span className="font-semibold text-slate-700">Se cotizan aparte</span>
              </div>
              <div className="flex items-end justify-between bg-slate-950 px-3 py-3 text-white">
                <div>
                  <p className="text-[9.5px] font-bold tracking-wider text-slate-400">PRECIO TOTAL CONTADO</p>
                  <p className="text-xl font-black">{formatMoneyUsd(quote.totalCash)}</p>
                </div>
                {paymentMode === "rent2own" && quote.weeklyByTerm && (
                  <div className="text-right text-[10.5px]">
                    <div>
                      <span className="text-slate-400">Enganche </span>
                      <strong>{formatMoneyUsd(quote.downPaymentUsd)}</strong>
                    </div>
                    <div>
                      <span className="text-slate-400">Financiado </span>
                      <strong>{formatMoneyUsd(quote.financedAmount)}</strong>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {paymentMode === "rent2own" && quote.weeklyByTerm && quote.rent2OwnRow && (
              <div className="mt-2 rounded-lg border border-slate-200 p-2.5">
                <p className="text-[10px] font-extrabold text-slate-800">Rent2Own · Opciones de Pago Semanal</p>
                <p className="text-[9.5px] text-slate-500">
                  Monto Aprobado: <strong>{formatMoneyUsd(quote.rent2OwnRow.approvedAmount)}</strong>
                </p>
                <div className="mt-2 grid grid-cols-3 gap-1.5 text-center">
                  <div className="rounded border border-slate-200 bg-slate-50 py-1.5">
                    <div className="text-sm font-black text-red-600">${quote.weeklyByTerm.years2}</div>
                    <div className="text-[8.5px] font-bold text-slate-500">104 WK · 2 YR</div>
                  </div>
                  <div className="rounded border border-slate-200 bg-slate-50 py-1.5">
                    <div className="text-sm font-black text-red-600">${quote.weeklyByTerm.years3}</div>
                    <div className="text-[8.5px] font-bold text-slate-500">156 WK · 3 YR</div>
                  </div>
                  <div className="rounded border border-slate-200 bg-slate-50 py-1.5">
                    <div className="text-sm font-black text-red-600">${quote.weeklyByTerm.years4}</div>
                    <div className="text-[8.5px] font-bold text-slate-500">208 WK · 4 YR</div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* 06 Por qué Kappa */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <h2 className="text-xs font-black tracking-wider">
                <span className="mr-1.5 text-red-600">06</span> Por qué Kappa
              </h2>
              <span className="text-[10px] text-slate-400">Diseñado para el servicio</span>
            </div>
            <div className="grid grid-cols-2 gap-2 text-[9.5px]">
              <div className="rounded-lg border border-slate-200 p-2">
                <p className="font-extrabold text-slate-900">Materiales Premium</p>
                <p className="mt-0.5 text-slate-500">Lámina de aluminio, interior inoxidable, calidad comercial.</p>
              </div>
              <div className="rounded-lg border border-slate-200 p-2">
                <p className="font-extrabold text-slate-900">Listo para Salubridad</p>
                <p className="mt-0.5 text-slate-500">Cumple con los estándares de salubridad de EE. UU.</p>
              </div>
              <div className="rounded-lg border border-slate-200 p-2">
                <p className="font-extrabold text-slate-900">Flujo Optimizado</p>
                <p className="mt-0.5 text-slate-500">Equipo colocado para servicio rápido y ergonómico.</p>
              </div>
              <div className="rounded-lg border border-slate-200 p-2">
                <p className="font-extrabold text-slate-900">Probado en Fábrica</p>
                <p className="mt-0.5 text-slate-500">Cada traila pasa control de calidad antes de entrega.</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Pie de página */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-3 text-[10px] text-slate-500">
        <div>
          <strong className="text-red-600">GARANTÍA:</strong> 1 año en estructura y mano de obra.
        </div>
        <div>
          <strong className="text-slate-800">ENTREGA:</strong> 4–6 semanas desde confirmación · Envíos a todo EE. UU.
        </div>
      </div>
    </div>
  );
}