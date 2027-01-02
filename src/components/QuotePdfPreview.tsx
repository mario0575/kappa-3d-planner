import type { ReactNode } from "react";
import { formatMoneyUsd, type PaymentMode } from "../lib/kappa-quote";

export interface QuoteLineItem {
  qty: number;
  name: string;
  unitUsd: number;
}

interface QuotePdfPreviewQuote {
  freightUsd: number;
  downPaymentUsd: number;
  stateRule: {
    name: string;
    hub: string;
  };
  weeklyByTerm?: {
    years2: number;
    years3: number;
    years4: number;
  } | null;
}

interface QuotePdfPreviewProps {
  clientName: string;
  clientPhone: string;
  lengthFt: number;
  paymentMode: PaymentMode;
  quote: QuotePdfPreviewQuote;
  lineItems: QuoteLineItem[];
  plan2DSnapshot: ReactNode;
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
  "Tarja Comercial de Tres Compartimientos",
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
  const hasFreightLine = lineItems.some((li) => {
    const label = li.name.toLowerCase();
    return label.includes("envío") || label.includes("envio") || label.includes("freight");
  });

  const effectiveLines: QuoteLineItem[] =
    quote.freightUsd > 0 && !hasFreightLine
      ? [
          ...lineItems,
          {
            qty: 1,
            name: `Envío / Freight (${quote.stateRule.hub})`,
            unitUsd: quote.freightUsd,
          },
        ]
      : lineItems;

