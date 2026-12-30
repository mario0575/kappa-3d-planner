import { useState } from "react";
import { createPortal } from "react-dom";
import {
  RENT2OWN_BASE_TRAILER_USD,
  RENT2OWN_FINANCEABLE_EQUIPMENT_USD,
  RENT2OWN_TABLE,
  QuoteCalculationResult,
  TrailerKind,
  findNextRent2OwnRow,
  formatMoneyUsd,
  formatWholeUsd,
} from "../lib/kappa-quote";

export type Rent2OwnTermWeeks = 104 | 156 | 208;

interface Rent2OwnSheetModalProps {
  open: boolean;
  onClose: () => void;
  lengthFt: number;
  trailerKind: TrailerKind;
  sinkInches: 63 | 74 | 92;
  equipmentCounts: Record<string, number>;
  hasGasEquipment: boolean;
  quote: QuoteCalculationResult;
  windowCount?: number;
  termWeeks?: Rent2OwnTermWeeks;
  onTermWeeksChange?: (weeks: Rent2OwnTermWeeks) => void;
}

const BASE_ROWS = [
  { ft: 10, label: "Trailer 10' (1 Axle 6000 lbs)" },
  { ft: 12, label: "Trailer 12' (1 Axle 6000 lbs)" },
  { ft: 14, label: "Trailer 14' (1 Axle 6000 lbs)" },
  { ft: 16, label: "Trailer 16' (2 Axle 12,000 lbs)" },
  { ft: 20, label: "Trailer 20' (2 Axle 12,000 lbs) (2 Windows)" },
];

const EQUIP_ROWS = [
  { key: "window_prep_table", label: "6' Window Prep table", costOverride: 260 },
  { key: "plancha_2ft", label: "2' Griddle" },
  { key: "plancha_3ft", label: "3' Griddle" },
  { key: "plancha_4ft", label: "4' Griddle" },
  { key: "asador_2ft", label: "2' Charbroiler" },
  { key: "asador_3ft", label: "3' Charbroiler" },
  { key: "estufa_2q", label: "1' Double Burner" },
  { key: "freidora_40lb", label: "40 lbs Fryer w/ double basket NO WARRANTY" },
  { key: "refrigerador_1p", label: "1 Door Refrigerator" },
  { key: "mesa_fria_48", label: "12 Pan Refrigerator" },
  { key: "congelador_1p", label: "1 Door Commercial freezer" },
  { key: "congelador_cofre_7ft", label: "Chest Freezer" },
  { key: "gps", label: "GPS" },
];

