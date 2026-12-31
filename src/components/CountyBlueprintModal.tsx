import { useMemo, useState } from "react";
import { createPortal } from "react-dom";
import type { DoorPlacement, Equipment, WindowPlacement } from "./TrailerPlanner";

type SheetId = "floor" | "interior" | "electrical" | "plumbing" | "exterior";

const SPEC_BY_MODEL: Record<string, string> = {
  refrigerador_1p: "MODEL: KRT-1SD · STAINLESS STEEL · 115V, 260W, 60HZ, 3.1A",
  mesa_fria_kms29: "PREP TABLE 27/29\" · MODEL: KMS-29 · NSF STAINLESS",
  freidora_40lb: "DEEP FRYER 40 LB · MODEL: KF-30 · GAS LP",
  plancha_3ft: "FLAT GRIDDLE 36\" · MODEL: KG-36 · GAS LP",
  plancha_4ft: "FLAT GRIDDLE 48\" · GAS LP",
  estufa_2q: "RANGE 2-BURNER · MODEL: KHPA-12 · GAS LP",
  mesa_trabajo_3ft: "WORK TABLE SS CALIBER 24 · 36\"W × 30\"D",
  tarja_3comp_92: "3-COMP SINK + HANDWASH · 92\" · NSF",
  minisplit_frikko_1t: "A/C FRIKKO · 220V · 12,000 BTU/H",
  tanque_lp: "LP GAS CAGE · VENTED STEEL ENCLOSURE",
  generador_12kw: "GENERATOR 12,000W · ROLL-OUT CAGE",
};

