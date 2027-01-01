import { supabase } from "./supabase";

export interface PricingRow {
  key: string;
  label: string;
  category: string;
  amount_usd: number;
  updated_at?: string;
  updated_by?: string | null;
}

export async function fetchPricingRows(): Promise<PricingRow[]> {
  try {
    const { data, error } = await supabase
      .from("pricing_config")
      .select("key, label, category, amount_usd, updated_at, updated_by")
      .order("category", { ascending: true })
      .order("label", { ascending: true });

    if (error || !data) return [];

    return data.map((row) => {
      const rec = row as Record<string, unknown>;
      return {
        key: String(rec.key ?? ""),
        label: String(rec.label ?? ""),
        category: String(rec.category ?? "equipment"),
        amount_usd: Number(rec.amount_usd) || 0,
        updated_at: rec.updated_at ? String(rec.updated_at) : undefined,
        updated_by: rec.updated_by ? String(rec.updated_by) : null,
      };
    });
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
  const { error } = await supabase.from("pricing_config").upsert(
    {
      key: row.key,
      label: row.label,
      category: row.category,
      amount_usd: row.amount_usd,
      updated_at: new Date().toISOString(),
    } as never,
    { onConflict: "key" },
  );

  if (error) throw error;
}

export async function signInOwner(email: string, password: string) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim().toLowerCase(),
    password,
  });
  if (error) throw error;
  return data.user;
}

export async function signOutOwner() {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}

export async function getCurrentOwnerEmail(): Promise<string | null> {
  const { data } = await supabase.auth.getUser();
  return data.user?.email ?? null;
}
