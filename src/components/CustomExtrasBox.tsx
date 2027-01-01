import { useEffect, useState } from "react";
import {
  fetchSavedExtras,
  saveCustomExtraToCatalog,
  type CustomExtraCatalogItem,
} from "../lib/custom-extras";
import { formatMoneyUsd } from "../lib/kappa-quote";

export interface SelectedExtraLine {
  key: string;
  label: string;
  priceUsd: number;
  qty: number;
}

export function CustomExtrasBox({
  selectedExtras,
  onChangeSelectedExtras,
  onCatalogUpdated,
}: {
  selectedExtras: SelectedExtraLine[];
  onChangeSelectedExtras: (next: SelectedExtraLine[]) => void;
  onCatalogUpdated?: (map: Record<string, number>) => void;
}) {
  const [openForm, setOpenForm] = useState(false);
  const [savedCatalog, setSavedCatalog] = useState<CustomExtraCatalogItem[]>([]);
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    void fetchSavedExtras().then((list) => {
      setSavedCatalog(list);
      if (onCatalogUpdated && list.length) {
        const map: Record<string, number> = {};
        for (const item of list) map[item.key] = item.priceUsd;
        onCatalogUpdated(map);
      }
    });
  }, []);

  function addOrIncrement(item: CustomExtraCatalogItem) {
    const existing = selectedExtras.find((s) => s.key === item.key);
    if (existing) {
      onChangeSelectedExtras(
        selectedExtras.map((s) =>
          s.key === item.key ? { ...s, qty: s.qty + 1, priceUsd: item.priceUsd } : s,
        ),
      );
    } else {
      onChangeSelectedExtras([
        ...selectedExtras,
        { key: item.key, label: item.label, priceUsd: item.priceUsd, qty: 1 },
      ]);
    }
  }

  function changeQty(key: string, delta: number) {
    onChangeSelectedExtras(
      selectedExtras
        .map((s) => (s.key === key ? { ...s, qty: s.qty + delta } : s))
        .filter((s) => s.qty > 0),
    );
  }

  async function handleCreateExtra(e: React.FormEvent) {
    e.preventDefault();
    const cleanName = name.trim();
    const parsedPrice = Number(price.replace(/[$,\s]/g, ""));
    if (!cleanName || !Number.isFinite(parsedPrice) || parsedPrice < 0) {
      setMsg("Escribe nombre y precio válido.");
      return;
    }

    setSaving(true);
    setMsg(null);
    try {
      const saved = await saveCustomExtraToCatalog({
        label: cleanName,
        priceUsd: parsedPrice,
      });
      const updated = await fetchSavedExtras();
      setSavedCatalog(updated);
      addOrIncrement(saved);

      if (onCatalogUpdated) {
        const map: Record<string, number> = {};
        for (const item of updated) map[item.key] = item.priceUsd;
        onCatalogUpdated(map);
      }

      setName("");
      setPrice("");
      setOpenForm(false);
      setMsg("Guardado para futuras cotizaciones.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="w-full min-w-0 rounded-xl border border-zinc-800 bg-[#12141a] p-3.5">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[10px] font-extrabold tracking-[0.18em] text-zinc-400">
            + EXTRAS · PERSONALIZADOS
          </p>
          <p className="mt-0.5 text-[11px] text-zinc-400">
            Agrega cualquier equipo personalizado con nombre y precio.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setOpenForm((v) => !v)}
          className="shrink-0 whitespace-nowrap rounded-md bg-red-600 px-2.5 py-1.5 text-[10px] font-black tracking-wide text-white hover:bg-red-700"
        >
          + AGREGAR EXTRA
        </button>
      </div>

      {msg && <p className="mt-2 text-[11px] font-semibold text-emerald-400">{msg}</p>}

      {openForm && (
        <form
          onSubmit={handleCreateExtra}
          className="mt-3 flex flex-col gap-2 rounded-lg border border-zinc-700 bg-zinc-950 p-3"
        >
          <input
            type="text"
            placeholder="Ej. Máquina de hielo bajo mostrador"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full min-w-0 rounded border border-zinc-700 bg-zinc-900 px-2.5 py-1.5 text-xs text-white"
          />
          <div className="flex items-center gap-2">
            <input
              type="number"
              step="0.01"
              min="0"
              placeholder="USD"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              className="w-28 min-w-0 flex-1 rounded border border-zinc-700 bg-zinc-900 px-2.5 py-1.5 font-mono text-xs text-white"
            />
            <button
              type="submit"
              disabled={saving}
              className="shrink-0 whitespace-nowrap rounded bg-white px-3.5 py-1.5 text-xs font-extrabold text-black hover:bg-zinc-200 disabled:opacity-50"
            >
              {saving ? "..." : "Guardar y usar"}
            </button>
          </div>
        </form>
      )}

      {savedCatalog.length > 0 && (
        <div className="mt-3">
          <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-zinc-500">
            Guardados para futuras cotizaciones
          </p>
          <div className="flex flex-wrap gap-1.5">
            {savedCatalog.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => addOrIncrement(item)}
                className="max-w-full truncate rounded-md border border-zinc-700 bg-zinc-900 px-2.5 py-1 text-[11px] font-semibold text-zinc-200 hover:border-red-500 hover:text-white"
              >
                + {item.label} ({formatMoneyUsd(item.priceUsd)})
              </button>
            ))}
          </div>
        </div>
      )}

      {selectedExtras.length > 0 && (
        <div className="mt-3 space-y-1.5 border-t border-zinc-800 pt-3">
          {selectedExtras.map((line) => (
            <div
              key={line.key}
              className="flex items-center justify-between gap-2 rounded-lg bg-zinc-900/80 px-3 py-1.5 text-xs"
            >
              <div className="min-w-0">
                <span className="block truncate font-bold text-white">{line.label}</span>
                <span className="font-mono text-[10px] text-zinc-400">
                  {formatMoneyUsd(line.priceUsd)} c/u
                </span>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => changeQty(line.key, -1)}
                  className="h-6 w-6 rounded bg-zinc-800 font-bold text-white hover:bg-zinc-700"
                >
                  -
                </button>
                <span className="w-5 text-center font-mono font-bold">{line.qty}</span>
                <button
                  type="button"
                  onClick={() => changeQty(line.key, 1)}
                  className="h-6 w-6 rounded bg-zinc-800 font-bold text-white hover:bg-zinc-700"
                >
                  +
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
