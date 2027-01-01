import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { supabase as lovableSupabase } from "@/integrations/supabase/client";

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const supabase: SupabaseClient =
  (lovableSupabase as SupabaseClient | undefined) ??
  createClient(url ?? "", anonKey ?? "");
