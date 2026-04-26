import { createClient } from '@supabase/supabase-js';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

export const supabase = createClient(url, anon, {
  auth: { persistSession: true, autoRefreshToken: true },
});

export type Conversation = {
  id: string;
  created_at: string;
  secteur: string | null;
  site_actuel: string | null;
  priorite: string | null;
  completed: boolean;
  whatsapp_clicked: boolean;
  user_agent: string | null;
  referrer: string | null;
};
