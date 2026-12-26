import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

// What an email link brought us here for. Read before Supabase tidies the address.
const hash = new URLSearchParams(window.location.hash.slice(1));
export const emailLink = { kind: hash.get('type') === 'recovery' ? 'reset' : hash.get('error_code') ? 'expired' : '' };

export const supabase = createClient(supabaseUrl, supabaseAnonKey);