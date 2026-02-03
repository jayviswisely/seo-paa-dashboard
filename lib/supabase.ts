import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// Database types
export interface PAAAnalysis {
  id?: number;
  user_id?: string;
  keyword: string;
  total_questions: number;
  questions: any[];
  created_at?: string;
}

export interface UserProfile {
  id: string;
  email: string;
  credits: number;
  total_analyses: number;
  created_at?: string;
  updated_at?: string;
}

// Auth helper functions
export async function signInWithGoogle() {
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: `${window.location.origin}/auth/callback`
    }
  });
  
  if (error) {
    console.error('Error signing in with Google:', error);
    throw error;
  }
  
  return data;
}

export async function signInWithEmail(email: string, password: string) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password
  });
  
  if (error) {
    console.error('Error signing in:', error);
    throw error;
  }
  
  return data;
}

export async function signUpWithEmail(email: string, password: string) {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: `${window.location.origin}/auth/callback`
    }
  });
  
  if (error) {
    console.error('Error signing up:', error);
    throw error;
  }
  
  return data;
}

export async function signOut() {
  const { error } = await supabase.auth.signOut();
  
  if (error) {
    console.error('Error signing out:', error);
    throw error;
  }
}

export async function getCurrentUser() {
  const { data: { user }, error } = await supabase.auth.getUser();
  
  if (error) {
    console.error('Error getting current user:', error);
    return null;
  }
  
  return user;
}

// Credit management functions
export async function getUserProfile(userId: string): Promise<UserProfile | null> {
  const { data, error } = await supabase
    .from('user_profiles')
    .select('*')
    .eq('id', userId)
    .single();
  
  if (error) {
    console.error('Error fetching user profile:', error);
    return null;
  }
  
  return data;
}

export async function useCredit(userId: string): Promise<{ success: boolean; remainingCredits: number }> {
  const { data, error } = await supabase.rpc('use_credit', {
    user_id_param: userId
  });
  
  if (error) {
    console.error('Error using credit:', error);
    return { success: false, remainingCredits: 0 };
  }
  
  if (data && data.length > 0) {
    return {
      success: data[0].success,
      remainingCredits: data[0].remaining_credits
    };
  }
  
  return { success: false, remainingCredits: 0 };
}

export async function getUserCredits(userId: string): Promise<number> {
  const { data, error } = await supabase.rpc('get_user_credits', {
    user_id_param: userId
  });
  
  if (error) {
    console.error('Error getting user credits:', error);
    return 0;
  }
  
  return data || 0;
}

// PAA Analysis functions (updated with user_id)
export async function savePAAAnalysis(analysisData: PAAAnalysis, userId: string) {
  const { data, error } = await supabase
    .from('paa_analyses')
    .insert([
      {
        user_id: userId,
        keyword: analysisData.keyword,
        total_questions: analysisData.total_questions,
        questions: analysisData.questions,
      }
    ])
    .select();

  if (error) {
    console.error('Error saving to Supabase:', error);
    throw error;
  }

  return data;
}

export async function getPAAAnalyses(userId: string, limit = 20) {
  const { data, error } = await supabase
    .from('paa_analyses')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(limit);

  if (error) {
    console.error('Error fetching from Supabase:', error);
    throw error;
  }

  return data;
}

export async function deletePAAAnalysis(id: number, userId: string) {
  const { error } = await supabase
    .from('paa_analyses')
    .delete()
    .eq('id', id)
    .eq('user_id', userId);

  if (error) {
    console.error('Error deleting from Supabase:', error);
    throw error;
  }
}

export async function deleteAllPAAAnalyses(userId: string) {
  const { error } = await supabase
    .from('paa_analyses')
    .delete()
    .eq('user_id', userId);

  if (error) {
    console.error('Error deleting all analyses:', error);
    throw error;
  }
}
