export interface SavedQuotePayload {
  stateCode: string;
  trailerType: "kitchen" | "snow_cone";
  length: number;
  sinkInches: 63 | 74 | 92;
  promo: string;
  sellerDiscountUsd: number;
  hiddenCostUsd: number;
  miles: number;
  paymentMode: "cash" | "rent2own";
  customDownPayment?: number;
  clientName: string;
  clientPhone: string;
  windows: unknown[];
  items: unknown[];
}

export interface SavedQuoteRecord {
  id: string;
  client_name: string;
  client_phone: string;
  state_code: string;
  trailer_type: "kitchen" | "snow_cone";
  length_ft: number;
  sink_inches: number;
  payment_mode: "cash" | "rent2own";
  total_cash: number;
  payload: SavedQuotePayload;
  created_at: string;
}

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
const LOCAL_KEY = "kappa_saved_quotes_v1";

function headers() {
  return {
    apikey: SUPABASE_KEY || "",
    Authorization: `Bearer ${SUPABASE_KEY || ""}`,
    "Content-Type": "application/json",
    Prefer: "return=representation",
  };
}

function readLocal(): SavedQuoteRecord[] {
  try {
    return JSON.parse(localStorage.getItem(LOCAL_KEY) || "[]");
  } catch {
    return [];
  }
}

function writeLocal(list: SavedQuoteRecord[]) {
  try {
    localStorage.setItem(LOCAL_KEY, JSON.stringify(list));
  } catch {
    // ignore storage errors
  }
}

export async function listSavedQuotes(): Promise<SavedQuoteRecord[]> {
  if (SUPABASE_URL && SUPABASE_KEY) {
    const res = await fetch(
      `${SUPABASE_URL}/rest/v1/saved_quotes?select=*&order=created_at.desc`,
      { headers: headers() }
    );
    if (res.ok) {
      const data = (await res.json()) as SavedQuoteRecord[];
      writeLocal(data);
      return data;
    }
  }
  return readLocal();
}

export async function saveQuoteRecord(input: {
  client_name: string;
  client_phone: string;
  state_code: string;
  trailer_type: "kitchen" | "snow_cone";
  length_ft: number;
  sink_inches: number;
  payment_mode: "cash" | "rent2own";
  total_cash: number;
  payload: SavedQuotePayload;
}): Promise<SavedQuoteRecord> {
  if (SUPABASE_URL && SUPABASE_KEY) {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/saved_quotes`, {
      method: "POST",
      headers: headers(),
      body: JSON.stringify(input),
    });
    if (res.ok) {
      const rows = (await res.json()) as SavedQuoteRecord[];
      return rows[0];
    }
  }
  const localRecord: SavedQuoteRecord = {
    ...input,
    id: crypto.randomUUID(),
    created_at: new Date().toISOString(),
  };
  const updated = [localRecord, ...readLocal()];
  writeLocal(updated);
  return localRecord;
}

export async function deleteSavedQuote(id: string): Promise<void> {
  if (SUPABASE_URL && SUPABASE_KEY) {
    await fetch(`${SUPABASE_URL}/rest/v1/saved_quotes?id=eq.${encodeURIComponent(id)}`, {
      method: "DELETE",
      headers: headers(),
    });
  }
  writeLocal(readLocal().filter((q) => q.id !== id));
}
