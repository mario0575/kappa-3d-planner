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

  const subtotalUsd = effectiveLines.reduce((acc, item) => acc + item.unitUsd * item.qty, 0);
  const totalCashConEnvio = Math.max(0, Number(subtotalUsd.toFixed(2)));
  const subtotalSinEnvio = Math.max(0, Number((totalCashConEnvio - quote.freightUsd).toFixed(2)));

  return (
    <div className="mx-auto max-w-4xl space-y-6 rounded-xl border border-slate-200 bg-white p-6 text-slate-900 shadow-xl print:border-0 print:p-0 print:shadow-none">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <p className="text-[10px] font-black tracking-[0.2em] text-red-600">
            KAPPA FOOD TRAILERS
          </p>
          <h2 className="mt-1 text-xl font-black">
            Cotización — 8.5 × {lengthFt}&apos; Enclosed Kitchen Ready
          </h2>
          <p className="mt-1 text-xs text-slate-600">
            Cliente: <strong>{clientName || "—"}</strong> · Teléfono:{" "}
            <strong>{clientPhone || "—"}</strong> · Estado:{" "}
            <strong>{quote.stateRule.name}</strong>
          </p>
        </div>
        <div className="text-right">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
            Precio Total Contado
          </p>
          <p className="font-mono text-2xl font-black text-slate-900">
            {formatMoneyUsd(totalCashConEnvio)}
          </p>
        </div>
      </div>

      <div>
        <h3 className="mb-2 text-xs font-black uppercase tracking-wider text-slate-700">
          01 Conceptos
        </h3>
        <div className="overflow-x-auto rounded-lg border border-slate-200">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-100 text-[10px] font-black uppercase text-slate-600">
              <tr>
                <th className="px-3 py-2">Cant</th>
                <th className="px-3 py-2">Descripción</th>
                <th className="px-3 py-2 text-right">Unit</th>
                <th className="px-3 py-2 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {effectiveLines.map((li, idx) => (
                <tr key={`${li.name}-${idx}`}>
                  <td className="px-3 py-2 font-mono font-bold">{li.qty}</td>
                  <td className="px-3 py-2 font-semibold">{li.name}</td>
                  <td className="px-3 py-2 text-right font-mono">{formatMoneyUsd(li.unitUsd)}</td>
                  <td className="px-3 py-2 text-right font-mono font-bold">
                    {formatMoneyUsd(li.unitUsd * li.qty)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="rounded-lg border border-slate-200 p-3">
          <div className="mb-2 text-xs font-black text-slate-700">03 Plano 2D</div>
          {plan2DSnapshot}
        </div>
        <div className="flex flex-col justify-between rounded-lg border border-slate-200 p-4">
          <div className="space-y-2 text-xs">
            <div className="font-black text-slate-700">05 Resumen</div>
            <div className="flex justify-between">
              <span className="text-slate-600">Subtotal Traila y Equipo</span>
              <span className="font-mono font-bold">{formatMoneyUsd(subtotalSinEnvio)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">Envío ({quote.stateRule.hub})</span>
              <span className="font-mono font-bold">{formatMoneyUsd(quote.freightUsd)}</span>
            </div>
            <div className="border-t border-slate-200 pt-2 font-bold">
              {paymentMode === "rent2own" ? "Rent2Own" : "Cash Purchase (Contado)"}
            </div>
            {paymentMode === "rent2own" && quote.weeklyByTerm && (
              <div className="text-[11px] text-slate-700">
                Enganche: <strong>{formatMoneyUsd(quote.downPaymentUsd)}</strong>
                <br />
                2y: <strong>${quote.weeklyByTerm.years2}/wk</strong> · 3y:{" "}
                <strong>${quote.weeklyByTerm.years3}/wk</strong> · 4y:{" "}
                <strong>${quote.weeklyByTerm.years4}/wk</strong>
              </div>
            )}
          </div>
          <div className="mt-4 flex items-center justify-between border-t border-slate-200 pt-3">
            <span className="text-xs font-black uppercase text-slate-700">
              Precio Total Contado
            </span>
            <span className="font-mono text-xl font-black text-slate-900">
              {formatMoneyUsd(totalCashConEnvio)}
            </span>
          </div>
        </div>
      </div>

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
