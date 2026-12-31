import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type {
  DoorPlacement,
  EmergencyWindowPlacement,
  Equipment,
  WindowPlacement,
} from "./TrailerPlanner";
import { formatMoneyUsd } from "../lib/kappa-quote";

type OutletZone = "interior" | "exterior" | "sink";
type OutletEdge = "top" | "bottom" | "left" | "right";

interface OutletMark {
  id: string;
  kind: "GFCI" | "Regular";
  zone: OutletZone;
  edge: OutletEdge;
  offsetFt: number;
}

function fmtFtIn(ft: number): string {
  const totalIn = Math.round(ft * 12);
  const feet = Math.floor(totalIn / 12);
  const inches = totalIn % 12;
  return `${feet}'-${inches}"`;
}

export function ProductionPlanModal({
  open,
  onClose,
  clientName,
  stateCode,
  stateName,
  lengthFt,
  trailerKind,
  paymentMode,
  totalCash,
  items,
  windows,
  door,
  emergencyWindow,
}: {
  open: boolean;
  onClose: () => void;
  clientName: string;
  stateCode: string;
  stateName: string;
  lengthFt: number;
  trailerKind: "kitchen" | "snow_cone";
  paymentMode: "cash" | "rent2own";
  totalCash: number;
  items: Equipment[];
  windows: WindowPlacement[];
  door: DoorPlacement;
  emergencyWindow?: EmergencyWindowPlacement;
}) {
  const [mounted, setMounted] = useState(false);
  const [lang, setLang] = useState<"es" | "en">("es");
  const [outletMode, setOutletMode] = useState<"GFCI" | "Regular">("GFCI");
  const [outletZone, setOutletZone] = useState<OutletZone>("interior");
  const [axles, setAxles] = useState<1 | 2 | 3>(lengthFt >= 24 ? 3 : 2);
  const [notes, setNotes] = useState<string>("");
  const [savedNotice, setSavedNotice] = useState(false);
  const [outlets, setOutlets] = useState<OutletMark[]>([]);
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  const widthFt = 8.5;

  const interiorItems = useMemo(
    () => items.filter((i) => i.placement !== "exterior" && i.type !== "sign_basic"),
    [items],
  );
  const exteriorItems = useMemo(
    () => items.filter((i) => i.placement === "exterior" && i.type !== "sign_basic"),
    [items],
  );
  const noFootprintItems = useMemo(
    () => items.filter((i) => i.type === "fire_supp" || i.type === "sign_basic"),
    [items],
  );

  const sinkItem = useMemo(
    () => interiorItems.find((i) => i.type.startsWith("sink")),
    [interiorItems],
  );

  const hotItems = useMemo(
    () => interiorItems.filter((i) => i.isHotGas),
    [interiorItems],
  );

  const hoodFt = useMemo(() => {
    if (!hotItems.length) return 0;
    const minX = Math.min(...hotItems.map((i) => i.x));
    const maxX = Math.max(...hotItems.map((i) => i.x + i.w));
    return Math.max(4, Math.ceil((maxX - minX + 1) * 2) / 2);
  }, [hotItems]);

  const hoodSpec = useMemo(() => {
    if (!hotItems.length || hoodFt <= 0) return null;
    const minX = Math.min(...hotItems.map((i) => i.x));
    const maxX = Math.max(...hotItems.map((i) => i.x + i.w));
    const startX = Math.max(0, Number((minX - 0.5).toFixed(2)));
    const endX = Math.min(lengthFt, Number(Math.max(startX + hoodFt, maxX + 0.5).toFixed(2)));
    const depthFt = Math.min(3.2, Math.max(2.2, ...hotItems.map((i) => i.h + 0.4)));
    return { startX, endX, ft: hoodFt, depthFt };
  }, [hotItems, hoodFt, lengthFt]);

  const warnings = useMemo(() => {
    const list: string[] = [];
    if (outlets.length === 0) {
      list.push(
        lang === "es"
          ? "No se indicó la ubicación de contactos eléctricos. Confirmar con el vendedor."
          : "No electrical outlets marked. Confirm with sales rep.",
      );
    }
    const tallOnWheel = interiorItems.some(
      (i) => i.x >= lengthFt * 0.35 && i.x <= lengthFt * 0.72 && i.h >= 2.4,
    );
    if (tallOnWheel) {
      list.push(
        lang === "es"
          ? "Equipo sobre zona de polvera/ejes: validar altura libre final en taller."
          : "Equipment near wheel well zone: confirm final clearance.",
      );
    }
    return list;
  }, [outlets.length, interiorItems, lengthFt, lang]);

  const tableRows = useMemo(() => {
    const base = interiorItems.map((it, idx) => {
      const wall =
        it.placement === "exterior"
          ? "EXTERIOR"
          : it.y < 2.2
            ? "LATERAL"
            : it.y + it.h > widthFt - 2.2
              ? "SERVICIO"
              : "FRENTE";
      return {
        code: String(idx + 1),
        name: it.name,
        qty: 1,
        lengthIn: `${Math.round(it.w * 12)}"`,
        wall,
        mount: it.placement.toUpperCase(),
      };
    });
    if (hoodFt > 0) {
      base.push({
        code: "C",
        name: "CAMPANA",
        qty: 1,
        lengthIn: `${hoodFt} FT`,
        wall: "LATERAL",
        mount: "ELEVADO",
      });
    }
    return base;
  }, [interiorItems, hoodFt]);

  const topDims = useMemo(() => {
    const candidates = interiorItems
      .filter((i) => !i.type.startsWith("sink") && i.type !== "minisplit" && i.y < 3.4)
      .sort((a, b) => a.x - b.x);
    const segments: { start: number; end: number; kind: "eq" | "gap" }[] = [];
    let cursor = 0;
    for (const it of candidates) {
      if (it.x - cursor >= 0.45) {
        segments.push({ start: cursor, end: it.x, kind: "gap" });
      }
      const segEnd = Math.min(lengthFt, it.x + it.w);
      if (segEnd > cursor) {
        segments.push({ start: Math.max(cursor, it.x), end: segEnd, kind: "eq" });
        cursor = Math.max(cursor, segEnd);
      }
    }
    const sinkEdge = sinkItem ? sinkItem.x : lengthFt;
    if (sinkEdge - cursor >= 0.45) {
      segments.push({ start: cursor, end: sinkEdge, kind: "gap" });
    }
    return segments;
  }, [interiorItems, lengthFt, sinkItem]);

  const bottomDims = useMemo(() => {
    const sorted = [...windows]
      .map((w, i) => ({
        id: w.id ?? `win-${i}`,
        start: Math.max(0, w.offsetFt),
        end: Math.min(lengthFt, w.offsetFt + w.widthFt),
        label: `W${i + 1}`,
      }))
      .sort((a, b) => a.start - b.start);

    const segments: { start: number; end: number; kind: "win" | "gap"; label?: string }[] = [];
    let cursor = 0;
    for (const w of sorted) {
      if (w.start - cursor >= 0.4) {
        segments.push({ start: cursor, end: w.start, kind: "gap" });
      }
      if (w.end > w.start) {
        segments.push({ start: w.start, end: w.end, kind: "win", label: w.label });
        cursor = Math.max(cursor, w.end);
      }
    }
    if (lengthFt - cursor >= 0.4) {
      segments.push({ start: cursor, end: lengthFt, kind: "gap" });
    }
    return segments;
  }, [windows, lengthFt]);

  if (!open || !mounted) return null;

  const scaleX = 46;
  const scaleY = 38;
  const tongueW = 135;
  const padLeft = 104;
  const padTop = 108;
  const boxW = lengthFt * scaleX;
  const boxH = widthFt * scaleY;
  const svgW = padLeft + boxW + tongueW + 58;
  const svgH = padTop + boxH + 116;

  const sinkX = sinkItem ? padLeft + sinkItem.x * scaleX : padLeft + boxW - 76;
  const sinkY = sinkItem ? padTop + sinkItem.y * scaleY : padTop + 16;
  const sinkW = sinkItem ? Math.max(44, sinkItem.w * scaleX) : 68;
  const sinkH = sinkItem ? Math.max(70, sinkItem.h * scaleY) : boxH - 32;

  function clientToSvgPoint(clientX: number, clientY: number) {
    const svg = svgRef.current;
    if (!svg) return null;
    const rect = svg.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    return {
      x: ((clientX - rect.left) / rect.width) * svgW,
      y: ((clientY - rect.top) / rect.height) * svgH,
    };
  }

  function handlePlanClick(e: React.MouseEvent<SVGSVGElement>) {
    const pt = clientToSvgPoint(e.clientX, e.clientY);
    if (!pt) return;

    const inSinkBox =
      pt.x >= sinkX - 8 &&
      pt.x <= sinkX + sinkW + 8 &&
      pt.y >= sinkY - 8 &&
      pt.y <= sinkY + sinkH + 8;

    let zone: OutletZone = outletZone;
    let edge: OutletEdge = "top";
    let offsetFt = 0;

    if (inSinkBox) {
      zone = "sink";
      edge = pt.x >= sinkX + sinkW / 2 ? "right" : "left";
      offsetFt = Math.max(
        0.25,
        Math.min(widthFt - 0.25, Number(((pt.y - padTop) / scaleY).toFixed(2))),
      );
    } else {
      const outsideTop = pt.y < padTop - 2;
      const outsideBottom = pt.y > padTop + boxH + 2;
      const outsideLeft = pt.x < padLeft - 2;
      const outsideRight = pt.x > padLeft + boxW + 2;
      const isOutside = outsideTop || outsideBottom || outsideLeft || outsideRight;
      zone = isOutside ? "exterior" : "interior";

      const dTop = Math.abs(pt.y - padTop);
      const dBottom = Math.abs(pt.y - (padTop + boxH));
      const dLeft = Math.abs(pt.x - padLeft);
      const dRight = Math.abs(pt.x - (padLeft + boxW));
      const minD = Math.min(dTop, dBottom, dLeft, dRight);

      if (minD === dTop) {
        edge = "top";
        offsetFt = Math.max(0.25, Math.min(lengthFt - 0.25, Number(((pt.x - padLeft) / scaleX).toFixed(2))));
      } else if (minD === dBottom) {
        edge = "bottom";
        offsetFt = Math.max(0.25, Math.min(lengthFt - 0.25, Number(((pt.x - padLeft) / scaleX).toFixed(2))));
      } else if (minD === dLeft) {
        edge = "left";
        offsetFt = Math.max(0.25, Math.min(widthFt - 0.25, Number(((pt.y - padTop) / scaleY).toFixed(2))));
      } else {
        edge = "right";
        offsetFt = Math.max(0.25, Math.min(widthFt - 0.25, Number(((pt.y - padTop) / scaleY).toFixed(2))));
      }
    }

    setOutlets((prev) => {
      const existingIdx = prev.findIndex(
        (o) => o.zone === zone && o.edge === edge && Math.abs(o.offsetFt - offsetFt) <= 0.75,
      );
      if (existingIdx !== -1) {
        return prev.filter((_, idx) => idx !== existingIdx);
      }
      return [
        ...prev,
        {
          id: `${zone}-${edge}-${offsetFt}-${Date.now()}`,
          kind: outletMode,
          zone,
          edge,
          offsetFt,
        },
      ];
    });
  }

  function removeOutlet(id: string) {
    setOutlets((prev) => prev.filter((o) => o.id !== id));
  }

  function outletCoords(o: OutletMark) {
    if (o.zone === "sink") {
      const clampedY = Math.max(sinkY + 10, Math.min(sinkY + sinkH - 10, padTop + o.offsetFt * scaleY));
      return {
        x: o.edge === "left" ? sinkX + 5 : sinkX + sinkW - 5,
        y: clampedY,
      };
    }
    const offsetPx = o.zone === "exterior" ? 10 : 5;
    if (o.edge === "top") {
      return {
        x: padLeft + o.offsetFt * scaleX,
        y: o.zone === "exterior" ? padTop - offsetPx : padTop + offsetPx,
      };
    }
    if (o.edge === "bottom") {
      return {
        x: padLeft + o.offsetFt * scaleX,
        y: o.zone === "exterior" ? padTop + boxH + offsetPx : padTop + boxH - offsetPx,
      };
    }
    if (o.edge === "left") {
      return {
        x: o.zone === "exterior" ? padLeft - offsetPx : padLeft + offsetPx,
        y: padTop + o.offsetFt * scaleY,
      };
    }
    return {
      x: o.zone === "exterior" ? padLeft + boxW + offsetPx : padLeft + boxW - offsetPx,
      y: padTop + o.offsetFt * scaleY,
    };
  }

  const outletLabel = (o: OutletMark) => {
    if (o.zone === "sink") {
      return o.edge === "left" ? "SINK IZQ" : "SINK DER";
    }
    const prefix = o.zone === "exterior" ? "EXT. " : "";
    if (o.edge === "top") return `${prefix}LATERAL`;
    if (o.edge === "bottom") return `${prefix}SERVICIO`;
    if (o.edge === "left") return `${prefix}TRASERA`;
    return `${prefix}FRENTE`;
  };

  const gfciCount = outlets.filter((o) => o.kind === "GFCI").length;
  const regularCount = outlets.filter((o) => o.kind === "Regular").length;
  const todayStr = new Date().toLocaleDateString("es-MX");

  const half = Math.ceil(tableRows.length / 2);
  const leftRows = tableRows.slice(0, half);
  const rightRows = tableRows.slice(half);
  const sinkClearanceFt = stateCode === "CA" || stateCode === "WA" ? 2.0 : 1.5;

  const content = (
    <div
      id="production-plan-print-root"
      className="fixed inset-0 z-50 flex flex-col bg-[#0a0b0e] text-zinc-100"
    >
      <style media="print">{`
        @page {
          size: letter portrait;
          margin: 5mm;
        }
        @media print {
          html, body, #root {
            width: 100% !important;
            height: auto !important;
            margin: 0 !important;
            padding: 0 !important;
            overflow: visible !important;
            background: #ffffff !important;
          }
          body > *:not(#production-plan-print-root) {
            display: none !important;
          }
          #production-plan-print-root {
            position: static !important;
            display: block !important;
            width: 100% !important;
            height: auto !important;
            overflow: visible !important;
            background: #ffffff !important;
            color: #000000 !important;
          }
          #production-plan-print-root .print-hide,
          #production-plan-print-root aside {
            display: none !important;
          }
          #production-plan-print-root main {
            display: block !important;
            height: auto !important;
            overflow: visible !important;
            padding: 0 !important;
            margin: 0 !important;
            background: #ffffff !important;
          }
          #production-plan-print-sheet {
            width: 100% !important;
            max-width: none !important;
            border: 1.5px solid #0f172a !important;
            box-shadow: none !important;
            padding: 8px 10px !important;
            margin: 0 !important;
            zoom: 0.72;
            break-inside: avoid !important;
            page-break-inside: avoid !important;
          }
          #production-plan-print-sheet svg {
            max-height: 365px !important;
            width: 100% !important;
          }
        }
      `}</style>

      <header className="print-hide flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800 bg-[#111318] px-4 py-2.5">
        <div className="text-xs">
          <span className="font-black tracking-widest text-zinc-400">
            PAQUETE DE PRODUCCIÓN
          </span>
          <span className="mx-2 text-zinc-600">·</span>
          <strong className="text-white">
            {savedNotice ? "Guardado" : "Borrador (sin guardar)"} · {clientName || "Cliente"} · {widthFt} × {lengthFt} ft
          </strong>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded border border-zinc-700 bg-zinc-950 p-0.5 text-[11px] font-black">
            <button
              type="button"
              onClick={() => setLang("es")}
              className={`rounded px-2 py-0.5 ${lang === "es" ? "bg-white text-black" : "text-zinc-400"}`}
            >
              ES
            </button>
            <button
              type="button"
              onClick={() => setLang("en")}
              className={`rounded px-2 py-0.5 ${lang === "en" ? "bg-white text-black" : "text-zinc-400"}`}
            >
              EN
            </button>
          </div>
          <button
            type="button"
            onClick={() => {
              setSavedNotice(true);
              setTimeout(() => setSavedNotice(false), 2000);
            }}
            className="rounded border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs font-bold hover:bg-zinc-800"
          >
            Guardar
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="rounded bg-red-600 px-3.5 py-1.5 text-xs font-extrabold text-white hover:bg-red-700"
          >
            Descargar plano de producción (PDF)
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs font-bold hover:bg-zinc-800"
          >
            Cerrar
          </button>
        </div>
      </header>

      <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-[275px_1fr]">
        <aside className="space-y-4 overflow-y-auto border-r border-zinc-800 bg-[#0f1116] p-4 text-xs">
          <div>
            <p className="text-[10px] font-black tracking-widest text-zinc-400">
              CONTACTOS ELÉCTRICOS
            </p>
            <div className="mt-2 grid grid-cols-2 gap-1.5">
              {(["GFCI", "Regular"] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setOutletMode(m)}
                  className={`rounded border py-1.5 font-bold ${
                    outletMode === m
                      ? "border-white bg-white text-black"
                      : "border-zinc-700 bg-zinc-900 text-zinc-300"
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>

            <div className="mt-2 grid grid-cols-3 gap-1 text-[10px] font-bold">
              {(
                [
                  { id: "interior", label: "Interior" },
                  { id: "exterior", label: "Exterior" },
                  { id: "sink", label: "Bajo Sink" },
                ] as const
              ).map((z) => (
                <button
                  key={z.id}
                  type="button"
                  onClick={() => setOutletZone(z.id)}
                  className={`rounded border py-1 ${
                    outletZone === z.id
                      ? "border-red-500 bg-red-600/25 text-red-200"
                      : "border-zinc-800 bg-zinc-950 text-zinc-400"
                  }`}
                >
                  {z.label}
                </button>
              ))}
            </div>

            <p className="mt-1.5 text-[11px] text-zinc-400">
              Haz clic o toca una orilla del trailer para poner un contacto ({outletMode}). Toca un contacto para quitarlo.
            </p>

            {outlets.length > 0 && (
              <div className="mt-2.5 space-y-1.5">
                {outlets.map((o, idx) => (
                  <div
                    key={o.id}
                    className="flex items-center justify-between rounded border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 font-mono text-[10px]"
                  >
                    <span className="flex items-center gap-1.5">
                      <span
                        className={`inline-block h-2 w-2 rounded-full ${
                          o.kind === "GFCI" ? "bg-red-500" : "bg-sky-500"
                        }`}
                      />
                      <strong>{idx + 1}.</strong> {o.kind} · {outletLabel(o)} ·{" "}
                      {Math.round(o.offsetFt * 12)}&quot;
                    </span>
                    <button
                      type="button"
                      onClick={() => removeOutlet(o.id)}
                      className="rounded px-1 text-zinc-400 hover:bg-red-600 hover:text-white"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div>
            <p className="text-[10px] font-black tracking-widest text-zinc-400">
              EJES (POLVERAS)
            </p>
            <div className="mt-2 grid grid-cols-3 gap-1.5">
              {([1, 2, 3] as const).map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setAxles(n)}
                  className={`rounded border py-1.5 font-black ${
                    axles === n
                      ? "border-white bg-white text-black"
                      : "border-zinc-700 bg-zinc-900 text-zinc-300"
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>
            <p className="mt-1 text-[10px] text-zinc-500">
              Por defecto: {lengthFt >= 24 ? 3 : 2} ejes para {lengthFt} ft
            </p>
          </div>

          <div>
            <label className="text-[10px] font-black tracking-widest text-zinc-400">
              NOTAS DEL PLANO
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={5}
              className="mt-1.5 w-full rounded border border-zinc-700 bg-zinc-950 p-2 text-xs text-white"
            />
          </div>
        </aside>

        <main className="overflow-auto bg-zinc-900 p-4">
          <div
            id="production-plan-print-sheet"
            className="mx-auto max-w-[1060px] border-2 border-slate-900 bg-white p-4 text-black shadow-xl"
          >
            <div className="flex flex-wrap items-start justify-between border-b-2 border-slate-900 pb-1.5">
              <div>
                <p className="font-mono text-[9.5px] font-bold tracking-[0.18em] text-slate-600">
                  KAPPA FOOD TRAILERS · MANUFACTURING WORKSHOP
                </p>
                <h2 className="text-lg font-black tracking-tight text-slate-950">
                  {lang === "es"
                    ? "PLANO DE PRODUCCIÓN — VISTA EN PLANTA"
                    : "PRODUCTION PLAN — TOP VIEW"}
                </h2>
              </div>
              <div className="text-right font-mono text-[9.5px] leading-tight text-slate-800">
                <div>
                  {widthFt} × {lengthFt} FT · {lengthFt}FT ENCLOSED{" "}
                  {trailerKind === "snow_cone" ? "SNOWCONE" : "KITCHEN READY"}
                </div>
                <div>UNIDADES: PIES-PULGADAS (&apos;-&quot;) · REJILLA 1 FT</div>
                <div>DESTINO: {stateName.toUpperCase()}</div>
              </div>
            </div>

            {warnings.length > 0 && (
              <div className="mt-1.5 space-y-0.5 border border-slate-800 bg-slate-50 px-2.5 py-1 font-mono text-[9.5px] text-slate-900">
                {warnings.map((w, idx) => (
                  <div key={idx}>▲ ATENCIÓN: {w}</div>
                ))}
              </div>
            )}

            <div className="mt-2 overflow-x-auto">
              <svg
                ref={svgRef}
                onClick={handlePlanClick}
                viewBox={`0 0 ${svgW} ${svgH}`}
                className="w-full min-w-[820px] cursor-crosshair touch-manipulation select-none font-mono"
              >
                {/* Cota total superior (verde) */}
                <line x1={padLeft} y1={18} x2={padLeft + boxW} y2={18} stroke="#16a34a" strokeWidth={1.6} />
                <line x1={padLeft} y1={12} x2={padLeft} y2={padTop} stroke="#dc2626" strokeWidth={0.9} />
                <line x1={padLeft + boxW} y1={12} x2={padLeft + boxW} y2={padTop} stroke="#dc2626" strokeWidth={0.9} />
                <rect x={padLeft + boxW / 2 - 42} y={9} width={84} height={16} fill="#fff" />
                <text x={padLeft + boxW / 2} y={20} textAnchor="middle" fontSize={10} fontWeight="bold" fill="#15803d">
                  {fmtFtIn(lengthFt)}
                </text>

                {/* Espesor de muro extremo izquierdo y derecho */}
                <text x={padLeft - 8} y={38} textAnchor="end" fontSize={7.5} fontWeight="bold" fill="#dc2626">
                  0&apos;-1.5&quot;
                </text>
                <text x={padLeft + boxW + 8} y={38} textAnchor="start" fontSize={7.5} fontWeight="bold" fill="#dc2626">
                  0&apos;-1.5&quot;
                </text>

                {/* Cotas parciales superiores (equipos y huecos) */}
                {topDims.map((seg, i) => {
                  const x1 = padLeft + seg.start * scaleX;
                  const x2 = padLeft + seg.end * scaleX;
                  const mid = (x1 + x2) / 2;
                  const isGap = seg.kind === "gap";
                  return (
                    <g key={`tdim-${i}`}>
                      <line x1={x1} y1={42} x2={x1} y2={padTop} stroke="#dc2626" strokeWidth={0.7} strokeDasharray="2 2" />
                      <line x1={x2} y1={42} x2={x2} y2={padTop} stroke="#dc2626" strokeWidth={0.7} strokeDasharray="2 2" />
                      <line
                        x1={x1}
                        y1={56}
                        x2={x2}
                        y2={56}
                        stroke={isGap ? "#0284c7" : "#16a34a"}
                        strokeWidth={1.2}
                        strokeDasharray={isGap ? "3 2" : undefined}
                      />
                      <rect x={mid - 26} y={44} width={52} height={13} fill="#fff" />
                      <text
                        x={mid}
                        y={53}
                        textAnchor="middle"
                        fontSize={8}
                        fontWeight="bold"
                        fill={isGap ? "#0369a1" : "#15803d"}
                      >
                        {fmtFtIn(seg.end - seg.start)}
                      </text>
                    </g>
                  );
                })}

                {/* Cota lateral izquierda (ancho total + puerta) */}
                <line x1={26} y1={padTop} x2={26} y2={padTop + boxH} stroke="#16a34a" strokeWidth={1.6} />
                <line x1={20} y1={padTop} x2={padLeft} y2={padTop} stroke="#dc2626" strokeWidth={0.85} />
                <line x1={20} y1={padTop + boxH} x2={padLeft} y2={padTop + boxH} stroke="#dc2626" strokeWidth={0.85} />
                <text
                  x={18}
                  y={padTop + boxH / 2}
                  textAnchor="middle"
                  fontSize={10}
                  fontWeight="bold"
                  fill="#15803d"
                  transform={`rotate(-90 18 ${padTop + boxH / 2})`}
                >
                  {fmtFtIn(widthFt)}
                </text>

                {/* Cota de puerta en lateral izquierdo */}
                <line x1={54} y1={padTop + boxH - (door.offsetFt + (door.widthFt ?? 3)) * scaleY} x2={54} y2={padTop + boxH - door.offsetFt * scaleY} stroke="#16a34a" strokeWidth={1.2} />
                <text
                  x={48}
                  y={padTop + boxH - (door.offsetFt + (door.widthFt ?? 3) / 2) * scaleY}
                  textAnchor="middle"
                  fontSize={8}
                  fontWeight="bold"
                  fill="#15803d"
                  transform={`rotate(-90 48 ${padTop + boxH - (door.offsetFt + (door.widthFt ?? 3) / 2) * scaleY})`}
                >
                  {fmtFtIn(door.widthFt ?? 3)}
                </text>

                {/* Cota derecha de tarja y holgura sanitaria */}
                {sinkItem && (
                  <g>
                    <line
                      x1={padLeft + boxW + 18}
                      y1={padTop}
                      x2={padLeft + boxW + 18}
                      y2={padTop + boxH}
                      stroke="#16a34a"
                      strokeWidth={1.2}
                    />
                    <text
                      x={padLeft + boxW + 30}
                      y={padTop + boxH / 2}
                      textAnchor="middle"
                      fontSize={8.5}
                      fontWeight="bold"
                      fill="#15803d"
                      transform={`rotate(-90 ${padLeft + boxW + 30} ${padTop + boxH / 2})`}
                    >
                      SINK {fmtFtIn(sinkItem.w)} · CLR {fmtFtIn(sinkClearanceFt)}
                    </text>
                  </g>
                )}

                <rect
                  x={padLeft - 18}
                  y={padTop - 18}
                  width={boxW + 36}
                  height={boxH + 36}
                  fill="#f8fafc"
                  stroke="#cbd5e1"
                  strokeDasharray="4 4"
                />

                <rect
                  x={padLeft}
                  y={padTop}
                  width={boxW}
                  height={boxH}
                  fill="#ffffff"
                  stroke="#0f172a"
                  strokeWidth={2.5}
                />

                <rect
                  x={sinkX}
                  y={sinkY}
                  width={sinkW}
                  height={sinkH}
                  fill="rgba(220, 38, 38, 0.05)"
                  stroke="#dc2626"
                  strokeWidth={1.4}
                  strokeDasharray="4 3"
                />

                {Array.from({ length: lengthFt + 1 }, (_, i) => (
                  <g key={`gx-${i}`}>
                    <line
                      x1={padLeft + i * scaleX}
                      y1={padTop}
                      x2={padLeft + i * scaleX}
                      y2={padTop + boxH}
                      stroke={i % 2 === 0 ? "#cbd5e1" : "#e2e8f0"}
                      strokeWidth={i % 2 === 0 ? 0.9 : 0.65}
                    />
                    {i < lengthFt && (
                      <text
                        x={padLeft + (i + 0.5) * scaleX}
                        y={padTop - 5}
                        textAnchor="middle"
                        fontSize={7.5}
                        fill="#475569"
                        fontWeight="bold"
                      >
                        {i + 1}
                      </text>
                    )}
                  </g>
                ))}

                {Array.from({ length: Math.ceil(widthFt) + 1 }, (_, j) => {
                  const yPos = Math.min(padTop + boxH, padTop + j * scaleY);
                  return (
                    <g key={`gy-${j}`}>
                      <line
                        x1={padLeft}
                        y1={yPos}
                        x2={padLeft + boxW}
                        y2={yPos}
                        stroke={j % 2 === 0 ? "#cbd5e1" : "#e2e8f0"}
                        strokeWidth={j % 2 === 0 ? 0.9 : 0.65}
                      />
                      {j < Math.floor(widthFt) && (
                        <text
                          x={padLeft - 8}
                          y={padTop + (j + 0.5) * scaleY + 3}
                          textAnchor="end"
                          fontSize={7}
                          fill="#64748b"
                        >
                          {j + 1}&apos;
                        </text>
                      )}
                    </g>
                  );
                })}

                {hoodSpec && (
                  <g className="pointer-events-none">
                    <rect
                      x={padLeft + hoodSpec.startX * scaleX}
                      y={padTop}
                      width={(hoodSpec.endX - hoodSpec.startX) * scaleX}
                      height={hoodSpec.depthFt * scaleY}
                      fill="rgba(245, 158, 11, 0.08)"
                      stroke="#d97706"
                      strokeWidth={1.3}
                      strokeDasharray="5 3"
                    />
                    <text
                      x={padLeft + ((hoodSpec.startX + hoodSpec.endX) / 2) * scaleX}
                      y={padTop + 10}
                      textAnchor="middle"
                      fontSize={7.2}
                      fontWeight="bold"
                      fill="#b45309"
                    >
                      CAMPANA {fmtFtIn(hoodSpec.ft)} (ELEVADA)
                    </text>
                  </g>
                )}

                <text
                  x={padLeft - 74}
                  y={padTop + boxH / 2}
                  textAnchor="middle"
                  fontSize={8.5}
                  transform={`rotate(-90 ${padLeft - 74} ${padTop + boxH / 2})`}
                >
                  {door.wall === "left" ? "PUERTA 36\" — ABRE HACIA AFUERA" : "PARED IZQ"}
                </text>

                {interiorItems.map((it, idx) => {
                  const isMinisplit = it.type === "minisplit";
                  const x = padLeft + it.x * scaleX;
                  const y = padTop + it.y * scaleY;
                  const w = Math.max(18, it.w * scaleX);
                  const h = Math.max(18, it.h * scaleY);
                  const shortLabel = isMinisplit
                    ? "AC"
                    : it.name.split("(")[0].trim().slice(0, 16);

                  return (
                    <g key={it.id}>
                      <rect
                        x={x}
                        y={y}
                        width={w}
                        height={h}
                        fill={isMinisplit ? "rgba(224, 242, 254, 0.65)" : "#f8fafc"}
                        stroke={isMinisplit ? "#0284c7" : "#0f172a"}
                        strokeWidth={1.3}
                        strokeDasharray={isMinisplit ? "4 3" : undefined}
                      />
                      <circle cx={x + 10} cy={y + 10} r={7.5} fill="#0f172a" />
                      <text
                        x={x + 10}
                        y={y + 12.8}
                        textAnchor="middle"
                        fontSize={8}
                        fill="#fff"
                        fontWeight="bold"
                      >
                        {idx + 1}
                      </text>
                      {isMinisplit ? (
                        <text
                          x={x + w / 2}
                          y={y + h / 2 + 3}
                          textAnchor="middle"
                          fontSize={7}
                          fill="#0369a1"
                          fontWeight="bold"
                        >
                          AC
                        </text>
                      ) : (
                        <>
                          <text
                            x={x + w / 2}
                            y={y + h / 2 + 2}
                            textAnchor="middle"
                            fontSize={7.2}
                            fill="#0f172a"
                          >
                            {shortLabel}
                          </text>
                          <text
                            x={x + w / 2}
                            y={y + h - 4}
                            textAnchor="middle"
                            fontSize={7}
                            fill="#475569"
                          >
                            {fmtFtIn(it.w)}
                          </text>
                        </>
                      )}
                    </g>
                  );
                })}

                {windows.map((win, idx) => {
                  const wx = padLeft + win.offsetFt * scaleX;
                  const ww = win.widthFt * scaleX;
                  return (
                    <g key={win.id ?? idx}>
                      <rect
                        x={wx}
                        y={padTop + boxH - 8}
                        width={ww}
                        height={10}
                        fill="#0f172a"
                      />
                      <text
                        x={wx + ww / 2}
                        y={padTop + boxH + 46}
                        textAnchor="middle"
                        fontSize={8.5}
                        fontWeight="bold"
                      >
                        VENTANA {idx + 1} · {fmtFtIn(win.widthFt)}
                      </text>
                    </g>
                  );
                })}

                {/* Cotas inferiores (ventanas y huecos por fuera) */}
                {bottomDims.map((seg, idx) => {
                  const x1 = padLeft + seg.start * scaleX;
                  const x2 = padLeft + seg.end * scaleX;
                  const mid = (x1 + x2) / 2;
                  const isWin = seg.kind === "win";
                  return (
                    <g key={`bdim-${idx}`}>
                      <line x1={x1} y1={padTop + boxH} x2={x1} y2={padTop + boxH + 30} stroke="#dc2626" strokeWidth={0.7} strokeDasharray="2 2" />
                      <line x1={x2} y1={padTop + boxH} x2={x2} y2={padTop + boxH + 30} stroke="#dc2626" strokeWidth={0.7} strokeDasharray="2 2" />
                      <line
                        x1={x1}
                        y1={padTop + boxH + 24}
                        x2={x2}
                        y2={padTop + boxH + 24}
                        stroke={isWin ? "#16a34a" : "#0284c7"}
                        strokeWidth={1.2}
                        strokeDasharray={isWin ? undefined : "3 2"}
                      />
                      <rect x={mid - 26} y={padTop + boxH + 13} width={52} height={13} fill="#fff" />
                      <text
                        x={mid}
                        y={padTop + boxH + 22}
                        textAnchor="middle"
                        fontSize={8}
                        fontWeight="bold"
                        fill={isWin ? "#15803d" : "#0369a1"}
                      >
                        {fmtFtIn(seg.end - seg.start)}
                      </text>
                    </g>
                  );
                })}

                {emergencyWindow?.enabled && (
                  <rect
                    x={
                      emergencyWindow.wall === "right"
                        ? padLeft + boxW - 4
                        : padLeft + emergencyWindow.offsetFt * scaleX
                    }
                    y={
                      emergencyWindow.wall === "back"
                        ? padTop - 4
                        : emergencyWindow.wall === "front"
                          ? padTop + boxH - 4
                          : padTop + emergencyWindow.offsetFt * scaleY
                    }
                    width={emergencyWindow.wall === "right" ? 8 : emergencyWindow.widthFt * scaleX}
                    height={emergencyWindow.wall === "right" ? emergencyWindow.widthFt * scaleY : 8}
                    fill="#dc2626"
                  />
                )}

                {outlets.map((o, idx) => {
                  const pos = outletCoords(o);
                  const fill = o.kind === "GFCI" ? "#dc2626" : "#2563eb";
                  return (
                    <g key={o.id}>
                      <circle
                        cx={pos.x}
                        cy={pos.y}
                        r={8.5}
                        fill={fill}
                        stroke={o.zone === "exterior" ? "#facc15" : "#ffffff"}
                        strokeWidth={1.6}
                      />
                      <text
                        x={pos.x}
                        y={pos.y + 3}
                        textAnchor="middle"
                        fontSize={8}
                        fill="#fff"
                        fontWeight="bold"
                      >
                        {idx + 1}
                      </text>
                    </g>
                  );
                })}

                <polygon
                  points={`${padLeft + boxW},${padTop + boxH * 0.25} ${padLeft + boxW + tongueW},${padTop + boxH * 0.5} ${padLeft + boxW},${padTop + boxH * 0.75}`}
                  fill="#f8fafc"
                  stroke="#0f172a"
                  strokeWidth={2}
                />
                <text
                  x={padLeft + boxW + tongueW * 0.55}
                  y={padTop + boxH * 0.5 + 3}
                  textAnchor="middle"
                  fontSize={8.5}
                  fontWeight="bold"
                >
                  FRENTE · ENGANCHE
                </text>

                {exteriorItems.map((ext) => (
                  <g key={ext.id}>
                    <rect
                      x={padLeft + boxW + 10}
                      y={padTop + (ext.y / widthFt) * boxH}
                      width={66}
                      height={22}
                      fill="#e2e8f0"
                      stroke="#0f172a"
                    />
                    <text
                      x={padLeft + boxW + 43}
                      y={padTop + (ext.y / widthFt) * boxH + 14}
                      textAnchor="middle"
                      fontSize={7.5}
                      fontWeight="bold"
                    >
                      {ext.modelKey === "tanque_lp" ? "JAULA DE GAS" : "GENERADOR"}
                    </text>
                  </g>
                ))}

                <text
                  x={padLeft + boxW / 2}
                  y={padTop + boxH + 74}
                  textAnchor="middle"
                  fontSize={10}
                  fontWeight="bold"
                >
                  TOTAL {fmtFtIn(lengthFt)} ({lengthFt * 12}&quot;)
                </text>

                <g transform={`translate(${svgW - 166}, ${svgH - 46})`}>
                  <rect width={154} height={40} fill="#fff" stroke="#0f172a" strokeWidth={1.2} />
                  <text x={6} y={13} fontSize={7.5} fontWeight="bold">TANQUES DE AGUA</text>
                  <text x={6} y={24} fontSize={7}>AGUA LIMPIA: 30 GAL</text>
                  <text x={6} y={34} fontSize={7}>AGUA SUCIA: 40 GAL</text>
                </g>
              </svg>
            </div>

            <div className="mt-1.5 flex flex-wrap items-center gap-4 border-t border-slate-400 pt-1 font-mono text-[9px]">
              <span>● CONTACTO GFCI ({gfciCount})</span>
              <span>◐ CONTACTO REGULAR ({regularCount})</span>
              <span>⬓ ELEVADO (GABINETE / REPISA)</span>
              <span>□ CAMPANA</span>
              <span>▦ 1 FT = 1 CUADRO</span>
            </div>

            <div className="mt-1.5 grid grid-cols-1 gap-2 lg:grid-cols-[1.55fr_1fr]">
              <div className="flex flex-col justify-between border border-slate-800">
                <div className="grid grid-cols-2 divide-x divide-slate-300">
                  {[leftRows, rightRows].map((group, gIdx) => (
                    <table key={gIdx} className="w-full border-collapse font-mono text-[8.5px]">
                      <thead>
                        <tr className="border-b border-slate-400 bg-slate-100 text-left">
                          <th className="px-1 py-0.5">#</th>
                          <th className="px-1 py-0.5">EQUIPO</th>
                          <th className="px-1 py-0.5">CANT</th>
                          <th className="px-1 py-0.5">LARGO</th>
                          <th className="px-1 py-0.5">PARED</th>
                          <th className="px-1 py-0.5">MONTAJE</th>
                        </tr>
                      </thead>
                      <tbody>
                        {group.map((r) => (
                          <tr key={`${gIdx}-${r.code}-${r.name}`} className="border-b border-slate-200">
                            <td className="px-1 py-0.5 font-bold">{r.code}</td>
                            <td className="px-1 py-0.5">{r.name}</td>
                            <td className="px-1 py-0.5">{r.qty}</td>
                            <td className="px-1 py-0.5">{r.lengthIn}</td>
                            <td className="px-1 py-0.5">{r.wall}</td>
                            <td className="px-1 py-0.5">{r.mount}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  ))}
                </div>
                <div className="border-t border-slate-300 px-2 py-1 font-mono text-[8.5px] text-slate-700">
                  <div>
                    CONTACTOS:{" "}
                    {outlets.length
                      ? outlets
                          .map(
                            (o, i) =>
                              `${i + 1}. ${o.kind} (${outletLabel(o)} ${Math.round(o.offsetFt * 12)}")`,
                          )
                          .join(" · ")
                      : "—"}
                  </div>
                  <div>
                    SIN HUELLA EN PISO:{" "}
                    {noFootprintItems.length
                      ? noFootprintItems.map((i) => i.name.toUpperCase()).join(" · ")
                      : "—"}
                  </div>
                  <div>NOTAS: {notes.trim() || "—"}</div>
                </div>
              </div>

              <div className="border border-slate-900 font-mono text-[8.5px]">
                <div className="border-b border-slate-900 bg-slate-900 px-2 py-1 text-white">
                  <div className="font-black">KAPPA FOOD TRAILERS</div>
                  <div className="text-[7.5px] text-slate-300">
                    715 COLLEGE AVENUE, SOUTH HOUSTON TX 77587
                  </div>
                </div>
                <div className="divide-y divide-slate-200">
                  <div className="flex justify-between px-2 py-0.5">
                    <span className="text-slate-500">CLIENTE</span>
                    <span className="font-bold">{clientName || "—"}</span>
                  </div>
                  <div className="flex justify-between px-2 py-0.5">
                    <span className="text-slate-500">VENDEDOR</span>
                    <span>Tony Sanchez</span>
                  </div>
                  <div className="flex justify-between px-2 py-0.5">
                    <span className="text-slate-500">FOLIO</span>
                    <span>BORRADOR</span>
                  </div>
                  <div className="flex justify-between px-2 py-0.5">
                    <span className="text-slate-500">FECHA</span>
                    <span>{todayStr}</span>
                  </div>
                  <div className="flex justify-between px-2 py-0.5">
                    <span className="text-slate-500">TAMAÑO</span>
                    <span>
                      {widthFt} × {lengthFt} ft · {lengthFt}ft Enclosed Kitchen Ready
                    </span>
                  </div>
                  <div className="flex justify-between px-2 py-0.5">
                    <span className="text-slate-500">ESTADO</span>
                    <span>{stateCode} · {stateName}</span>
                  </div>
                  <div className="flex justify-between px-2 py-0.5">
                    <span className="text-slate-500">EJES</span>
                    <span>{axles}</span>
                  </div>
                  <div className="flex justify-between px-2 py-0.5">
                    <span className="text-slate-500">PAGO / TOTAL</span>
                    <span className="font-bold">
                      {paymentMode === "rent2own" ? "Rent2Own" : "Contado"} · {formatMoneyUsd(totalCash)}
                    </span>
                  </div>
                  <div className="flex justify-between bg-slate-100 px-2 py-0.5 font-bold">
                    <span>PLANO No. KP-PP-BORRADOR · REV 00</span>
                    <span>HOJA 1 / 1</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );

  return createPortal(content, document.body);
}
