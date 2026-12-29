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
    <div
      id="kappa-quote-print-root"
      className="mx-auto w-full max-w-[980px] rounded-xl bg-white p-5 text-slate-900 shadow-2xl"
      style={{ WebkitPrintColorAdjust: "exact", printColorAdjust: "exact" }}
    >
      <style>{`
        @media print {
          @page {
            size: letter portrait;
            margin: 0.25in;
          }
          header, aside, footer, nav, .print\\:hidden {
            display: none !important;
          }
          html, body, #root, main {
            width: 100% !important;
            height: auto !important;
            min-height: 0 !important;
            margin: 0 !important;
            padding: 0 !important;
            overflow: visible !important;
            background: #ffffff !important;
          }
          #kappa-quote-print-root {
            width: 100% !important;
            max-width: none !important;
            margin: 0 !important;
            padding: 0 !important;
            border-radius: 0 !important;
            box-shadow: none !important;
            background: #ffffff !important;
          }
          .kappa-grid-2 {
            display: grid !important;
            grid-template-columns: 1fr 1fr !important;
            gap: 14px !important;
            align-items: start !important;
          }
          .kappa-nobreak {
            break-inside: avoid !important;
            page-break-inside: avoid !important;
          }
          .kappa-dark-summary {
            background-color: #0f172a !important;
            color: #ffffff !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
        }
      `}</style>

      {/* Encabezado */}
      <div className="kappa-nobreak flex flex-wrap items-start justify-between gap-3 border-b-2 border-slate-900 pb-2.5">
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
            className="kappa-dark-summary inline-block rounded px-3 py-1 text-[11px] font-black tracking-wider text-white"
            style={{ backgroundColor: "#0f172a", color: "#ffffff" }}
          >
            COTIZACIÓN
          </span>
          <p className="mt-1 text-[11px] text-slate-600">
            Emitida <strong>{fmtDate(today)}</strong> · Válida hasta <strong>{fmtDate(validUntil)}</strong>
          </p>
        </div>
      </div>

      {/* Preparada para / por */}
      <div className="kappa-grid-2 mt-2.5 grid grid-cols-1 gap-3 md:grid-cols-2">
        <div className="kappa-nobreak rounded-lg border border-slate-300 border-l-4 border-l-red-600 px-3 py-1.5">
          <p className="text-[9px] font-black uppercase tracking-wider text-slate-500">Preparada para</p>
          <p className="text-sm font-extrabold text-slate-900">{clientName.trim() || "—"}</p>
          {clientPhone.trim() && <p className="text-[11px] text-slate-600">{clientPhone.trim()}</p>}
        </div>
        <div className="kappa-nobreak flex items-center justify-between rounded-lg border border-slate-300 px-3 py-1.5">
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

      {/* Cuerpo principal en 2 columnas */}
      <div className="kappa-grid-2 mt-3 grid grid-cols-1 gap-4 md:grid-cols-2">
        {/* Columna izquierda */}
        <div className="space-y-3">
          <section className="kappa-nobreak">
            <div className="mb-1 flex items-baseline justify-between border-b border-red-600 pb-0.5">
              <h2 className="text-xs font-black text-slate-900">
                <span className="mr-1.5 text-red-600">01</span>Conceptos
              </h2>
              <span className="text-[10px] text-slate-500">{lineItems.length} líneas</span>
            </div>
            <table className="w-full border-collapse text-[10.5px]">
              <thead>
                <tr className="kappa-dark-summary text-white" style={{ backgroundColor: "#0f172a", color: "#ffffff" }}>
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
                    <td className="px-2 py-1 text-right font-extrabold text-slate-9
