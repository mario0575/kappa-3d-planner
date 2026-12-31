import { useMemo, useState } from "react";
import { createPortal } from "react-dom";
import type { DoorPlacement, Equipment, WindowPlacement } from "./TrailerPlanner";

type SheetId = "floor" | "interior" | "electrical" | "plumbing" | "exterior";

export function CountyBlueprintModal({
  open,
  onClose,
  clientName,
  stateName,
  lengthFt,
  items,
  windows,
  door,
}: {
  open: boolean;
  onClose: () => void;
  clientName: string;
  stateName: string;
  lengthFt: number;
  items: Equipment[];
  windows: WindowPlacement[];
  door: DoorPlacement;
}) {
  const [sheet, setSheet] = useState<SheetId>("floor");
  const widthFt = 8.5;

  const interiorItems = useMemo(
    () => items.filter((i) => i.placement !== "exterior" && i.type !== "sign_basic"),
    [items],
  );
  const exteriorItems = useMemo(
    () => items.filter((i) => i.placement === "exterior" && i.type !== "sign_basic"),
    [items],
  );

  if (!open || typeof document === "undefined") return null;

  const padX = 70;
  const padY = 60;
  const scaleX = 44;
  const scaleY = 34;
  const boxW = lengthFt * scaleX;
  const boxH = widthFt * scaleY;
  const svgW = padX * 2 + boxW + 120;
  const svgH = padY * 2 + boxH + 140;
  const today = new Date().toLocaleDateString("es-MX");

  const sheetMeta: Record<SheetId, { title: string; dwg: string; no: string }> = {
    floor: { title: "FLOOR PLAN & EQUIPMENT", dwg: "DWG: DIMENSIONAL", no: "1 OF 5" },
    interior: { title: "INTERIOR ELEVATION VIEW", dwg: "DWG: INTERIOR", no: "2 OF 5" },
    electrical: { title: "ELECTRICAL & LOAD SCHEDULE", dwg: "DWG: ELECTRICAL", no: "3 OF 5" },
    plumbing: { title: "PLUMBING & TANK DIAGRAM", dwg: "DWG: PLUMBING", no: "4 OF 5" },
    exterior: { title: "EXTERIOR ELEVATIONS", dwg: "DWG: EXTERIOR", no: "5 OF 5" },
  };

  const activeMeta = sheetMeta[sheet];

  const content = (
    <div className="fixed inset-0 z-50 flex flex-col bg-zinc-950 text-zinc-100">
      <style media="print">{`
        @page { size: letter landscape; margin: 6mm; }
        @media print {
          body > *:not(#county-blueprint-root) { display: none !important; }
          #county-blueprint-root .no-print { display: none !important; }
          #county-blueprint-sheet { box-shadow: none !important; border: 1.5px solid #000 !important; }
        }
      `}</style>

      <header className="no-print flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800 bg-zinc-900 px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          {(Object.keys(sheetMeta) as SheetId[]).map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => setSheet(id)}
              className={`rounded px-2.5 py-1 text-[11px] font-extrabold uppercase ${
                sheet === id ? "bg-red-600 text-white" : "bg-zinc-800 text-zinc-300 hover:bg-zinc-700"
              }`}
            >
              {id}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="rounded bg-white px-3 py-1 text-xs font-black text-black"
          >
            Imprimir lámina
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded border border-zinc-700 px-3 py-1 text-xs font-bold"
          >
            Cerrar
          </button>
        </div>
      </header>

      <main className="flex-1 overflow-auto p-4">
        <div id="county-blueprint-sheet" className="mx-auto max-w-[1180px] border-2 border-black bg-white p-4 text-black">
          <div className="flex items-center justify-between border-b-2 border-black pb-1.5 font-mono text-[10px]">
            <div>
              <div className="text-sm font-black">FOOD TRAILER UNIT — PLAN CHECK</div>
              <div>{activeMeta.title} · SCALE 1:1 (REF)</div>
            </div>
            <div className="text-right">
              <div>CLIENT: {clientName || "CLIENT"} · {stateName.toUpperCase()}</div>
              <div>SIZE: {widthFt}' × {lengthFt}' · DATE: {today}</div>
            </div>
          </div>

          <svg viewBox={`0 0 ${svgW} ${svgH}`} className="mt-2 w-full font-mono">
            {/* Marco perimetral */}
            <rect x={padX} y={padY} width={boxW} height={boxH} fill="#fff" stroke="#000" strokeWidth={2.5} />

            {/* Cotas principales */}
            <line x1={padX} y1={padY - 22} x2={padX + boxW} y2={padY - 22} stroke="#16a34a" strokeWidth={1.5} />
            <text x={padX + boxW / 2} y={padY - 28} textAnchor="middle" fontSize={11} fontWeight="bold" fill="#15803d">
              {lengthFt}'-0" ({lengthFt * 12}")
            </text>

            <line x1={padX - 28} y1={padY} x2={padX - 28} y2={padY + boxH} stroke="#16a34a" strokeWidth={1.5} />
            <text
              x={padX - 36}
              y={padY + boxH / 2}
              textAnchor="middle"
              fontSize={11}
              fontWeight="bold"
              fill="#15803d"
              transform={`rotate(-90 ${padX - 36} ${padY + boxH / 2})`}
            >
              {widthFt}'-0" ({Math.round(widthFt * 12)}")
            </text>

            {sheet === "floor" && (
              <>
                {interiorItems.map((it, idx) => (
                  <g key={it.id}>
                    <rect
                      x={padX + it.x * scaleX}
                      y={padY + it.y * scaleY}
                      width={Math.max(18, it.w * scaleX)}
                      height={Math.max(18, it.h * scaleY)}
                      fill="#f1f5f9"
                      stroke="#0f172a"
                      strokeWidth={1.3}
                    />
                    <text
                      x={padX + (it.x + it.w / 2) * scaleX}
                      y={padY + (it.y + it.h / 2) * scaleY + 3}
                      textAnchor="middle"
                      fontSize={8}
                      fontWeight="bold"
                    >
                      {idx + 1}. {it.name.slice(0, 14)}
                    </text>
                  </g>
                ))}
                {windows.map((w, idx) => (
                  <rect
                    key={w.id ?? idx}
                    x={padX + w.offsetFt * scaleX}
                    y={padY + boxH - 8}
                    width={w.widthFt * scaleX}
                    height={10}
                    fill="#dc2626"
                  />
                ))}
                {exteriorItems.map((ext, idx) => (
                  <rect
                    key={ext.id}
                    x={padX + boxW + 16}
                    y={padY + 20 + idx * 54}
                    width={86}
                    height={42}
                    fill="#e2e8f0"
                    stroke="#0f172a"
                  />
                ))}
              </>
            )}

            {sheet === "interior" && (
              <g>
                <rect x={padX} y={padY + 20} width={boxW} height={boxH - 40} fill="#fafafa" stroke="#0f172a" strokeWidth={1.5} />
                {interiorItems.map((it, idx) => {
                  const rw = Math.max(28, Math.min(boxW * 0.25, it.w * scaleX));
                  const rh = Math.min(boxH - 60, Math.max(36, it.heightFt * 14));
                  const rx = padX + 12 + ((idx * (rw + 8)) % Math.max(60, boxW - rw - 24));
                  return (
                    <g key={it.id}>
                      <rect x={rx} y={padY + boxH - 20 - rh} width={rw} height={rh} fill="#e2e8f0" stroke="#0f172a" />
                      <text x={rx + rw / 2} y={padY + boxH - 26 - rh / 2} textAnchor="middle" fontSize={7.5} fontWeight="bold">
                        {it.name.slice(0, 12)}
                      </text>
                    </g>
                  );
                })}
              </g>
            )}

            {sheet === "electrical" && (
              <g>
                <rect x={padX + boxW - 56} y={padY + 12} width={44} height={44} fill="#fee2e2" stroke="#dc2626" strokeWidth={2} />
                <text x={padX + boxW - 34} y={padY + 39} textAnchor="middle" fontSize={14} fontWeight="bold" fill="#dc2626">
                  C
                </text>
                {interiorItems.map((it, idx) => (
                  <circle
                    key={it.id}
                    cx={padX + Math.min(boxW - 12, (it.x + 0.5) * scaleX)}
                    cy={padY + (it.y < widthFt / 2 ? 12 : boxH - 12)}
                    r={6}
                    fill={it.isHotGas ? "#dc2626" : "#2563eb"}
                  />
                ))}
                <text x={padX + 16} y={padY + boxH + 34} fontSize={10} fontWeight="bold">
                  PANEL 120/240V · 50A PLUG · 10–12 AWG CU · GFCI + DEDICATED CIRCUITS[cite: 22]
                </text>
              </g>
            )}

            {sheet === "plumbing" && (
              <g>
                <rect x={padX + boxW - 110} y={padY + boxH - 64} width={96} height={52} fill="#dbeafe" stroke="#1d4ed8" strokeWidth={1.5} />
                <text x={padX + boxW - 62} y={padY + boxH - 42} textAnchor="middle" fontSize={8} fontWeight="bold">
                  FRESH 30G / GREY 40G[cite: 25]
                </text>
                <text x={padX + boxW - 62} y={padY + boxH - 26} textAnchor="middle" fontSize={7.5}>
                  AIR GAP + PEX + PUMP
                </text>
              </g>
            )}

            {sheet === "exterior" && (
              <g>
                <rect x={padX + 16} y={padY + 24} width={62} height={boxH - 48} fill="#f8fafc" stroke="#0f172a" />
                <text x={padX + 47} y={padY + boxH / 2} textAnchor="middle" fontSize={9} fontWeight="bold">
                  {door.wall.toUpperCase()} DOOR
                </text>
                {windows.map((w, i) => (
                  <rect
                    key={w.id ?? i}
                    x={padX + w.offsetFt * scaleX}
                    y={padY + 42}
                    width={w.widthFt * scaleX}
                    height={boxH * 0.45}
                    fill="#eff6ff"
                    stroke="#1d4ed8"
                    strokeWidth={1.8}
                  />
                ))}
              </g>
            )}

            {/* Cajetín inferior estilo Kappa */}
            <g transform={`translate(${padX}, ${padY + boxH + 46})`}>
              <rect width={boxW} height={64} fill="#fff" stroke="#000" strokeWidth={1.5} />
              <text x={12} y={20} fontSize={11} fontWeight="bold">KAPPA FOOD TRAILERS — MANUFACTURING WORKSHOP</text>
              <text x={12} y={38} fontSize={9}>{activeMeta.dwg} · REV 00 · SHEET {activeMeta.no}</text>
              <text x={12} y={53} fontSize={8.5}>FAB BASE AWS D 1.1 · UNITS: INCHES · REVISION: FABIAN DE LOS SANTOS[cite: 19]</text>
            </g>
          </svg>
        </div>
      </main>
    </div>
  );

  return createPortal(content, document.body);
}