export function Rent2OwnSheetModal({
  open,
  onClose,
  lengthFt,
  trailerKind,
  sinkInches,
  equipmentCounts,
  hasGasEquipment,
  quote,
  windowCount = 1,
  termWeeks: controlledTermWeeks,
  onTermWeeksChange,
}: Rent2OwnSheetModalProps) {
  const [internalTermWeeks, setInternalTermWeeks] = useState<Rent2OwnTermWeeks>(156);
  const termWeeks = controlledTermWeeks ?? internalTermWeeks;

  const handleTermChange = (weeks: Rent2OwnTermWeeks) => {
    setInternalTermWeeks(weeks);
    onTermWeeksChange?.(weeks);
  };

  if (!open || typeof document === "undefined") return null;

  const isKitchen = trailerKind === "kitchen";
  const hoodCost = lengthFt >= 20 ? 400 : lengthFt >= 16 ? 350 : 300;
  const sink64Qty = sinkInches !== 92 ? 1 : 0;
  const sink94Qty = sinkInches === 92 ? 1 : 0;
  const propaneCageQty = isKitchen ? 2 : 0;
  const genCageQty = 1;
  const gpsQty = 1;
  const fireQty = isKitchen && hasGasEquipment ? 1 : 0;

  const getRowQty = (key: string) => {
    if (key === "gps") return gpsQty;
    if (key === "window_prep_table") {
      const fromCounts = equipmentCounts[key] ?? 0;
      return fromCounts > 0 ? fromCounts : Math.max(1, windowCount);
    }
    return equipmentCounts[key] ?? 0;
  };

  const extrasSubtotal =
    sink64Qty * 1200 +
    sink94Qty * 1300 +
    100 +
    hoodCost +
    propaneCageQty * 75 +
    genCageQty * 75;

  const equipSubtotal = EQUIP_ROWS.reduce((acc, r) => {
    const qty = getRowQty(r.key);
    const unit = r.costOverride ?? RENT2OWN_FINANCEABLE_EQUIPMENT_USD[r.key] ?? 0;
    return acc + qty * unit;
  }, 0);

  const baseSubtotal = RENT2OWN_BASE_TRAILER_USD[lengthFt] ?? 0;
  const fireSubtotal = fireQty * 2000;
  const grossTotal = baseSubtotal + extrasSubtotal + equipSubtotal + fireSubtotal;
  const stateAdj = quote.rent2OwnStateAdjustmentUsd;
  const sheetFinancedAmount = Math.max(0, grossTotal + stateAdj);
  const sheetDownPayment = Math.max(0, quote.totalCash - sheetFinancedAmount);
  const activeRent2OwnRow = findNextRent2OwnRow(sheetFinancedAmount);

  const selectedWeekly =
    termWeeks === 104
      ? activeRent2OwnRow.wk104
      : termWeeks === 208
        ? activeRent2OwnRow.wk208
        : activeRent2OwnRow.wk156;

  return createPortal(
    <div
      id="rent2own-print-root"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-2"
    >
      <style>{`
        @media print {
          @page { size: landscape; margin: 3mm; }
          html, body {
            width: 100% !important;
            height: auto !important;
            margin: 0 !important;
            padding: 0 !important;
            background: #ffffff !important;
            overflow: visible !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          body > *:not(#rent2own-print-root) {
            display: none !important;
          }
          #rent2own-print-root {
            position: static !important;
            display: block !important;
            background: #ffffff !important;
            padding: 0 !important;
          }
          #rent2own-sheet-card {
            max-height: none !important;
            width: 100% !important;
            max-width: none !important;
            border: none !important;
            box-shadow: none !important;
            overflow: visible !important;
          }
          #rent2own-sheet-grid {
            display: grid !important;
            grid-template-columns: 460px 1fr !important;
            gap: 8px !important;
            overflow: visible !important;
            padding: 0 !important;
          }
          #rent2own-left-table {
            font-size: 7.5px !important;
            line-height: 1.05 !important;
          }
          #rent2own-left-table th,
          #rent2own-left-table td {
            padding-top: 0.5px !important;
            padding-bottom: 0.5px !important;
          }
          #rent2own-right-col {
            font-size: 8.5px !important;
            line-height: 1.15 !important;
          }
          #rent2own-right-col th,
          #rent2own-right-col td {
            padding-top: 1px !important;
            padding-bottom: 1px !important;
          }
        }
      `}</style>

      <div
        id="rent2own-sheet-card"
        className="flex max-h-[95vh] w-full max-w-[1180px] flex-col overflow-hidden rounded border border-slate-400 bg-white text-[10px] text-slate-900 shadow-2xl"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 bg-[#0b1736] px-4 py-2 text-white print:hidden">
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-xs font-extrabold tracking-wide">
              RENT 2 OWN — {quote.stateRule.name.toUpperCase()} · {lengthFt}'
            </span>

            <label className="flex items-center gap-1.5 text-[11px] font-bold text-slate-200">
              <span>Plazo:</span>
              <select
                value={termWeeks}
                onChange={(e) => handleTermChange(Number(e.target.value) as Rent2OwnTermWeeks)}
                className="rounded border border-slate-500 bg-slate-900 px-2 py-1 text-[11px] font-extrabold text-[#ffff00] focus:outline-none"
              >
                <option value={104}>2 años (104 sem)</option>
                <option value={156}>3 años (156 sem)</option>
                <option value={208}>4 años (208 sem)</option>
              </select>
            </label>

            <span className="rounded bg-white/10 px-2 py-0.5 font-mono text-[11px] font-bold text-[#ffff00]">
              {formatWholeUsd(activeRent2OwnRow.approvedAmount)} · ${selectedWeekly}/sem
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="rounded bg-[#ffff00] px-3 py-1 text-[11px] font-black text-slate-950 hover:bg-yellow-300"
            >
              Imprimir / PDF
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded bg-red-600 px-3 py-1 text-[11px] font-bold text-white hover:bg-red-700"
            >
              Cerrar ✕
            </button>
          </div>
        </div>

        <div
          id="rent2own-sheet-grid"
          className="grid flex-1 grid-cols-1 gap-3 overflow-y-auto p-3 lg:grid-cols-[540px_1fr]"
        >
          {/* TABLA IZQUIERDA (VALORES FIJOS DE REFERENCIA) */}
          <div className="flex border border-slate-500">
            <div className="flex w-20 shrink-0 flex-col justify-between border-r border-slate-500 text-center font-bold">
              <div className="flex flex-1 items-center justify-center bg-[#f39c9e] px-1">
                <span>No Credit or 300–599 credit score</span>
              </div>
              <div className="flex h-28 items-center justify-center bg-[#8fd19e] px-1">
                <span>600 or more</span>
              </div>
            </div>

            <table id="rent2own-left-table" className="w-full border-collapse font-mono text-[9.5px]">
              <thead>
                <tr className="border-b border-slate-500 bg-slate-100 text-[9px] font-black">
                  <th className="px-1 py-1 text-left">Approved Amount</th>
                  <th className="px-1 py-1 text-right">104 Week</th>
                  <th className="px-1 py-1 text-right">156 Week</th>
                  <th className="px-1 py-1 text-right">208 Weeks</th>
                  <th className="px-1 py-1 text-right">Cash Price</th>
                </tr>
              </thead>
              <tbody>
                {RENT2OWN_TABLE.map((row) => {
                  const active = activeRent2OwnRow.approvedAmount === row.approvedAmount;
                  return (
                    <tr
                      key={row.approvedAmount}
                      className={`border-b border-slate-200 ${active ? "font-black" : ""}`}
                    >
                      <td className="px-1 py-[1.5px]">{formatWholeUsd(row.approvedAmount)}</td>
                      <td
                        className={`px-1 py-[1.5px] text-right ${
                          active && termWeeks === 104 ? "bg-[#ffff00] font-black" : ""
                        }`}
                      >
                        ${row.wk104}
                      </td>
                      <td
                        className={`px-1 py-[1.5px] text-right ${
                          active && termWeeks === 156 ? "bg-[#ffff00] font-black" : ""
                        }`}
                      >
                        ${row.wk156}
                      </td>
                      <td
                        className={`px-1 py-[1.5px] text-right ${
                          active && termWeeks === 208 ? "bg-[#ffff00] font-black" : ""
                        }`}
                      >
                        ${row.wk208}
                      </td>
                      <td className="px-1 py-[1.5px] text-right">{formatWholeUsd(row.cashPrice)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* HOJA DERECHA */}
          <div id="rent2own-right-col" className="space-y-2 font-mono text-[9.5px]">
            <table className="w-full border-collapse border border-slate-500">
              <thead>
                <tr className="bg-[#0b1736] text-white">
                  <th className="w-10 border border-slate-500 px-1 py-1">Qty</th>
                  <th className="border border-slate-500 px-2 py-1 text-left">TRAILERS BASE</th>
                  <th className="w-24 border border-slate-500 px-1.5 py-1 text-right">Total</th>
                  <th className="w-24 border border-slate-500 px-1.5 py-1 text-right">Selected</th>
                </tr>
              </thead>
              <tbody>
                {BASE_ROWS.map((r) => {
                  const selected = r.ft === lengthFt;
                  const unit = RENT2OWN_BASE_TRAILER_USD[r.ft] ?? 0;
                  return (
                    <tr key={r.ft} className={selected ? "bg-[#8fb3e8] font-bold" : ""}>
                      <td className="border border-slate-300 px-1 py-0.5 text-center">
                        {selected ? 1 : ""}
                      </td>
                      <td className="border border-slate-300 px-2 py-0.5">{r.label}</td>
                      <td className="border border-slate-300 px-1.5 py-0.5 text-right">
                        {formatMoneyUsd(unit)}
                      </td>
                      <td className="border border-slate-300 px-1.5 py-0.5 text-right">
                        {selected ? formatMoneyUsd(unit) : "$0.00"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            <table className="w-full border-collapse border border-slate-500">
              <thead>
                <tr className="bg-[#0b1736] text-white">
                  <th className="w-10 border border-slate-500 px-1 py-1">Qty</th>
                  <th className="border border-slate-500 px-2 py-1 text-left">EXTRAS</th>
                  <th className="w-24 border border-slate-500 px-1.5 py-1 text-right">Cost</th>
                  <th className="w-24 border border-slate-500 px-1.5 py-1 text-right">Selected</th>
                </tr>
              </thead>
              <tbody>
                <tr className="bg-black font-bold text-white">
                  <td className="border border-slate-700 px-1 py-0.5" />
                  <td colSpan={2} className="border border-slate-700 px-2 py-0.5 text-center">
                    Trailer 12'
                  </td>
                  <td className="border border-slate-300 bg-white px-1.5 py-0.5 text-right text-slate-900">
                    $0.00
                  </td>
                </tr>
                <tr>
                  <td className="border border-slate-300 px-1 py-0.5 text-center">
                    {lengthFt === 12 ? 1 : ""}
                  </td>
                  <td className="border border-slate-300 px-2 py-0.5">Exterior Color T12'</td>
                  <td className="border border-slate-300 px-1.5 py-0.5 text-right">$0.00</td>
                  <td className="border border-slate-300 px-1.5 py-0.5 text-right">$0.00</td>
                </tr>
                <tr className="bg-black font-bold text-white">
                  <td className="border border-slate-700 px-1 py-0.5" />
                  <td colSpan={2} className="border border-slate-700 px-2 py-0.5 text-center">
                    Trailer 16'
                  </td>
                  <td className="border border-slate-300 bg-white px-1.5 py-0.5 text-right text-slate-900">
                    $0.00
                  </td>
                </tr>
                <tr>
                  <td className="border border-slate-300 px-1 py-0.5 text-center">
                    {lengthFt === 16 ? 1 : ""}
                  </td>
                  <td className="border border-slate-300 px-2 py-0.5">Exterior Color T16'</td>
                  <td className="border border-slate-300 px-1.5 py-0.5 text-right">$0.00</td>
                  <td className="border border-slate-300 px-1.5 py-0.5 text-right">$0.00</td>
                </tr>
                <tr className="bg-black font-bold text-white">
                  <td className="border border-slate-700 px-1 py-0.5" />
                  <td colSpan={2} className="border border-slate-700 px-2 py-0.5 text-center">
                    Trailer 20'
                  </td>
                  <td className="border border-slate-300 bg-white px-1.5 py-0.5 text-right text-slate-900">
                    $0.00
                  </td>
                </tr>
                <tr>
                  <td className="border border-slate-300 px-1 py-0.5 text-center">
                    {lengthFt === 20 ? 1 : ""}
                  </td>
                  <td className="border border-slate-300 px-2 py-0.5">Exterior Color T20'</td>
                  <td className="border border-slate-300 px-1.5 py-0.5 text-right">$0.00</td>
                  <td className="border border-slate-300 px-1.5 py-0.5 text-right">$0.00</td>
                </tr>
                <tr className="bg-black font-bold text-white">
                  <td className="border border-slate-700 px-1 py-0.5" />
                  <td colSpan={2} className="border border-slate-700 px-2 py-0.5 text-center">
                    Installed
                  </td>
                  <td className="border border-slate-300 bg-white px-1.5 py-0.5 text-right text-slate-900">
                    $0.00
                  </td>
                </tr>

                <tr>
                  <td className="border border-slate-300 px-1 py-0.5 text-center">{sink64Qty || ""}</td>
                  <td className="border border-slate-300 px-2 py-0.5">Complete Sink Package 64"</td>
                  <td className="border border-slate-300 px-1.5 py-0.5 text-right">$1,200.00</td>
                  <td className="border border-slate-300 px-1.5 py-0.5 text-right">
                    {formatMoneyUsd(sink64Qty * 1200)}
                  </td>
                </tr>
                <tr>
                  <td className="border border-slate-300 px-1 py-0.5 text-center">{sink94Qty || ""}</td>
                  <td className="border border-slate-300 px-2 py-0.5">Complete Sink Package 94"</td>
                  <td className="border border-slate-300 px-1.5 py-0.5 text-right">$1,300.00</td>
                  <td className="border border-slate-300 px-1.5 py-0.5 text-right">
                    {formatMoneyUsd(sink94Qty * 1300)}
                  </td>
                </tr>
                <tr>
                  <td className="border border-slate-300 px-1 py-0.5 text-center">1</td>
                  <td className="border border-slate-300 px-2 py-0.5">Backsplash Stainless Steel 4 x 8</td>
                  <td className="border border-slate-300 px-1.5 py-0.5 text-right">$100.00</td>
                  <td className="border border-slate-300 px-1.5 py-0.5 text-right">$100.00</td>
                </tr>
                {[6, 8, 10].map((hoodFt) => {
                  const active =
                    (hoodFt === 10 && lengthFt >= 20) ||
                    (hoodFt === 8 && lengthFt >= 16 && lengthFt < 20) ||
                    (hoodFt === 6 && lengthFt < 16);
                  const cost = hoodFt === 10 ? 400 : hoodFt === 8 ? 350 : 300;
                  return (
                    <tr key={hoodFt} className={active ? "bg-slate-100 font-semibold" : ""}>
                      <td className="border border-slate-300 px-1 py-0.5 text-center">
                        {active ? 1 : ""}
                      </td>
                      <td className="border border-slate-300 px-2 py-0.5">{hoodFt}' hood</td>
                      <td className="border border-slate-300 px-1.5 py-0.5 text-right">
                        {formatMoneyUsd(cost)}
                      </td>
                      <td className="border border-slate-300 px-1.5 py-0.5 text-right">
                        {active ? formatMoneyUsd(cost) : "$0.00"}
                      </td>
                    </tr>
                  );
                })}
                <tr>
                  <td className="border border-slate-300 px-1 py-0.5 text-center">
                    {propaneCageQty || ""}
                  </td>
                  <td className="border border-slate-300 px-2 py-0.5">Propane Cage 100 lbs</td>
                  <td className="border border-slate-300 px-1.5 py-0.5 text-right">$75.00</td>
                  <td className="border border-slate-300 px-1.5 py-0.5 text-right">
                    {formatMoneyUsd(propaneCageQty * 75)}
                  </td>
                </tr>
                <tr>
                  <td className="border border-slate-300 px-1 py-0.5 text-center">{genCageQty}</td>
                  <td className="border border-slate-300 px-2 py-0.5">Generator Cage</td>
                  <td className="border border-slate-300 px-1.5 py-0.5 text-right">$75.00</td>
                  <td className="border border-slate-300 px-1.5 py-0.5 text-right">
                    {formatMoneyUsd(genCageQty * 75)}
                  </td>
                </tr>
              </tbody>
            </table>

            <table className="w-full border-collapse border border-slate-500">
              <thead>
                <tr className="bg-[#0b1736] text-white">
                  <th className="w-10 border border-slate-500 px-1 py-1">Qty</th>
                  <th className="border border-slate-500 px-2 py-1 text-left">EQUIPMENT</th>
                  <th className="w-24 border border-slate-500 px-1.5 py-1 text-right">Cost</th>
                  <th className="w-24 border border-slate-500 px-1.5 py-1 text-right">Selected</th>
                </tr>
              </thead>
              <tbody>
                {EQUIP_ROWS.map((r) => {
                  const qty = getRowQty(r.key);
                  const unit = r.costOverride ?? RENT2OWN_FINANCEABLE_EQUIPMENT_USD[r.key] ?? 0;
                  return (
                    <tr key={r.key} className={qty > 0 ? "bg-slate-100 font-semibold" : ""}>
                      <td className="border border-slate-300 px-1 py-0.5 text-center">{qty || ""}</td>
                      <td className="border border-slate-300 px-2 py-0.5">{r.label}</td>
                      <td className="border border-slate-300 px-1.5 py-0.5 text-right">
                        {formatMoneyUsd(unit)}
                      </td>
                      <td className="border border-slate-300 px-1.5 py-0.5 text-right">
                        {formatMoneyUsd(qty * unit)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            <table className="w-full border-collapse border border-slate-500">
              <thead>
                <tr className="bg-[#0b1736] text-white">
                  <th className="w-10 border border-slate-500 px-1 py-1">Qty</th>
                  <th className="border border-slate-500 px-2 py-1 text-left">EXTRAS</th>
                  <th className="w-24 border border-slate-500 px-1.5 py-1 text-right">Cost</th>
                  <th className="w-24 border border-slate-500 px-1.5 py-1 text-right">Selected</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="border border-slate-300 px-1 py-0.5 text-center">{fireQty || ""}</td>
                  <td className="border border-slate-300 px-2 py-0.5">Fire Suppression System</td>
                  <td className="border border-slate-300 px-1.5 py-0.5 text-right">$2,000.00</td>
                  <td className="border border-slate-300 px-1.5 py-0.5 text-right">
                    {formatMoneyUsd(fireSubtotal)}
                  </td>
                </tr>
                <tr className="font-bold">
                  <td colSpan={3} className="border border-slate-300 px-2 py-1 text-right">
                    TOTAL
                  </td>
                  <td className="border border-slate-300 px-1.5 py-1 text-right">
                    {formatMoneyUsd(grossTotal)}
                  </td>
                </tr>
                <tr className="font-bold text-slate-700">
                  <td colSpan={3} className="border border-slate-300 px-2 py-1 text-right">
                    STATE ADJUSTMENT ({quote.stateRule.name.toUpperCase()})
                  </td>
                  <td className="border border-slate-300 px-1.5 py-1 text-right">
                    {stateAdj < 0 ? `-${formatMoneyUsd(Math.abs(stateAdj))}` : "$0.00"}
                  </td>
                </tr>
                <tr className="bg-[#ffff00] font-black">
                  <td colSpan={3} className="border border-slate-600 px-2 py-1">
                    FINANCED AMOUNT
                  </td>
                  <td className="border border-slate-600 px-1.5 py-1 text-right">
                    {formatMoneyUsd(sheetFinancedAmount)}
                  </td>
                </tr>
                <tr className="bg-[#ffa500] font-black">
                  <td colSpan={3} className="border border-slate-600 px-2 py-1">
                    FOOD TRAILER PRICE
                  </td>
                  <td className="border border-slate-600 px-1.5 py-1 text-right">
                    {formatMoneyUsd(quote.totalCash)}
                  </td>
                </tr>
                <tr className="bg-[#b7e1cd] font-black">
                  <td colSpan={3} className="border border-slate-600 px-2 py-1">
                    DOWN PAYMENT
                  </td>
                  <td className="border border-slate-600 px-1.5 py-1 text-right">
                    {formatMoneyUsd(sheetDownPayment)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
