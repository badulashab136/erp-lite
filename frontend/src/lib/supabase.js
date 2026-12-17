import { createClient } from '@supabase/supabase-js';

// Supabase client. Set the two values in frontend/.env.local (see .env.example).
// The anon key is public by design; row-level security protects the data.
const url = import.meta.env.VITE_SUPABASE_URL;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabaseReady = Boolean(url && anonKey);

export const supabase = supabaseReady ? createClient(url, anonKey) : null;
