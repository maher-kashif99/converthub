import { createClient } from '@supabase/supabase-js';

// Supabase connection. Values come from the .env file
// (VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY).
// The anon key is a public client key — row level security in the
// database is what protects each user's data.
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase =
  supabaseUrl && supabaseAnonKey ? createClient(supabaseUrl, supabaseAnonKey) : null;
