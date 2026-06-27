import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://mock-project-url.supabase.co';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 'mock-anon-key';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export const initializeAnonymousSession = async () => {
  try {
    const { data: { session }, error } = await supabase.auth.getSession();
    if (error) {
      console.error('Error fetching Supabase session:', error.message);
      return null;
    }
    
    if (!session) {
      const { data, error: signInError } = await supabase.auth.signInAnonymously();
      if (signInError) {
        console.error('Error signing in anonymously:', signInError.message);
        return null;
      }
      return data.session;
    }

    return session;
  } catch (err) {
    console.error('Exception during anonymous auth init:', err);
    return null;
  }
};
