import type { ReactNode } from "react";
import type { KappaQuoteResult, PaymentMode } from "../lib/kappa-quote";
import { formatMoneyUsd } from "../lib/kappa-quote";

export interface QuoteLineItem {
  qty: number;
  name: string;
  unitUsd: number;
}

const INCLUDED_COLUMNS: string[][] = [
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
    "Conexión Exterior de Gas LP",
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
}: {
  clientName: string;
  clientPhone: string;
  lengthFt: number;
  paymentMode: PaymentMode;
  quote: KappaQuoteResult;
  lineItems: QuoteLineItem[];
  plan2DSnapshot: ReactNode;
}) {
  const today = new Date();
  const validUntil = new Date(today.getTime() + 15 * 24 * 60 * 60 * 1000);
  const fmtDate = (d: Date) =>
    d.toLocaleDateString("es-MX", { day: "2-digit", month: "short", year: "numeric" });

  const subtotal = lineItems.reduce((acc, item) => acc + item.qty * item.unitUsd, 0);

  return (
    <div id="kappa-quote-print-root" className="mx-auto w-full max-w-[980px] rounded-xl bg-white p-5 text-slate-900 shadow-2xl">
      <style>{`
        @media print {
          html, body {
            background: #ffffff !important;
            margin: 0 !important;
            padding: 0 !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          @page {
            size: letter portrait;
            margin: 0.25in;
          }
          body * {
            visibility: hidden !important;
          }
          #kappa-quote-print-root,
          #kappa-quote-print-root * {
            visibility: visible !important;
          }
          #kappa-quote-print-root {
            position: fixed !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            max-width: none !important;
            margin: 0 !important;
            padding: 8px !important;
            box-shadow: none !important;
            border-radius: 0 !important;
            background: #ffffff !important;
          }
          .kappa-two-col {
            display: table !important;
            width: 100% !important;
            table-layout: fixed !important;
            border-spacing: 14px 0 !important;
            margin-left: -14px !important;
            margin-right: -14px !important;
          }
          .kappa-col {
            display: table-cell !important;
            vertical-align: top !important;
            width: 50% !important;
          }
          .kappa-nobreak {
            break-inside: avoid !important;
            page-break-inside: avoid !important;
          }
          .kappa-dark-box {
            background-color: #0f172a !important;
            color: #ffffff !important;
          }
        }
      `}</style>

      {/* Encabezado */}
      <div className="kappa-nobreak flex flex-wrap items-start justify-between gap-3 border-b-2 border-slate-900 pb-3">
        <div>
          <p className="text-[10px] font-black uppercase tracking-[0.18em] text-red-600">
            Trailers Premium · Desde 2018
          </p>
          <h1 className="text-2xl font-black tracking-tight text-slate-950">
            KAPPA FOOD TRAILERS<span className="text-red-600">.</span>
          </h1>
          <p className="text-[11px] text-slate-600">
            South Houston, TX · Stanton, CA · 830 244 8110 · kappafoodtrailers.com
          </p>
        </div>
        <div className="text-right">
          <span
            className="kappa-dark-box inline-block rounded px-3 py-1 text-[11px] font-black tracking-wider text-white"
            style={{ backgroundColor: "#0f172a", color: "#ffffff" }}
          >
            COTIZACIÓN
          </span>
          <p className="mt-1.5 text-[11px] text-slate-600">
            Emitida <strong>{fmtDate(today)}</strong> · Válida hasta <strong>{fmtDate(validUntil)}</strong>
          </p>
        </div>
      </div>

      {/* Preparada para / por */}
      <div className="kappa-two-col mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
        <div className="kappa-col kappa-nobreak rounded-lg border border-slate-300 border-l-4 border-l-red-600 px-3.5 py-2">
          <p className="text-[9px] font-black uppercase tracking-wider text-slate-500">Preparada para</p>
          <p className="text-sm font-extrabold text-slate-900">{clientName.trim() || "—"}</p>
          {clientPhone.trim() && <p className="text-[11px] text-slate-600">{clientPhone.trim()}</p>}
        </div>
        <div className="kappa-col kappa-nobreak rounded-lg border border-slate-300 px-3.5 py-2">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[9px] font-black uppercase tracking-wider text-slate-500">Preparada por</p>
              <p className="text-sm font-extrabold text-slate-900">Tony Sanchez</p>
            </div>
            <div className="text-right text-[11px] text-slate-600">
              <div>830 244 8110</div>
              <div>{quote.stateRule.name}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Cuerpo principal en 2 columnas */}
      <div className="kappa-two-col mt-4 grid grid-cols-1 gap-5 md:grid-cols-2">
        {/* Columna izquierda: 01 Conceptos + 02 Equipo Incluido */}
        <div className="kappa-col space-y-4">
          <section className="kappa-nobreak">
            <div className="mb-1.5 flex items-baseline justify-between border-b border-red-600 pb-0.5">
              <h2 className="text-xs font-black text-slate-900">
                <span className="mr-1.5 text-red-600">01</span>Conceptos
              </h2>
              <span className="text-[10px] text-slate-500">{lineItems.length} líneas</span>
            </div>
            <table className="w-full border-collapse text-[11px]">
              <thead>
                <tr className="kappa-dark-box text-white" style={{ backgroundColor: "#0f172a", color: "#ffffff" }}>
                  <th className="px-2 py-1 text-left font-bold">CANT</th>
                  <th className="px-2 py-1 text-left font-bold">DESCRIPCIÓN</th>
                  <th className="px-2 py-1 text-right font-bold">UNIT</th>
                  <th className="px-2 py-1 text-right font-bold">TOTAL</th>
                </tr>
              </thead>
              <tbody>
                {lineItems.map((row, idx) => (
                  <tr key={`${row.name}-${idx}`} className="border-b border-slate-200">
                    <td className="px-2 py-1 font-bold">{row.qty}</td>
                    <td className="px-2 py-1 text-slate-800">{row.name}</td>
                    <td className="px-2 py-1 text-right text-slate-700">{formatMoneyUsd(row.unitUsd)}</td>
                    <td className="px-2 py-1 text-right font-extrabold text-slate-950">
                      {formatMoneyUsd(row.qty * row.unitUsd)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          <section className="kappa-nobreak mt-4">
            <div className="mb-1.5 flex items-baseline justify-between border-b border-red-600 pb-0.5">
              <h2 className="text-xs font-black text-slate-900">
                <span className="mr-1.5 text-red-600">02</span>Equipo Incluido
              </h2>
              <span className="text-[10px] text-slate-500">Estándar en cada construcción</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {INCLUDED_COLUMNS.map((col, cIdx) => (
                <ul
                  key={cIdx}
                  className="space-y-1 rounded-lg border border-slate-200 p-2 text-[9px] leading-snug text-slate-700"
                >
                  {col.map((feat) => (
                    <li key={feat} className="flex gap-1">
                      <span className="font-black text-red-600">✓</span>
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              ))}
            </div>
          </section>
        </div>

        {/* Columna derecha: 03 Plano 2D + 04 Forma de Pago + 05 Resumen + 06 Por qué Kappa */}
        <div className="kappa-col space-y-4">
          <section className="kappa-nobreak">
            <div className="mb-1.5 flex items-baseline justify-between border-b border-red-600 pb-0.5">
              <h2 className="text-xs font-black text-slate-900">
                <span className="mr-1.5 text-red-600">03</span>Plano 2D
              </h2>
              <span className="text-[10px] text-slate-500">8.5 × {lengthFt}' · 1 cuadro = 1 ft</span>
            </div>
            <div className="flex items-center justify-center overflow-hidden rounded-lg border border-slate-300 bg-slate-50/70 p-2">
              {plan2DSnapshot}
            </div>
          </section>

          <section className="kappa-nobreak mt-4">
            <div className="mb-1.5 border-b border-red-600 pb-0.5">
              <h2 className="text-xs font-black text-slate-900">
                <span className="mr-1.5 text-red-600">04</span>Forma de Pago
              </h2>
            </div>
            <div className="rounded-lg border border-slate-200 px-3 py-2 text-[11px]">
              {paymentMode === "rent2own" && quote.weeklyByTerm ? (
                <>
                  <p className="font-extrabold text-slate-900">Rent2Own (Financiado)</p>
                  <p className="text-slate-600">
                    Enganche {formatMoneyUsd(quote.downPaymentUsd)} · 2y ${quote.weeklyByTerm.years2}/sem · 3y ${quote.weeklyByTerm.years3}/sem · 4y ${quote.weeklyByTerm.years4}/sem
                  </p>
                </>
              ) : (
                <>
                  <p className="font-extrabold text-slate-900">Cash Purchase (Contado)</p>
                  <p className="text-slate-600">Pago completo a la entrega.</p>
                </>
              )}
            </div>
          </section>

          <section className="kappa-nobreak mt-4">
            <div className="mb-1.5 border-b border-red-600 pb-0.5">
              <h2 className="text-xs font-black text-slate-900">
                <span className="mr-1.5 text-red-600">05</span>Resumen
              </h2>
            </div>
            <div className="overflow-hidden rounded-lg border border-slate-200 text-xs">
              <div className="flex justify-between border-b border-slate-200 px-3 py-1.5">
                <span className="text-slate-700">Subtotal de Equipo y Traila</span>
                <span className="font-extrabold text-slate-950">{formatMoneyUsd(subtotal)}</span>
              </div>
              <div className="flex justify-between px-3 py-1.5">
                <span className="text-slate-700">Impuestos</span>
                <span className="font-bold text-slate-800">Se cotizan aparte</span>
              </div>
              <div
                className="kappa-dark-box px-3.5 py-2.5 text-white"
                style={{ backgroundColor: "#0f172a", color: "#ffffff" }}
              >
                <p className="text-[9px] font-bold uppercase tracking-widest text-slate-300">
                  Precio Total Contado
                </p>
                <p className="text-xl font-black">{formatMoneyUsd(quote.totalCash)}</p>
              </div>
            </div>
          </section>

          <section className="kappa-nobreak mt-4">
            <div className="mb-1.5 flex items-baseline justify-between border-b border-red-600 pb-0.5">
              <h2 className="text-xs font-black text-slate-900">
                <span className="mr-1.5 text-red-600">06</span>Por qué Kappa
              </h2>
              <span className="text-[10px] text-slate-500">Diseñado para el servicio</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {WHY_KAPPA.map((card) => (
                <div key={card.title} className="rounded-lg border border-slate-200 px-2.5 py-1.5">
                  <p className="text-[10px] font-extrabold text-slate-900">{card.title}</p>
                  <p className="text-[9px] leading-tight text-slate-600">{card.desc}</p>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>

      {/* Pie de página */}
      <div className="kappa-nobreak mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-300 pt-2 text-[10px] text-slate-700">
        <span>
          <strong className="text-red-600">GARANTÍA:</strong> 1 año en estructura y mano de obra.
        </span>
        <span>
          <strong>ENTREGA:</strong> 4–6 semanas desde confirmación · Envíos a todo EE. UU.
        </span>
      </div>
    </div>
  );
}
