import { supabase } from './supabaseClient';

export const ROLES = ['Video Editing (Premiere / DaVinci)', 'YouTube Thumbnail & Graphic Design', 'Cameraman / Drone Operator', 'Scriptwriting & Content Strategy', 'Web & App Development', 'YouTube Creator / Brand'];

// Named one by one so private columns (email) are never requested.
export const PROFILE_COLUMNS = 'id, created_at, user_id, account_type, full_name, primary_role, city, rate, available_from, available_to, avatar_url, portfolio_urls';

export const today = () => new Date().toLocaleDateString('en-CA'); // YYYY-MM-DD in local time

const findProfile = async (userId) => {
  const { data, error } = await supabase.from('profiles').select(PROFILE_COLUMNS).eq('user_id', userId).limit(1);
  if (error) throw error;
  return data[0] || null;
};

async function load(account) {
  const existing = await findProfile(account.id);
  if (existing) return { profile: existing, created: false };
  // Sign-up details wait in the account until the email is confirmed.
  const m = account.user_metadata || {};
  if (!m.primary_role) return { profile: null, created: false };
  const { data, error } = await supabase.from('profiles').insert([{
    user_id: account.id, account_type: m.account_type || 'Freelancer', full_name: m.full_name, primary_role: m.primary_role,
    city: m.city || null, rate: m.rate || null, available_from: m.available_from || null, available_to: m.available_to || null, portfolio_urls: [],
  }]).select(PROFILE_COLUMNS);
  if (error?.code === '23505') return { profile: await findProfile(account.id), created: false }; // another tab was first
  if (error) throw error;
  return { profile: data[0], created: true };
}

// Finds this account's profile, or creates it from the sign-up form. Callers at the same moment share one attempt.
const running = new Map();
export function ensureProfile(account) {
  if (!running.has(account.id)) running.set(account.id, load(account).finally(() => running.delete(account.id)));
  return running.get(account.id);
}
