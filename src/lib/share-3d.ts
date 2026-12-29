export type SharedTrailerType = "kitchen" | "snow_cone";

export interface Shared3DQuotePayload {
  client_name: string;
  length_ft: number;
  trailer_type: SharedTrailerType;
  windows: unknown[];
  items: {
    type: string;
    x: number;
    y: number;
    w: number;
    h: number;
    rotation: number;
  }[];
}

export interface Shared3DQuoteRecord extends Shared3DQuotePayload {
  id: string;
  created_at?: string;
}

const TABLE_NAME = "shared_3d_quotes";

function getSupabaseConfig(): { url: string; anonKey: string } {
  const url = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim();
  const anonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim();

  if (!url || !anonKey) {
    throw new Error(
      "Falta configurar VITE_SUPABASE_URL o VITE_SUPABASE_ANON_KEY en el archivo .env."
    );
  }

  return { url: url.replace(/\/+$/, ""), anonKey };
}

function buildHeaders(anonKey: string, includeJson = false): Record<string, string> {
  const headers: Record<string, string> = {
    apikey: anonKey,
  };

  if (anonKey.startsWith("eyJ")) {
    headers.Authorization = `Bearer ${anonKey}`;
  }

  if (includeJson) {
    headers["Content-Type"] = "application/json";
    headers.Prefer = "return=representation";
  }

  return headers;
}

export function buildShared3DUrl(id: string): string {
  const cleanId = encodeURIComponent(id.trim());
  if (typeof window === "undefined") {
    return `/?share=${cleanId}`;
  }
  const base = `${window.location.origin}${window.location.pathname}`.replace(/\/+$/, "");
  return `${base || window.location.origin}/?share=${cleanId}`;
}

export async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback abajo
  }

  try {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.left = "-9999px";
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export async function saveShared3DQuote(payload: Shared3DQuotePayload): Promise<string> {
  const { url, anonKey } = getSupabaseConfig();

  const response = await fetch(`${url}/rest/v1/${TABLE_NAME}`, {
    method: "POST",
    headers: buildHeaders(anonKey, true),
    body: JSON.stringify([payload]),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Supabase error al guardar (${response.status}): ${errorText}`);
  }

  const rows = (await response.json()) as Array<{ id?: string }>;
  const id = rows?.[0]?.id;
  if (!id) {
    throw new Error("Supabase no devolvió el ID del enlace 3D.");
  }

  return id;
}

export async function loadShared3DQuote(id: string): Promise<Shared3DQuoteRecord | null> {
  const { url, anonKey } = getSupabaseConfig();
  const cleanId = encodeURIComponent(id.trim());

  const response = await fetch(
    `${url}/rest/v1/${TABLE_NAME}?id=eq.${cleanId}&select=*&limit=1`,
    {
      method: "GET",
      headers: buildHeaders(anonKey, false),
    }
  );

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Supabase error al cargar (${response.status}): ${errorText}`);
  }

  const rows = (await response.json()) as Shared3DQuoteRecord[];
  return rows?.[0] ?? null;
}