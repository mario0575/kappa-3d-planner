import { supabase } from "@/integrations/supabase/client";

export interface PricingRow {
  key: string;
  label: string;
  category: string;
  amount_usd: number;
  updated_at?: string;
  updated_by?: string | null;
}

const db = supabase as unknown as {
  from: (table: string) => {
    select: (cols: string) => {
      order: (
        col: string,
        opts: { ascending: boolean },
      ) => {
        order: (
          col: string,
          opts: { ascending: boolean },
        ) => Promise<{ data: Record<string, unknown>[] | null; error: unknown }>;
      };
    };
    upsert: (
      values: Record<string, unknown>,
      opts: { onConflict: string },
    ) => Promise<{ error: unknown }>;
  };
};

export async function fetchPricingRows(): Promise<PricingRow[]> {
  try {
    const { data, error } = await db
      .from("pricing_config")
      .select("key, label, category, amount_usd, updated_at, updated_by")
      .order("category", { ascending: true })
      .order("label", { ascending: true });

    if (error || !data) return [];

    return data.map((row) => ({
      key: String(row.key ?? ""),
      label: String(row.label ?? ""),
      category: String(row.category ?? "equipment"),
      amount_usd: Number(row.amount_usd) || 0,
      updated_at: row.updated_at ? String(row.updated_at) : undefined,
      updated_by: row.updated_by ? String(row.updated_by) : null,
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
  const { error } = await db.from("pricing_config").upsert(
    {
      key: row.key,
      label: row.label,
      category: row.category,
      amount_usd: row.amount_usd,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "key" },
  );

  if (error) {
    throw error instanceof Error ? error : new Error("No se pudo guardar el precio.");
  }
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
