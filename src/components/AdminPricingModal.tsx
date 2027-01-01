import { useEffect, useMemo, useState } from "react";
import {
  fetchPricingRows,
  getCurrentOwnerEmail,
  signInOwner,
  signOutOwner,
  upsertPricingRow,
  type PricingRow,
} from "../lib/pricing-overrides";

const OWNER_EMAIL = "mariosanchezdelosssantos@gmail.com";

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

  const [rows, setRows] = useState<PricingRow[]>([]);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [loadingRows, setLoadingRows] = useState(false);
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  // Alta rápida de nuevo concepto/precio
  const [newKey, setNewKey] = useState("");
  const [newLabel, setNewLabel] = useState("");
  const [newCategory, setNewCategory] = useState("equipment");
  const [newAmount, setNewAmount] = useState("");

  useEffect(() => {
    if (!open) return;
    setStatusMsg(null);
    setAuthError(null);
    void getCurrentOwnerEmail().then((email) => {
      setOwnerEmail(email);
      if (email) {
        void loadRows();
      }
    });
  }, [open]);

  async function loadRows() {
    setLoadingRows(true);
    try {
      const data = await fetchPricingRows();
      setRows(data);
      const nextDrafts: Record<string, string> = {};
      for (const r of data) {
        nextDrafts[r.key] = String(r.amount_usd);
      }
      setDrafts(nextDrafts);
    } finally {
      setLoadingRows(false);
    }
  }

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setAuthError(null);
    setAuthLoading(true);
    try {
      const user = await signInOwner(emailInput, passwordInput);
      setOwnerEmail(user?.email ?? emailInput);
      setPasswordInput("");
      await loadRows();
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : "No se pudo iniciar sesión.",
      );
    } finally {
      setAuthLoading(false);
    }
  }

  async function handleLogout() {
    await signOutOwner();
    setOwnerEmail(null);
    setRows([]);
    setDrafts({});
  }

  async function handleSaveRow(row: PricingRow) {
    const raw = (drafts[row.key] ?? "").replace(/,/g, "").trim();
    const parsed = Number(raw);
    if (!Number.isFinite(parsed) || parsed < 0) {
      setStatusMsg(`Monto inválido para ${row.label}.`);
      return;
    }

    setSavingKey(row.key);
    setStatusMsg(null);
    try {
      await upsertPricingRow({
        key: row.key,
        label: row.label,
        category: row.category,
        amount_usd: Number(parsed.toFixed(2)),
      });
      const updated = await fetchPricingRows();
      setRows(updated);
      const map: Record<string, number> = {};
      for (const r of updated) map[r.key] = r.amount_usd;
      onSaved?.(map);
      setStatusMsg(`Guardado: ${row.label} → $${parsed.toFixed(2)} USD`);
    } catch (err) {
      setStatusMsg(
        err instanceof Error ? err.message : "Error al guardar el precio.",
      );
    } finally {
      setSavingKey(null);
    }
  }

  async function handleAddNew(e: React.FormEvent) {
    e.preventDefault();
    const cleanKey = newKey.trim().toLowerCase().replace(/\s+/g, "_");
    const cleanLabel = newLabel.trim();
    const parsed = Number(newAmount.replace(/,/g, "").trim());
    if (!cleanKey || !cleanLabel || !Number.isFinite(parsed) || parsed < 0) {
      setStatusMsg("Completa clave, nombre y un monto válido.");
      return;
    }

    setSavingKey("__new__");
    setStatusMsg(null);
    try {
      await upsertPricingRow({
        key: cleanKey,
        label: cleanLabel,
        category: newCategory,
        amount_usd: Number(parsed.toFixed(2)),
      });
      setNewKey("");
      setNewLabel("");
      setNewAmount("");
      await loadRows();
      const updated = await fetchPricingRows();
      const map: Record<string, number> = {};
      for (const r of updated) map[r.key] = r.amount_usd;
      onSaved?.(map);
      setStatusMsg(`Agregado: ${cleanLabel}`);
    } catch (err) {
      setStatusMsg(
        err instanceof Error ? err.message : "Error al agregar concepto.",
      );
    } finally {
      setSavingKey(null);
    }
  }

  const categories = useMemo(() => {
    const set = new Set<string>(rows.map((r) => r.category));
    return ["all", ...Array.from(set).sort()];
  }, [rows]);

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((r) => {
      if (categoryFilter !== "all" && r.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        r.key.toLowerCase().includes(q) ||
        r.label.toLowerCase().includes(q) ||
        r.category.toLowerCase().includes(q)
      );
    });
  }, [rows, search, categoryFilter]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 print:hidden">
      <div className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl border border-zinc-800 bg-[#0f1013] text-zinc-100 shadow-2xl">
        <header className="flex items-center justify-between border-b border-zinc-800 px-5 py-3.5">
          <div>
            <p className="text-[10px] font-bold tracking-[0.2em] text-red-500">
              ADMIN · KAPPA FOOD TRAILERS
            </p>
            <h2 className="text-sm font-extrabold text-white">
              Panel de Precios (Supabase)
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
              Inicia sesión con tu cuenta de dueño para modificar los precios en vivo.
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
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800 bg-zinc-950/60 px-5 py-3">
              <input
                type="text"
                placeholder="Buscar clave o equipo..."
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
              <span className="text-[11px] text-zinc-400">
                Sesión: <strong className="text-zinc-200">{ownerEmail}</strong>
              </span>
            </div>

            {statusMsg && (
              <div className="border-b border-zinc-800 bg-zinc-900 px-5 py-2 text-xs font-semibold text-amber-300">
                {statusMsg}
              </div>
            )}

            <div className="flex-1 space-y-2 overflow-y-auto p-5">
              {loadingRows ? (
                <p className="py-8 text-center text-xs text-zinc-400">Cargando precios...</p>
              ) : filteredRows.length === 0 ? (
                <p className="py-8 text-center text-xs text-zinc-400">No hay registros.</p>
              ) : (
                filteredRows.map((row) => (
                  <div
                    key={row.key}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-zinc-800 bg-zinc-900/70 px-3.5 py-2.5"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-xs font-bold text-white">{row.label}</div>
                      <div className="font-mono text-[10px] text-zinc-400">
                        {row.key} · {row.category}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-zinc-400">$</span>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        value={drafts[row.key] ?? ""}
                        onChange={(e) =>
                          setDrafts((prev) => ({ ...prev, [row.key]: e.target.value }))
                        }
                        className="w-28 rounded border border-zinc-700 bg-zinc-950 px-2 py-1 text-right font-mono text-xs text-white"
                      />
                      <button
                        type="button"
                        disabled={savingKey === row.key}
                        onClick={() => handleSaveRow(row)}
                        className="rounded bg-white px-3 py-1 text-xs font-extrabold text-black hover:bg-zinc-200 disabled:opacity-50"
                      >
                        {savingKey === row.key ? "..." : "Guardar"}
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            <form
              onSubmit={handleAddNew}
              className="grid grid-cols-1 gap-2 border-t border-zinc-800 bg-zinc-950 px-5 py-3 sm:grid-cols-[1fr_1.3fr_110px_100px_auto]"
            >
              <input
                type="text"
                placeholder="clave (ej. freidora_40lb)"
                value={newKey}
                onChange={(e) => setNewKey(e.target.value)}
                className="rounded border border-zinc-700 bg-zinc-900 px-2.5 py-1.5 font-mono text-xs text-white"
              />
              <input
                type="text"
                placeholder="Nombre del equipo/concepto"
                value={newLabel}
                onChange={(e) => setNewLabel(e.target.value)}
                className="rounded border border-zinc-700 bg-zinc-900 px-2.5 py-1.5 text-xs text-white"
              />
              <select
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                className="rounded border border-zinc-700 bg-zinc-900 px-2 py-1.5 text-xs text-white"
              >
                <option value="equipment">equipment</option>
                <option value="trailers">trailers</option>
                <option value="compliance">compliance</option>
                <option value="freight">freight</option>
              </select>
              <input
                type="number"
                step="0.01"
                min="0"
                placeholder="USD"
                value={newAmount}
                onChange={(e) => setNewAmount(e.target.value)}
                className="rounded border border-zinc-700 bg-zinc-900 px-2.5 py-1.5 text-right font-mono text-xs text-white"
              />
              <button
                type="submit"
                disabled={savingKey === "__new__"}
                className="rounded bg-red-600 px-3.5 py-1.5 text-xs font-extrabold text-white hover:bg-red-700 disabled:opacity-50"
              >
                + Agregar
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