  const totalCashConEnvio = Math.max(
    0,
    Number(effectiveLines.reduce((acc, item) => acc + item.unitUsd * item.qty, 0).toFixed(2)),
  );
  const subtotalSinEnvio = Math.max(0, Number((totalCashConEnvio - quote.freightUsd).toFixed(2)));
  const todayStr = new Date().toLocaleDateString("es-MX", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

  return (
    <div className="mx-auto max-w-6xl space-y-6 rounded-xl border border-slate-200 bg-white p-6 text-slate-900 shadow-xl print:border-0 print:p-0 print:shadow-none">
      {/* Encabezado */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <p className="text-[10px] font-black tracking-[0.2em] text-red-600">
            TRAILERS PREMIUM · DESDE 2018
          </p>
          <h1 className="mt-0.5 text-2xl font-black tracking-tight">
            KAPPA FOOD TRAILERS<span className="text-red-600">.</span>
          </h1>
          <p className="text-[11px] text-slate-500">
            South Houston, TX · Stanton, CA · 830 244 8110 · kappafoodtrailers.com
          </p>
        </div>
        <div className="text-right">
          <span className="inline-block rounded bg-zinc-900 px-3 py-1 text-[11px] font-black tracking-widest text-white">
            COTIZACIÓN
          </span>
          <p className="mt-1.5 text-[11px] text-slate-500">Emitida {todayStr}</p>
        </div>
      </div>

      {/* Preparada para / por */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="flex items-center justify-between rounded-lg border border-slate-200 px-4 py-3">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-widest text-red-600">
              Preparada para
            </p>
            <p className="text-sm font-black text-slate-900">{clientName || "—"}</p>
          </div>
          <p className="font-mono text-xs text-slate-500">{clientPhone || "—"}</p>
        </div>
        <div className="flex items-center justify-between rounded-lg border border-slate-200 px-4 py-3">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500">
              Preparada por
            </p>
            <p className="text-sm font-black text-slate-900">Tony Sanchez</p>
          </div>
          <div className="text-right text-xs text-slate-500">
            <p className="font-mono">830 244 8110</p>
            <p>{quote.stateRule.name}</p>
          </div>
        </div>
      </div>

      {/* Cuerpo principal: Izquierda (01 Conceptos + 02 Equipo Incluido) | Derecha (03 Plano 2D + 04 Pago + 05 Resumen + 06 Por qué Kappa) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.35fr_1fr]">
        {/* Columna izquierda */}
        <div className="space-y-6">
          <section>
            <div className="mb-2 flex items-center justify-between">
              <h2 className="text-xs font-black uppercase tracking-wider text-slate-800">
                <span className="mr-1.5 text-red-600">01</span> Conceptos
              </h2>
              <span className="text-[11px] text-slate-400">{effectiveLines.length} líneas</span>
            </div>
            <div className="overflow-x-auto rounded-lg border border-slate-200">
              <table className="w-full text-left text-xs">
                <thead className="bg-zinc-900 text-[10px] font-black uppercase text-white">
                  <tr>
                    <th className="px-3 py-2">Cant</th>
                    <th className="px-3 py-2">Descripción</th>
                    <th className="px-3 py-2 text-right">Unit</th>
                    <th className="px-3 py-2 text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {effectiveLines.map((li, idx) => (
                    <tr key={`${li.name}-${idx}`} className={idx === 0 ? "bg-amber-50/60" : ""}>
                      <td className="px-3 py-2 font-mono font-bold">{li.qty}</td>
                      <td className="px-3 py-2 font-semibold text-slate-800">{li.name}</td>
                      <td className="px-3 py-2 text-right font-mono">{formatMoneyUsd(li.unitUsd)}</td>
                      <td className="px-3 py-2 text-right font-mono font-bold">
                        {formatMoneyUsd(li.unitUsd * li.qty)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section>
            <div className="mb-2 flex items-center justify-between">
              <h2 className="text-xs font-black uppercase tracking-wider text-slate-800">
                <span className="mr-1.5 text-red-600">02</span> Equipo Incluido
              </h2>
              <span className="text-[11px] text-slate-400">Estándar en cada construcción</span>
            </div>
            <div className="grid grid-cols-1 gap-3 rounded-lg border border-slate-200 p-3.5 sm:grid-cols-3">
              {[INCLUDED_COL_1, INCLUDED_COL_2, INCLUDED_COL_3].map((col, cIdx) => (
                <ul key={cIdx} className="space-y-2 text-[11px] leading-snug text-slate-600">
                  {col.map((txt) => (
                    <li key={txt} className="flex items-start gap-1.5">
                      <span className="mt-0.5 font-black text-red-600">✓</span>
                      <span>{txt}</span>
                    </li>
                  ))}
                </ul>
              ))}
            </div>
          </section>
        </div>

        {/* Columna derecha */}
        <div className="space-y-5">
          <section className="rounded-lg border border-slate-200 p-3.5">
            <div className="mb-2 flex items-center justify-between">
              <h2 className="text-xs font-black uppercase tracking-wider text-slate-800">
                <span className="mr-1.5 text-red-600">03</span> Plano 2D
              </h2>
              <span className="text-[10px] text-slate-400">8.5 × {lengthFt}&apos; · 1 cuadro = 1 ft</span>
            </div>
            <div className="flex justify-center overflow-x-auto">{plan2DSnapshot}</div>
          </section>

          <section className="rounded-lg border border-slate-200 p-4">
            <h2 className="text-xs font-black uppercase tracking-wider text-slate-800">
              <span className="mr-1.5 text-red-600">04</span> Forma de Pago
            </h2>
            <p className="mt-1.5 text-sm font-black text-slate-900">
              {paymentMode === "rent2own" ? "Rent2Own" : "Cash Purchase"}
            </p>
            <p className="text-[11px] text-slate-500">
              {paymentMode === "rent2own"
                ? `Enganche: ${formatMoneyUsd(quote.downPaymentUsd)}`
                : "Pago completo a la entrega."}
            </p>
            {paymentMode === "rent2own" && quote.weeklyByTerm && (
              <p className="mt-1 text-[11px] font-semibold text-slate-700">
                2y: ${quote.weeklyByTerm.years2}/wk · 3y: ${quote.weeklyByTerm.years3}/wk · 4y: $
                {quote.weeklyByTerm.years4}/wk
              </p>
            )}
          </section>

          <section className="overflow-hidden rounded-lg border border-slate-200">
            <div className="space-y-2 p-4 text-xs">
              <h2 className="font-black uppercase tracking-wider text-slate-800">
                <span className="mr-1.5 text-red-600">05</span> Resumen
              </h2>
              <div className="flex justify-between">
                <span className="text-slate-500">Subtotal de Equipo</span>
                <span className="font-mono font-bold">{formatMoneyUsd(subtotalSinEnvio)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Envío ({quote.stateRule.hub})</span>
                <span className="font-mono font-bold">{formatMoneyUsd(quote.freightUsd)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Impuestos</span>
                <span className="font-semibold text-slate-700">Se cotizan aparte</span>
              </div>
            </div>
            <div className="bg-zinc-900 px-4 py-3 text-white">
              <p className="text-[10px] font-bold uppercase tracking-widest text-zinc-400">
                Precio Total Contado
              </p>
              <p className="mt-0.5 font-mono text-2xl font-black">
                {formatMoneyUsd(totalCashConEnvio)}
              </p>
            </div>
          </section>

          <section className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-black uppercase tracking-wider text-slate-800">
                <span className="mr-1.5 text-red-600">06</span> Por qué Kappa
              </h2>
              <span className="text-[10px] text-slate-400">Diseñado para el servicio</span>
            </div>
            <div className="grid grid-cols-2 gap-2.5 text-[11px]">
              <div className="rounded-lg border border-slate-200 p-3">
                <p className="font-black text-slate-900">Materiales Premium</p>
                <p className="mt-0.5 text-slate-500">Lámina de aluminio, interior inoxidable.</p>
              </div>
              <div className="rounded-lg border border-slate-200 p-3">
                <p className="font-black text-slate-900">Listo para Salubridad</p>
                <p className="mt-0.5 text-slate-500">Cumple estándares de EE.UU.</p>
              </div>
              <div className="rounded-lg border border-slate-200 p-3">
                <p className="font-black text-slate-900">Flujo Optimizado</p>
                <p className="mt-0.5 text-slate-500">Servicio rápido y ergonómico.</p>
              </div>
              <div className="rounded-lg border border-slate-200 p-3">
                <p className="font-black text-slate-900">Probado en Fábrica</p>
                <p className="mt-0.5 text-slate-500">Control de calidad antes de entrega.</p>
              </div>
            </div>
          </section>
        </div>
      </div>

      {/* Pie */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-3 text-[10px] text-slate-500">
        <span>
          <strong className="text-red-600">GARANTÍA:</strong> 1 año en estructura y mano de obra.
        </span>
        <span>
          <strong className="text-red-600">ENTREGA:</strong> 4–6 semanas desde confirmación.
        </span>
      </div>
    </div>
  );
}
