import { createClient } from "@supabase/supabase-js";
import { isPreview, previewFetch } from "./preview";

export const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY,
  isPreview ? { global: { fetch: previewFetch } } : undefined
);