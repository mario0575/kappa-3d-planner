import { SUPABASE_ANON_KEY, SUPABASE_URL } from "./supabase";

export interface PricingRow {
  key: string;
  label: string;
  category: string;
  amount_usd: number;
  updated_at?: string;
  updated_by?: string | null;
}

const TOKEN_KEY = "kappa_owner_access_token";
const EMAIL_KEY = "kappa_owner_email";

function getHeaders(useAuth = false): Record<string, string> {
  const token = useAuth ? localStorage.getItem(TOKEN_KEY) : null;
  return {
    apikey: SUPABASE_ANON_KEY,
    Authorization: `Bearer ${token || SUPABASE_ANON_KEY}`,
    "Content-Type": "application/json",
  };
}

export async function fetchPricingRows(): Promise<PricingRow[]> {
  try {
    const res = await fetch(
      `${SUPABASE_URL}/rest/v1/pricing_config?select=key,label,category,amount_usd,updated_at,updated_by&order=category.asc,label.asc`,
      { headers: getHeaders(false) },
    );
    if (!res.ok) return [];
    const data = (await res.json()) as Record<string, unknown>[];
    if (!Array.isArray(data)) return [];
    return data.map((rec) => ({
      key: String(rec.key ?? ""),
      label: String(rec.label ?? ""),
      category: String(rec.category ?? "equipment"),
      amount_usd: Number(rec.amount_usd) || 0,
      updated_at: rec.updated_at ? String(rec.updated_at) : undefined,
      updated_by: rec.updated_by ? String(rec.updated_by) : null,
    }));
  } catch {
    return [];
  }
}

export async function fetchPricingOverrides(): Promise<Record<string, number>> {
  const rows = await fetchPricingRows();
  const map: Record<string, number> = {};
  for (const row of rows) {
    if (row.key && Number.isFinite(row.amount_usd)) {
      map[row.key] = row.amount_usd;
    }
  }
  return map;
}

export async function upsertPricingRow(row: {
  key: string;
  label: string;
  category: string;
  amount_usd: number;
}): Promise<void> {
  await upsertPricingRowsBatch([row]);
}

export async function upsertPricingRowsBatch(
  rows: {
    key: string;
    label: string;
    category: string;
    amount_usd: number;
  }[],
): Promise<void> {
  if (!rows.length) return;
  const now = new Date().toISOString();
  const payload = rows.map((r) => ({
    key: r.key,
    label: r.label,
    category: r.category,
    amount_usd: r.amount_usd,
    updated_at: now,
  }));

  const res = await fetch(
    `${SUPABASE_URL}/rest/v1/pricing_config?on_conflict=key`,
    {
      method: "POST",
      headers: {
        ...getHeaders(true),
        Prefer: "resolution=merge-duplicates,return=minimal",
      },
      body: JSON.stringify(payload),
    },
  );
  if (!res.ok) {
    const txt = await res.text().catch(() => "");
    throw new Error(txt || `Error ${res.status} al guardar.`);
  }
}

export async function signInOwner(email: string, password: string) {
  const res = await fetch(
    `${SUPABASE_URL}/auth/v1/token?grant_type=password`,
    {
      method: "POST",
      headers: {
        apikey: SUPABASE_ANON_KEY,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email: email.trim().toLowerCase(),
        password,
      }),
    },
  );
  const data = (await res.json()) as {
    access_token?: string;
    user?: { email?: string };
    error_description?: string;
    msg?: string;
  };
  if (!res.ok || !data.access_token) {
    throw new Error(data.error_description || data.msg || "Credenciales incorrectas.");
  }
  localStorage.setItem(TOKEN_KEY, data.access_token);
  localStorage.setItem(EMAIL_KEY, data.user?.email || email.trim().toLowerCase());
  return data.user ?? { email: email.trim().toLowerCase() };
}

export async function signOutOwner() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(EMAIL_KEY);
}

export async function getCurrentOwnerEmail(): Promise<string | null> {
  const token = localStorage.getItem(TOKEN_KEY);
  if (!token) return null;
  return localStorage.getItem(EMAIL_KEY);
}
