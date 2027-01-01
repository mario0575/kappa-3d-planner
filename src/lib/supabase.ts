import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import * as lovableClientModule from "@/integrations/supabase/client";

const maybeLovableClient = (
  lovableClientModule as unknown as { supabase?: SupabaseClient }
).supabase;

const supabaseUrl =
  (import.meta.env.VITE_SUPABASE_URL as string | undefined) ?? "";
const supabaseAnonKey =
  (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) ?? "";

export const supabase: SupabaseClient =
  maybeLovableClient ?? createClient(supabaseUrl, supabaseAnonKey);
