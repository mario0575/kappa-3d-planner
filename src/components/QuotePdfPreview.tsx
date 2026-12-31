import { formatMoneyUsd, type QuoteCalculation } from "../lib/kappa-quote";

export interface QuoteLineItem {
  qty: number;
  name: string;
  unitUsd: number;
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
  paymentMode: "cash" | "rent2own";
  quote: QuoteCalculation;
  lineItems: QuoteLineItem[];
  plan2DSnapshot: React.ReactNode;
}) {
  const today = new Date();
  const validUntil = new Date(today.getTime() + 15 * 24 * 60 * 60 * 1000);
  const fmtDate = (d: Date) =>
    d.toLocaleDateString("es-MX", { day: "2-digit", month: "short", year: "numeric" });

  const subtotalUsd = lineItems.reduce((acc, l) => acc + l.unitUsd * l.qty, 0);

  return (
    <div id="quote-pdf-print-root" className="mx-auto w-full max-w-[1120px] bg-white text-slate-900 shadow-2xl print:max-w-none print:shadow-none">
      <style media="print">{`
        @page {
          size: letter portrait;
          margin: 5mm;
        }
        @media print {
          #quote-pdf-print-root {
            width: 100% !important;
            max-width: none !important;
            box-shadow: none !important;
            zoom: 0.66;
            break-inside: avoid !important;
            page-break-inside: avoid !important;
          }
          #quote-pdf-grid {
            display: grid !important;
            grid-template-columns: 1.28fr 0.92fr !important;
            gap: 16px !important;
            align-items: start !important;
          }
          #quote-included-grid {
            display: grid !important;
            grid-template-columns: repeat(3, minmax(0, 1fr)) !important;
            gap: 8px !important;
          }
          #quote-why-grid {
            display: grid !important;
            grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
            gap: 8px !important;
          }
        }
      `}</style>

      <div className="px-7 py-6 print:px-4 print:py-3">
        {/* Encabezado */}
        <div className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-slate-900 pb-3">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-14 items-center justify-center rounded border border-slate-300 bg-slate-100 text-[10px] font-black tracking-wider text-slate-800">
              KAPPA
            </div>
            <div>
              <p className="text-[10px] font-extrabold tracking-[0.2em] text-red-600">
                TRAILERS PREMIUM · DESDE 2018
              </p>
              <h1 className="text-2xl font-black tracking-tight text-slate-950">
                KAPPA FOOD TRAILERS<span className="text-red-600">.</span>
              </h1>
              <p className="text-[11px] text-slate-500">
                South Houston, TX · Stanton, CA · 830 244 8110 · kappafoodtrailers.com
              </p>
            </div>
          </div>

          <div className="text-right">
            <span className="inline-block rounded bg-slate-950 px-3 py-1 text-[10px] font-black tracking-[0.18em] text-white">
              COTIZACIÓN
            </span>
            <p className="mt-1.5 text-[11px] text-slate-500">
              Emitida <strong className="text-slate-800">{fmtDate(today)}</strong> · Válida hasta{" "}
              <strong className="text-slate-800">{fmtDate(validUntil)}</strong>
            </p>
          </div>
        </div>

        {/* Preparada para / por */}
        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2 print:grid-cols-2">
          <div className="rounded-lg border-l-4 border-red-600 border-y border-r border-slate-200 bg-white px-4 py-2.5">
            <p className="text-[9px] font-extrabold tracking-[0.18em] text-slate-400">
              PREPARADA PARA
            </p>
            <p className="mt-0.5 text-sm font-black text-slate-950">
              {clientName.trim() || "Cliente"}
            </p>
            {clientPhone.trim() && (
              <p className="text-[11px] text-slate-500">{clientPhone.trim()}</p>
            )}
          </div>

          <div className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 flex items-center justify-between">
            <div>
              <p className="text-[9px] font-extrabold tracking-[0.18em] text-slate-400">
                PREPARADA POR
              </p>
              <p className="mt-0.5 text-sm font-black text-slate-950">Tony Sanchez</p>
            </div>
            <div className="text-right text-[11px] text-slate-500">
              <div>830 244 8110</div>
              <div>{quote.stateRule.name}</div>
            </div>
          </div>
        </div>

        {/* Cuerpo principal en 2 columnas */}
        <div id="quote-pdf-grid" className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-[1.28fr_0.92fr]">
          {/* Columna izquierda: 01 Conceptos + 02 Equipo Incluido */}
          <div className="space-y-5">
            <section>
              <div className="mb-2 flex items-baseline justify-between">
                <h2 className="text-xs font-black text-slate-950">
                  <span className="mr-1.5 text-red-600">01</span>Conceptos
                </h2>
                <span className="text-[10px] text-slate-400">{lineItems.length} líneas</span>
              </div>

              <div className="overflow-hidden rounded-lg border border-slate-200">
                <table className="w-full border-collapse text-left text-[11px]">
                  <thead>
                    <tr className="bg-slate-950 text-[9.5px] font-extrabold uppercase tracking-wider text-white">
                      <th className="px-2.5 py-2 w-12">CANT</th>
                      <th className="px-2.5 py-2">DESCRIPCIÓN</th>
                      <th className="px-2.5 py-2 text-right w-24">UNIT</th>
                      <th className="px-2.5 py-2 text-right w-24">TOTAL</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {lineItems.map((line, idx) => (
                      <tr key={`${line.name}-${idx}`} className={idx === 0 ? "bg-amber-50/70" : "bg-white"}>
                        <td className="px-2.5 py-2 font-black text-slate-900">{line.qty}</td>
                        <td className="px-2.5 py-2">
                          <div className="font-bold text-slate-900">{line.name}</div>
                          {idx === 0 && (
                            <div className="text-[10px] text-slate-500">
                              Traila cerrada Kappa lista para cocina
                            </div>
                          )}
                        </td>
                        <td className="px-2.5 py-2 text-right text-slate-700">
                          {formatMoneyUsd(line.unitUsd)}
                        </td>
                        <td className="px-2.5 py-2 text-right font-black text-slate-950">
                          {formatMoneyUsd(line.unitUsd * line.qty)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <section>
              <div className="mb-2 flex items-baseline justify-between">
                <h2 className="text-xs font-black text-slate-950">
                  <span className="mr-1.5 text-red-600">02</span>Equipo Incluido
                </h2>
                <span className="text-[10px] text-slate-400">Estándar en cada construcción</span>
              </div>

              <div id="quote-included-grid" className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                {INCLUDED_COLS.map((col, cIdx) => (
                  <ul
                    key={cIdx}
                    className="space-y-1.5 rounded-lg border border-slate-200 bg-slate-50/70 p-2.5 text-[10px] leading-snug text-slate-700"
                  >
                    {col.map((txt) => (
                      <li key={txt} className="flex items-start gap-1.5">
                        <span className="mt-0.5 font-bold text-red-600">✓</span>
                        <span>{txt}</span>
                      </li>
                    ))}
                  </ul>
                ))}
              </div>
            </section>
          </div>

          {/* Columna derecha: 03 Plano 2D + 04 Forma de Pago + 05 Resumen + 06 Por qué Kappa */}
          <div className="space-y-4">
            <section>
              <div className="mb-1.5 flex items-baseline justify-between">
                <h2 className="text-xs font-black text-slate-950">
                  <span className="mr-1.5 text-red-600">03</span>Plano 2D
                </h2>
                <span className="text-[10px] text-slate-400">
                  8.5 × {lengthFt}' · 1 cuadro = 1 ft
                </span>
              </div>
              <div className="flex items-center justify-center rounded-lg border border-slate-200 bg-white p-2">
                {plan2DSnapshot}
              </div>
            </section>

            <section>
              <h2 className="mb-1.5 text-xs font-black text-slate-950">
                <span className="mr-1.5 text-red-600">04</span>Forma de Pago
              </h2>
              <div className="rounded-lg border border-slate-200 bg-slate-50/70 px-3.5 py-2.5">
                <div className="text-xs font-black text-slate-950">
                  {paymentMode === "rent2own" ? "Rent2Own Financing" : "Cash Purchase"}
                </div>
                <div className="text-[10px] text-slate-500">
                  {paymentMode === "rent2own"
                    ? `Enganche ${formatMoneyUsd(quote.downPaymentUsd)} · Sujeto a aprobación`
                    : "Pago completo a la entrega."}
                </div>
              </div>
            </section>

            <section>
              <h2 className="mb-1.5 text-xs font-black text-slate-950">
                <span className="mr-1.5 text-red-600">05</span>Resumen
              </h2>
              <div className="overflow-hidden rounded-lg border border-slate-200">
                <div className="flex items-center justify-between border-b border-slate-200 bg-white px-3.5 py-2 text-[11px]">
                  <span className="text-slate-500">Subtotal de Equipo</span>
                  <span className="font-bold text-slate-900">{formatMoneyUsd(subtotalUsd)}</span>
                </div>
                <div className="flex items-center justify-between bg-white px-3.5 py-2 text-[11px]">
                  <span className="text-slate-500">Impuestos</span>
                  <span className="font-bold text-slate-700">Se cotizan aparte</span>
                </div>
                <div className="flex items-center justify-between bg-slate-950 px-3.5 py-3 text-white">
                  <div>
                    <div className="text-[9px] font-extrabold tracking-[0.18em] text-slate-400">
                      PRECIO TOTAL CONTADO
                    </div>
                    <div className="text-xl font-black">{formatMoneyUsd(quote.totalCash)}</div>
                  </div>
                </div>
              </div>
            </section>

            <section>
              <div className="mb-1.5 flex items-baseline justify-between">
                <h2 className="text-xs font-black text-slate-950">
                  <span className="mr-1.5 text-red-600">06</span>Por qué Kappa
                </h2>
                <span className="text-[10px] text-slate-400">Diseñado para el servicio</span>
              </div>
              <div id="quote-why-grid" className="grid grid-cols-2 gap-2 text-[10px]">
                <div className="rounded-lg border border-slate-200 bg-white p-2.5">
                  <div className="font-black text-slate-950">Materiales Premium</div>
                  <div className="text-slate-500">Lámina de aluminio, interior inoxidable, calidad comercial.</div>
                </div>
                <div className="rounded-lg border border-slate-200 bg-white p-2.5">
                  <div className="font-black text-slate-950">Listo para Salubridad</div>
                  <div className="text-slate-500">Cumple con los estándares de salubridad de EE.UU.</div>
                </div>
                <div className="rounded-lg border border-slate-200 bg-white p-2.5">
                  <div className="font-black text-slate-950">Flujo Optimizado</div>
                  <div className="text-slate-500">Equipo colocado para servicio rápido y ergonómico.</div>
                </div>
                <div className="rounded-lg border border-slate-200 bg-white p-2.5">
                  <div className="font-black text-slate-950">Probado en Fábrica</div>
                  <div className="text-slate-500">Cada traila pasa control de calidad antes de entrega.</div>
                </div>
              </div>
            </section>
          </div>
        </div>

        {/* Pie */}
        <footer className="mt-5 border-t border-slate-200 pt-3 text-[10px] text-slate-500">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <strong className="tracking-wider text-red-600">GARANTÍA:</strong> 1 año en estructura y mano de obra · Cada traila pasa control de calidad antes de entrega.
            </div>
            <div>
              <strong className="tracking-wider text-red-600">ENTREGA:</strong> 4–6 semanas desde confirmación · Envíos a todo el país.
            </div>
          </div>
          <p className="mt-1.5 text-center text-[9.5px] text-slate-400">
            Precios en USD. Sujeto a confirmación final por Kappa Food Trailers Inc. · Cotización válida 15 días desde su emisión.
          </p>
        </footer>
      </div>
    </div>
  );
}
