import { useEffect, useMemo, useRef, useState } from "react";
import {
  fetchPricingRows,
  getCurrentOwnerEmail,
  signInOwner,
  signOutOwner,
  upsertPricingRowsBatch,
} from "../lib/pricing-overrides";
import { CASH_EQUIPMENT_USD } from "../lib/kappa-quote";
import { CATALOG } from "./TrailerPlanner";

const OWNER_EMAIL = "mariosanchezdelosssantos@gmail.com";

interface PriceItemRow {
  key: string;
  label: string;
  category: string;
  currentUsd: number;
}

const BASE_SYSTEM_ITEMS: { key: string; label: string; category: string; defaultUsd: number }[] = [
  { key: "trailer_12_cash", label: "Traila Base 8.5 x 12 ft (Contado)", category: "Trailas", defaultUsd: 20000 },
  { key: "trailer_14_cash", label: "Traila Base 8.5 x 14 ft (Contado)", category: "Trailas", defaultUsd: 22000 },
  { key: "trailer_16_cash", label: "Traila Base 8.5 x 16 ft (Contado)", category: "Trailas", defaultUsd: 24000 },
  { key: "trailer_18_cash", label: "Traila Base 8.5 x 18 ft (Contado)", category: "Trailas", defaultUsd: 26000 },
  { key: "trailer_20_cash", label: "Traila Base 8.5 x 20 ft (Contado)", category: "Trailas", defaultUsd: 28000 },
  { key: "ca_badge_usd", label: "Insignia California / WA (HCD)", category: "Permisos", defaultUsd: 4500 },
  { key: "fire_supp_usd", label: "Sistema Contra Incendios", category: "Permisos", defaultUsd: 3500 },
];