function fmtFeetInches(ft: number): string {
  const totalIn = Math.round(ft * 12);
  const feet = Math.floor(totalIn / 12);
  const inches = totalIn % 12;
  return `${feet}'-${inches}"`;
}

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
  const [freshGal, setFreshGal] = useState<number>(30);
  const [greyGal, setGreyGal] = useState<number>(40);
  const widthFt = 8.5;

  const interiorItems = useMemo(
    () => items.filter((i) => i.placement !== "exterior" && i.type !== "sign_basic"),
    [items],
  );
  const exteriorItems = useMemo(
    () => items.filter((i) => i.placement === "exterior" && i.type !== "sign_basic"),
    [items],
  );

  const numberedEquipment = useMemo(
    () =>
      interiorItems
        .filter((i) => !i.type.startsWith("sink") && i.type !== "minisplit")
        .map((it, idx) => ({
          num: idx + 1,
          item: it,
          spec:
            SPEC_BY_MODEL[it.modelKey] ??
            `${it.placement.toUpperCase()} · ${fmtFeetInches(it.w)} W × ${fmtFeetInches(it.h)} D`,
        })),
    [interiorItems],
  );

  const letteredEquipment = useMemo(() => {
    const rows: { code: string; title: string; spec: string }[] = [
      { code: "A", title: "AIR CONDITIONING — FRIKKO", spec: "VOLT: 220V · BTU/H: 12,000" },
      {
        code: "B",
        title: "3-COMPARTMENT SINK & HANDWASH",
        spec: "NSF STAINLESS STEEL · HOT/COLD PEX + AIR GAP",
      },
      { code: "C", title: "LOAD CENTER / BREAKER PANEL", spec: "120/240V · 50A INLET · CU AWG" },
      { code: "D", title: "WATER HEATER (BOILER)", spec: "6–8 GAL ELECTRIC · 120V" },
      {
        code: "E",
        title: "FRESH & GREY WATER TANKS",
        spec: `${freshGal} GAL FRESH · ${greyGal} GAL GREY (MDPE)`,
      },
      { code: "F", title: "WATER PUMP", spec: "115V AC · 3.0 GPM · 45 PSI" },
    ];
    exteriorItems.forEach((ext, i) => {
      rows.push({
        code: String.fromCharCode(71 + i),
        title: ext.name.toUpperCase(),
        spec: SPEC_BY_MODEL[ext.modelKey] ?? "EXTERIOR MOUNT · AWS D1.1",
      });
    });
    return rows;
  }, [exteriorItems, freshGal, greyGal]);

  if (!open || typeof document === "undefined") return null;

  const scaleX = 42;
  const scaleY = 36;
  const padL = 96;
  const padR = 165;
  const padT = 82;
  const padB = 74;
  const boxW = lengthFt * scaleX;
  const boxH = widthFt * scaleY;
  const tongueW = 112;
  const svgW = padL + boxW + tongueW + padR;
  const svgH = padT + boxH + padB;
  const today = new Date().toLocaleDateString("es-MX");

  const sinkItem = interiorItems.find((i) => i.type.startsWith("sink"));
  const topRow = interiorItems
    .filter((i) => !i.type.startsWith("sink") && i.type !== "minisplit" && i.y + i.h / 2 < widthFt / 2)
    .sort((a, b) => a.x - b.x);
  const bottomRow = interiorItems
    .filter((i) => !i.type.startsWith("sink") && i.type !== "minisplit" && i.y + i.h / 2 >= widthFt / 2)
    .sort((a, b) => a.x - b.x);

  const sheetMeta: Record<SheetId, { label: string; dwg: string; no: string }> = {
    floor: { label: "Dimensional", dwg: "DWG: DIMENSIONAL", no: "1 OF 5" },
    interior: { label: "Interior", dwg: "DWG: INTERIOR", no: "2 OF 5" },
    electrical: { label: "Eléctrico", dwg: "DWG: ELECTRICAL", no: "3 OF 5" },
    plumbing: { label: "Plomería", dwg: "DWG: PLUMBING", no: "4 OF 5" },
    exterior: { label: "Exterior", dwg: "DWG: EXTERIOR", no: "5 OF 5" },
  };

  const activeMeta = sheetMeta[sheet];

  const content = (
    <div id="county-blueprint-root" className="fixed inset-0 z-50 flex flex-col bg-zinc-950 text-zinc-100">
      <style media="print">{`
        @page { size: letter landscape; margin: 5mm; }
        @media print {
          body > *:not(#county-blueprint-root) { display: none !important; }
          .no-print { display: none !important; }
          #county-blueprint-main { padding: 0 !important; overflow: visible !important; }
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
              className={`rounded px-3 py-1 text-xs font-extrabold ${
                sheet === id ? "bg-red-600 text-white" : "bg-zinc-800 text-zinc-300 hover:bg-zinc-700"
              }`}
            >
              {sheetMeta[id].label}
            </button>
          ))}
        </div>

        {/* Selector de tanques según condado */}
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <label className="flex items-center gap-1.5">
            <span className="text-zinc-400">Limpia (gal):</span>
            <select
              value={freshGal}
              onChange={(e) => setFreshGal(Number(e.target.value))}
              className="rounded border border-zinc-700 bg-zinc-800 px-2 py-1 font-bold text-white"
            >
              {[25, 30, 35, 40, 45, 50, 60].map((g) => (
                <option key={g} value={g}>{g} GAL</option>
              ))}
            </select>
          </label>
          <label className="flex items-center gap-1.5">
            <span className="text-zinc-400">Gris (gal):</span>
            <select
              value={greyGal}
              onChange={(e) => setGreyGal(Number(e.target.value))}
              className="rounded border border-zinc-700 bg-zinc-800 px-2 py-1 font-bold text-white"
            >
              {[30, 40, 45, 50, 54, 60, 70, 75].map((g) => (
                <option key={g} value={g}>{g} GAL</option>
              ))}
            </select>
          </label>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="rounded bg-white px-3.5 py-1 text-xs font-black text-black"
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

      <main id="county-blueprint-main" className="flex-1 overflow-auto p-4">
        <div
          id="county-blueprint-sheet"
          className="mx-auto max-w-[1220px] border-2 border-slate-900 bg-white p-4 text-slate-950 shadow-2xl"
        >
          <div className="mb-2 text-center font-mono">
            <div className="text-sm font-black tracking-wide underline">
              FOOD TRAILER UNIT — PLAN CHECK
            </div>
            <div className="text-[11px] font-bold">
              FLOOR PLAN · SCALE 1:1 (REF) · UNITS: FT-IN
            </div>
          </div>

          <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full font-mono select-none">
            <defs>
              <pattern id="hatchDiag" width="8" height="8" patternTransform="rotate(45 0 0)" patternUnits="userSpaceOnUse">
                <line x1="0" y1="0" x2="0" y2="8" stroke="#94a3b8" strokeWidth="1.2" />
              </pattern>
              <pattern id="hatchBlue" width="7" height="7" patternTransform="rotate(-45 0 0)" patternUnits="userSpaceOnUse">
                <line x1="0" y1="0" x2="0" y2="7" stroke="#2563eb" strokeWidth="1.2" />
              </pattern>
            </defs>

            {/* Cota superior total */}
            <line x1={padL} y1={24} x2={padL + boxW} y2={24} stroke="#16a34a" strokeWidth={1.6} />
            <line x1={padL} y1={14} x2={padL} y2={padT} stroke="#dc2626" strokeWidth={1} />
            <line x1={padL + boxW} y1={14} x2={padL + boxW} y2={padT} stroke="#dc2626" strokeWidth={1} />
            <rect x={padL + boxW / 2 - 44} y={13} width={88} height={18} fill="#fff" />
            <text x={padL + boxW / 2} y={26} textAnchor="middle" fontSize={11} fontWeight="bold" fill="#15803d">
              {fmtFeetInches(lengthFt)}
            </text>

            {/* Cotas parciales fila superior */}
            {topRow.map((it) => {
              const x1 = padL + it.x * scaleX;
              const x2 = padL + (it.x + it.w) * scaleX;
              const mid = (x1 + x2) / 2;
              return (
                <g key={`dim-top-${it.id}`}>
                  <line x1={x1} y1={44} x2={x1} y2={padT} stroke="#dc2626" strokeWidth={0.8} strokeDasharray="2 2" />
                  <line x1={x2} y1={44} x2={x2} y2={padT} stroke="#dc2626" strokeWidth={0.8} strokeDasharray="2 2" />
                  <line x1={x1} y1={52} x2={x2} y2={52} stroke="#16a34a" strokeWidth={1.3} />
                  <text x={mid} y={48} textAnchor="middle" fontSize={9.5} fontWeight="bold" fill="#15803d">
                    {fmtFeetInches(it.w)}
                  </text>
                </g>
              );
            })}

            {/* Cota lateral izquierda */}
            <line x1={48} y1={padT} x2={48} y2={padT + boxH} stroke="#16a34a" strokeWidth={1.6} />
            <line x1={38} y1={padT} x2={padL} y2={padT} stroke="#dc2626" strokeWidth={1} />
            <line x1={38} y1={padT + boxH} x2={padL} y2={padT + boxH} stroke="#dc2626" strokeWidth={1} />
            <text
              x={38}
              y={padT + boxH / 2}
              textAnchor="middle"
              fontSize={11}
              fontWeight="bold"
              fill="#15803d"
              transform={`rotate(-90 38 ${padT + boxH / 2})`}
            >
              {fmtFeetInches(widthFt)}
            </text>

            {/* Cota inferior total */}
            <line x1={padL} y1={padT + boxH + 46} x2={padL + boxW} y2={padT + boxH + 46} stroke="#16a34a" strokeWidth={1.6} />
            <rect x={padL + boxW / 2 - 44} y={padT + boxH + 35} width={88} height={18} fill="#fff" />
            <text x={padL + boxW / 2} y={padT + boxH + 48} textAnchor="middle" fontSize={11} fontWeight="bold" fill="#15803d">
              {fmtFeetInches(lengthFt)}
            </text>

            {/* Caja principal del trailer */}
            <rect x={padL} y={padT} width={boxW} height={boxH} fill="#fff" stroke="#0f172a" strokeWidth={2.6} />

            {/* Puerta izquierda abatible */}
            {door.wall === "left" && (
              <g>
                <rect x={padL - 5} y={padT + boxH - 56} width={10} height={46} fill="#fff" stroke="#0f172a" />
                <path
                  d={`M ${padL} ${padT + boxH - 10} A 46 46 0 0 1 ${padL - 46} ${padT + boxH - 56}`}
                  fill="none"
                  stroke="#2563eb"
                  strokeWidth={1.4}
                  strokeDasharray="4 3"
                />
                <text x={padL - 36} y={padT + boxH - 4} fontSize={8.5} fontWeight="bold">DOOR</text>
              </g>
            )}

            {/* Ventanas de servicio inferior */}
            {windows.map((win, idx) => {
              const wx = padL + win.offsetFt * scaleX;
              const ww = win.widthFt * scaleX;
              return (
                <g key={win.id ?? idx}>
                  <rect x={wx} y={padT + boxH - 6} width={ww} height={16} fill="url(#hatchBlue)" stroke="#0f172a" strokeWidth={1.5} />
                  <text x={wx + ww / 2} y={padT + boxH + 24} textAnchor="middle" fontSize={9} fontWeight="bold">
                    {fmtFeetInches(win.widthFt)} WINDOW
                  </text>
                </g>
              );
            })}

            {/* Equipos numerados en planta */}
            {numberedEquipment.map(({ num, item }) => {
              const x = padL + item.x * scaleX;
              const y = padT + item.y * scaleY;
              const w = Math.max(24, item.w * scaleX);
              const h = Math.max(24, item.h * scaleY);
              return (
                <g key={item.id}>
                  <rect
                    x={x}
                    y={y}
                    width={w}
                    height={h}
                    fill={item.placement === "base" ? "url(#hatchDiag)" : "#f8fafc"}
                    stroke="#0f172a"
                    strokeWidth={1.5}
                  />
                  <circle cx={x + 15} cy={y + 15} r={10} fill="#fff" stroke="#0f172a" strokeWidth={1.5} />
                  <text x={x + 15} y={y + 18.5} textAnchor="middle" fontSize={10} fontWeight="bold">
                    {num}
                  </text>
                  <text x={x + w / 2} y={y + h / 2 + 2} textAnchor="middle" fontSize={8.5} fontWeight="bold">
                    {item.name.split("(")[0].trim().slice(0, 18)}
                  </text>
                  <text x={x + w / 2} y={y + h - 5} textAnchor="middle" fontSize={7.5} fill="#475569">
                    {fmtFeetInches(item.w)} × {fmtFeetInches(item.h)}
                  </text>
                </g>
              );
            })}

            {/* Fila inferior acotada */}
            {bottomRow.map((it) => (
              <line
                key={`bline-${it.id}`}
                x1={padL + it.x * scaleX}
                y1={padT + boxH + 34}
                x2={padL + (it.x + it.w) * scaleX}
                y2={padT + boxH + 34}
                stroke="#16a34a"
                strokeWidth={1.2}
              />
            ))}

            {/* Zona de tarja 3 compartimientos + handwash */}
            {sinkItem && (
              <g>
                <rect
                  x={padL + sinkItem.x * scaleX}
                  y={padT + sinkItem.y * scaleY}
                  width={Math.max(46, sinkItem.w * scaleX)}
                  height={Math.max(120, sinkItem.h * scaleY)}
                  fill="#f8fafc"
                  stroke="#0f172a"
                  strokeWidth={1.6}
                />
                {[0, 1, 2].map((b) => (
                  <rect
                    key={`bowl-${b}`}
                    x={padL + sinkItem.x * scaleX + 10}
                    y={padT + sinkItem.y * scaleY + 12 + b * 36}
                    width={Math.max(24, sinkItem.w * scaleX - 20)}
                    height={28}
                    rx={4}
                    fill="#e0f2fe"
                    stroke="#0284c7"
                    strokeWidth={1.1}
                  />
                ))}
                <text
                  x={padL + (sinkItem.x + sinkItem.w / 2) * scaleX}
                  y={padT + sinkItem.y * scaleY - 6}
                  textAnchor="middle"
                  fontSize={8.5}
                  fontWeight="bold"
                >
                  SINK (B)
                </text>
              </g>
            )}

            {/* Lengüeta + generador/LP a la derecha */}
            <polygon
              points={`${padL + boxW},${padT + boxH * 0.25} ${padL + boxW + tongueW},${padT + boxH * 0.5} ${padL + boxW},${padT + boxH * 0.75}`}
              fill="#f1f5f9"
              stroke="#0f172a"
              strokeWidth={2}
            />
            {exteriorItems.map((ext, idx) => (
              <g key={ext.id}>
                <rect
                  x={padL + boxW + tongueW + 14}
                  y={padT + 18 + idx * 78}
                  width={132}
                  height={62}
                  fill="#f8fafc"
                  stroke="#0f172a"
                  strokeWidth={1.4}
                />
                <text x={padL + boxW + tongueW + 80} y={padT + 44 + idx * 78} textAnchor="middle" fontSize={9} fontWeight="bold">
                  {ext.type === "lp_tank" ? "LP TANK (G)" : "GENERATOR (H)"}
                </text>
                <text x={padL + boxW + tongueW + 80} y={padT + 60 + idx * 78} textAnchor="middle" fontSize={7.5} fill="#475569">
                  {ext.name.slice(0, 20)}
                </text>
              </g>
            ))}

            {/* Cuadro resumen de tanques en plano */}
            <g transform={`translate(${padL + boxW + tongueW + 14}, ${padT + boxH - 48})`}>
              <rect width={132} height={44} fill="#f8fafc" stroke="#0f172a" strokeWidth={1.3} />
              <text x={8} y={15} fontSize={8} fontWeight="bold">WATER TANKS (E)</text>
              <text x={8} y={28} fontSize={7.5} fill="#0369a1">FRESH: {freshGal} GAL</text>
              <text x={8} y={39} fontSize={7.5} fill="#475569">GREY: {greyGal} GAL</text>
            </g>
          </svg>

          {/* Tablas inferiores + Cajetín estilo Kappa */}
          <div className="mt-3 grid grid-cols-1 gap-3 lg:grid-cols-[1fr_1.15fr_340px] font-mono text-[9.5px]">
            <table className="w-full border-collapse border border-slate-900">
              <thead>
                <tr className="bg-slate-100 border-b border-slate-900">
                  <th className="border-r border-slate-900 px-1.5 py-1 w-8">#</th>
                  <th className="px-1.5 py-1 text-left">GENERAL EQUIPMENT</th>
                </tr>
              </thead>
              <tbody>
                {numberedEquipment.length === 0 ? (
                  <tr>
                    <td className="border-r border-slate-900 px-1.5 py-1">—</td>
                    <td className="px-1.5 py-1">Sin equipos adicionales en planta</td>
                  </tr>
                ) : (
                  numberedEquipment.map(({ num, item, spec }) => (
                    <tr key={item.id} className="border-b border-slate-300">
                      <td className="border-r border-slate-900 px-1.5 py-1 text-center font-bold">{num}</td>
                      <td className="px-1.5 py-1">
                        <div className="font-bold">{item.name}</div>
                        <div className="text-[8px] text-slate-600">{spec}</div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>

            <table className="w-full border-collapse border border-slate-900">
              <thead>
                <tr className="bg-slate-100 border-b border-slate-900">
                  <th className="border-r border-slate-900 px-1.5 py-1 w-8">#</th>
                  <th className="px-1.5 py-1 text-left">GENERAL EQUIPMENT</th>
                </tr>
              </thead>
              <tbody>
                {letteredEquipment.map((row) => (
                  <tr key={row.code} className="border-b border-slate-300">
                    <td className="border-r border-slate-900 px-1.5 py-1 text-center font-bold">{row.code}</td>
                    <td className="px-1.5 py-1">
                      <div className="font-bold">{row.title}</div>
                      <div className="text-[8px] text-slate-600">{row.spec}</div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="flex flex-col justify-between border-2 border-slate-900">
              <div className="border-b border-slate-900 px-2.5 py-1.5 text-center">
                <div className="font-black">{(clientName || "CLIENTE").toUpperCase()}</div>
                <div className="text-[9px] font-bold text-slate-700">{stateName.toUpperCase()}</div>
              </div>
              <div className="border-b border-slate-900 bg-slate-900 px-2.5 py-2 text-center text-white">
                <div className="text-xs font-black tracking-wider">KAPPA FOOD TRAILERS</div>
                <div className="text-[7.5px] text-slate-300">715 COLLEGE AVE · SOUTH HOUSTON, TX</div>
              </div>
              <div className="grid grid-cols-2 divide-x divide-y divide-slate-900 text-[8px]">
                <div className="px-2 py-1">FAB BASE AWS D1.1</div>
                <div className="px-2 py-1">EQUIPMENT: {fmtFeetInches(widthFt)} × {fmtFeetInches(lengthFt)}</div>
                <div className="px-2 py-1">DWG: UNITS FT-IN</div>
                <div className="px-2 py-1">{activeMeta.dwg} · REV 00</div>
                <div className="px-2 py-1 font-bold">SHEET {activeMeta.no}</div>
                <div className="px-2 py-1">DATE: {today}</div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );

  return createPortal(content, document.body);
}
