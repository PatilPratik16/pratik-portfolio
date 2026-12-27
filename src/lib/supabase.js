import { createClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

// Read before createClient, which consumes the hash that password reset links arrive with
const hash = new URLSearchParams(window.location.hash.slice(1));
export const arrival = {
  recovery: hash.get("type") === "recovery" && !hash.has("error"),
  error: hash.get("error_description"),
};

/** Browser client for the private inbox; null until the variables are set. Row Level Security guards the data. */
export const supabase = url && key ? createClient(url, key) : null;