export function AdminPricingModal({
  open,
  onClose,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  onSaved?: (overrides: Record<string, number>) => void;
}) {
  const [ownerEmail, setOwnerEmail] = useState<string | null>(null);
  const [emailInput, setEmailInput] = useState(OWNER_EMAIL);
  const [passwordInput, setPasswordInput] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  const [dbOverrides, setDbOverrides] = useState<Record<string, number>>({});
  const [newPrices, setNewPrices] = useState<Record<string, string>>({});
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setStatusMsg(null);
    setAuthError(null);
    void getCurrentOwnerEmail().then((email) => {
      setOwnerEmail(email);
      if (email) void loadPrices();
    });
  }, [open]);

  async function loadPrices() {
    setLoading(true);
    try {
      const rows = await fetchPricingRows();
      const map: Record<string, number> = {};
      for (const r of rows) map[r.key] = r.amount_usd;
      setDbOverrides(map);
      setNewPrices({});
    } finally {
      setLoading(false);
    }
  }

  const allItems = useMemo<PriceItemRow[]>(() => {
    const seen = new Set<string>();
    const list: PriceItemRow[] = [];

    for (const base of BASE_SYSTEM_ITEMS) {
      seen.add(base.key);
      list.push({
        key: base.key,
        label: base.label,
        category: base.category,
        currentUsd: dbOverrides[base.key] ?? base.defaultUsd,
      });
    }

    for (const eq of CATALOG) {
      if (seen.has(eq.modelKey)) continue;
      seen.add(eq.modelKey);
      const fallback = CASH_EQUIPMENT_USD[eq.modelKey] ?? 0;
      list.push({
        key: eq.modelKey,
        label: eq.name,
        category: eq.category,
        currentUsd: dbOverrides[eq.modelKey] ?? fallback,
      });
    }

    return list;
  }, [dbOverrides]);

  const categories = useMemo(() => {
    const set = new Set<string>(allItems.map((i) => i.category));
    return ["all", ...Array.from(set)];
  }, [allItems]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allItems.filter((item) => {
      if (categoryFilter !== "all" && item.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        item.label.toLowerCase().includes(q) ||
        item.key.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
      );
    });
  }, [allItems, search, categoryFilter]);

  const pendingChanges = useMemo(() => {
    const changes: { key: string; label: string; category: string; amount_usd: number }[] = [];
    for (const item of allItems) {
      const raw = (newPrices[item.key] ?? "").replace(/[$,\s]/g, "").trim();
      if (!raw) continue;
      const parsed = Number(raw);
      if (Number.isFinite(parsed) && parsed >= 0 && parsed !== item.currentUsd) {
        changes.push({
          key: item.key,
          label: item.label,
          category: item.category,
          amount_usd: Number(parsed.toFixed(2)),
        });
      }
    }
    return changes;
  }, [allItems, newPrices]);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setAuthError(null);
    setAuthLoading(true);
    try {
      const user = await signInOwner(emailInput, passwordInput);
      setOwnerEmail(user?.email ?? emailInput);
      setPasswordInput("");
      await loadPrices();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : "No se pudo iniciar sesión.");
    } finally {
      setAuthLoading(false);
    }
  }

  async function handleLogout() {
    await signOutOwner();
    setOwnerEmail(null);
    setNewPrices({});
  }

  async function handleSaveAll() {
    if (!pendingChanges.length) return;
    setSaving(true);
    setStatusMsg(null);
    try {
      await upsertPricingRowsBatch(pendingChanges);
      const rows = await fetchPricingRows();
      const map: Record<string, number> = {};
      for (const r of rows) map[r.key] = r.amount_usd;
      setDbOverrides(map);
      setNewPrices({});
      onSaved?.(map);
      setStatusMsg(`✅ Se actualizaron ${pendingChanges.length} precio(s) en vivo.`);
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : "Error al guardar precios.");
    } finally {
      setSaving(false);
    }
  }

  function handleDownloadCsv() {
    const header = "clave,equipo,categoria,precio_actual_usd,nuevo_precio_usd";
    const lines = allItems.map((item) => {
      const safeName = `"${item.label.replace(/"/g, '""')}"`;
      return `${item.key},${safeName},${item.category},${item.currentUsd},`;
    });
    const csv = "\uFEFF" + [header, ...lines].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "kappa-precios.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  function handleUploadCsv(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result ?? "");
      const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
      const nextDrafts: Record<string, string> = { ...newPrices };
      let matched = 0;

      for (let i = 1; i < lines.length; i++) {
        const cols = lines[i].match(/(".*?"|[^",\s]+)(?=\s*,|\s*$)|(?<=,)(?=,)/g) ?? lines[i].split(",");
        const rawKey = (cols[0] ?? "").replace(/"/g, "").trim();
        const rawNew = (cols[4] ?? cols[3] ?? "").replace(/[",\s$]/g, "").trim();
        if (!rawKey || !rawNew) continue;
        const parsed = Number(rawNew);
        const exists = allItems.find((it) => it.key === rawKey);
        if (exists && Number.isFinite(parsed) && parsed >= 0 && parsed !== exists.currentUsd) {
          nextDrafts[rawKey] = String(parsed);
          matched++;
        }
      }

      setNewPrices(nextDrafts);
      setStatusMsg(
        matched > 0
          ? `📄 Archivo leído: ${matched} precio(s) nuevos listos. Revisa y pulsa "Guardar cambios".`
          : "No se detectaron cambios nuevos en el archivo CSV.",
      );
      if (fileInputRef.current) fileInputRef.current.value = "";
    };
    reader.readAsText(file, "utf-8");
  }

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 print:hidden">
      <div className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-xl border border-zinc-800 bg-[#0f1013] text-zinc-100 shadow-2xl">
        <header className="flex items-center justify-between border-b border-zinc-800 px-5 py-3.5">
          <div>
            <p className="text-[10px] font-bold tracking-[0.2em] text-red-500">
              ADMIN · KAPPA FOOD TRAILERS
            </p>
            <h2 className="text-sm font-extrabold text-white">
              Lista de Precios (Actualización Rápida)
            </h2>
          </div>
          <div className="flex items-center gap-2">
            {ownerEmail && (
              <button
                type="button"
                onClick={handleLogout}
                className="rounded border border-zinc-700 bg-zinc-900 px-2.5 py-1 text-[11px] font-bold text-zinc-300 hover:bg-zinc-800"
              >
                Cerrar sesión
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="rounded bg-red-600 px-3 py-1 text-xs font-bold text-white hover:bg-red-700"
            >
              ✕
            </button>
          </div>
        </header>

        {!ownerEmail ? (
          <form onSubmit={handleLogin} className="space-y-4 p-6">
            <p className="text-xs text-zinc-400">
              Inicia sesión con tu cuenta de dueño para modificar precios en vivo.
            </p>
            {authError && (
              <div className="rounded-lg border border-red-600/60 bg-red-950/40 px-3 py-2 text-xs text-red-200">
                {authError}
              </div>
            )}
            <div className="space-y-1.5">
              <label className="text-[11px] font-bold text-zinc-400">Correo</label>
              <input
                type="email"
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                required
                className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-[11px] font-bold text-zinc-400">Contraseña</label>
              <input
                type="password"
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                required
                className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white"
              />
            </div>
            <button
              type="submit"
              disabled={authLoading}
              className="w-full rounded-lg bg-red-600 py-2.5 text-xs font-extrabold text-white hover:bg-red-700 disabled:opacity-60"
            >
              {authLoading ? "Entrando..." : "Entrar como dueño"}
            </button>
          </form>
        ) : (
          <div className="flex min-h-0 flex-1 flex-col">
            <div className="flex flex-wrap items-center gap-2 border-b border-zinc-800 bg-zinc-950/70 px-5 py-3">
              <input
                type="text"
                placeholder="Buscar equipo o traila..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="min-w-[180px] flex-1 rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs text-white"
              />
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="rounded-lg border border-zinc-700 bg-zinc-900 px-2.5 py-1.5 text-xs text-white"
              >
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat === "all" ? "Todas las categorías" : cat}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={handleDownloadCsv}
                className="rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs font-bold text-zinc-200 hover:bg-zinc-800"
              >
                ⬇ Descargar Excel (CSV)
              </button>

              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,text/csv"
                onChange={handleUploadCsv}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="rounded-lg border border-sky-600/70 bg-sky-600/15 px-3 py-1.5 text-xs font-bold text-sky-300 hover:bg-sky-600 hover:text-white"
              >
                ⬆ Subir CSV
              </button>
            </div>

            {statusMsg && (
              <div className="border-b border-zinc-800 bg-zinc-900 px-5 py-2 text-xs font-semibold text-amber-300">
                {statusMsg}
              </div>
            )}

            <div className="grid grid-cols-[1fr_115px_135px] gap-3 border-b border-zinc-800 bg-zinc-950 px-5 py-2 text-[10px] font-bold uppercase tracking-wider text-zinc-400">
              <span>Equipo / Concepto</span>
              <span className="text-right">Precio Actual</span>
              <span className="text-right">Nuevo Precio</span>
            </div>

            <div className="flex-1 divide-y divide-zinc-800/70 overflow-y-auto px-5">
              {loading ? (
                <p className="py-10 text-center text-xs text-zinc-400">Cargando lista...</p>
              ) : (
                filteredItems.map((item) => {
                  const val = newPrices[item.key] ?? "";
                  const hasChange = val.trim() !== "" && Number(val) !== item.currentUsd;
                  return (
                    <div
                      key={item.key}
                      className={`grid grid-cols-[1fr_115px_135px] items-center gap-3 py-2.5 ${
                        hasChange ? "bg-amber-500/5" : ""
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="truncate text-xs font-bold text-white">{item.label}</div>
                        <div className="text-[10px] text-zinc-500">{item.category}</div>
                      </div>

                      <div className="text-right font-mono text-xs font-semibold text-zinc-300">
                        ${item.currentUsd.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                      </div>

                      <div className="flex items-center justify-end gap-1">
                        <span className="text-xs text-zinc-500">$</span>
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          placeholder={String(item.currentUsd)}
                          value={val}
                          onChange={(e) =>
                            setNewPrices((prev) => ({ ...prev, [item.key]: e.target.value }))
                          }
                          className={`w-28 rounded border px-2 py-1 text-right font-mono text-xs text-white ${
                            hasChange
                              ? "border-amber-500 bg-amber-950/30"
                              : "border-zinc-700 bg-zinc-950"
                          }`}
                        />
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <footer className="flex items-center justify-between border-t border-zinc-800 bg-zinc-950 px-5 py-3">
              <span className="text-xs text-zinc-400">
                {pendingChanges.length > 0 ? (
                  <strong className="text-amber-300">
                    {pendingChanges.length} cambio(s) pendiente(s)
                  </strong>
                ) : (
                  "Escribe un nuevo precio o sube un archivo CSV"
                )}
              </span>

              <button
                type="button"
                disabled={saving || pendingChanges.length === 0}
                onClick={handleSaveAll}
                className="rounded-lg bg-red-600 px-5 py-2 text-xs font-extrabold text-white hover:bg-red-700 disabled:opacity-40"
              >
                {saving
                  ? "Guardando..."
                  : `Guardar cambios${pendingChanges.length ? ` (${pendingChanges.length})` : ""}`}
              </button>
            </footer>
          </div>
        )}
      </div>
    </div>
  );
}
