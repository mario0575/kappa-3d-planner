import { SUPABASE_ANON_KEY, SUPABASE_URL } from "./supabase";

export interface CustomExtraCatalogItem {
  key: string;
  label: string;
  priceUsd: number;
}

const LOCAL_KEY = "kappa_custom_extras_v1";

function slugKey(name: string): string {
  const base = name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 36);
  return `extra_${base || "equipo"}`;
}

function readLocalExtras(): CustomExtraCatalogItem[] {
  try {
    const raw = localStorage.getItem(LOCAL_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as CustomExtraCatalogItem[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalExtras(items: CustomExtraCatalogItem[]) {
  try {
    localStorage.setItem(LOCAL_KEY, JSON.stringify(items));
  } catch {
    // ignorar si storage no está disponible
  }
}

export async function fetchSavedExtras(): Promise<CustomExtraCatalogItem[]> {
  const local = readLocalExtras();
  const byKey = new Map<string, CustomExtraCatalogItem>();
  for (const item of local) byKey.set(item.key, item);

  try {
    const res = await fetch(
      `${SUPABASE_URL}/rest/v1/pricing_config?category=eq.custom_extra&select=key,label,amount_usd&order=label.asc`,
      {
        headers: {
          apikey: SUPABASE_ANON_KEY,
          Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
        },
      },
    );
    if (res.ok) {
      const rows = (await res.json()) as {
        key?: string;
        label?: string;
        amount_usd?: number;
      }[];
      for (const r of rows) {
        if (!r.key || !r.label) continue;
        byKey.set(r.key, {
          key: r.key,
          label: r.label,
          priceUsd: Number(r.amount_usd) || 0,
        });
      }
    }
  } catch {
    // usar respaldo local
  }

  const merged = Array.from(byKey.values());
  writeLocalExtras(merged);
  return merged;
}

export async function saveCustomExtraToCatalog(input: {
  label: string;
  priceUsd: number;
}): Promise<CustomExtraCatalogItem> {
  const cleanLabel = input.label.trim();
  const priceUsd = Number(input.priceUsd.toFixed(2));
  const key = slugKey(cleanLabel);

  const local = readLocalExtras().filter((i) => i.key !== key);
  const record: CustomExtraCatalogItem = { key, label: cleanLabel, priceUsd };
  writeLocalExtras([record, ...local]);

  const token = localStorage.getItem("kappa_owner_access_token");
  if (token && SUPABASE_ANON_KEY) {
    try {
      await fetch(`${SUPABASE_URL}/rest/v1/pricing_config?on_conflict=key`, {
        method: "POST",
        headers: {
          apikey: SUPABASE_ANON_KEY,
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
          Prefer: "resolution=merge-duplicates,return=minimal",
        },
        body: JSON.stringify({
          key,
          label: cleanLabel,
          category: "custom_extra",
          amount_usd: priceUsd,
          updated_at: new Date().toISOString(),
        }),
      });
    } catch {
      // si no hay sesión de dueño en Supabase, queda guardado localmente
    }
  }

  return record;
}
