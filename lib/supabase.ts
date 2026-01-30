import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// Database types
export interface PAAAnalysis {
  id?: number;
  keyword: string;
  total_questions: number;
  questions: any[];
  created_at?: string;
}

// Helper functions for database operations
export async function savePAAAnalysis(data: PAAAnalysis) {
  const { data: result, error } = await supabase
    .from('paa_analyses')
    .insert([
      {
        keyword: data.keyword,
        total_questions: data.total_questions,
        questions: data.questions,
      }
    ])
    .select();

  if (error) {
    console.error('Error saving to Supabase:', error);
    throw error;
  }

  return result;
}

export async function getPAAAnalyses(limit = 10) {
  const { data, error } = await supabase
    .from('paa_analyses')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(limit);

  if (error) {
    console.error('Error fetching from Supabase:', error);
    throw error;
  }

  return data;
}

export async function getPAAAnalysisByKeyword(keyword: string) {
  const { data, error } = await supabase
    .from('paa_analyses')
    .select('*')
    .eq('keyword', keyword)
    .order('created_at', { ascending: false })
    .limit(1)
    .single();

  if (error && error.code !== 'PGRST116') { // PGRST116 is "not found" error
    console.error('Error fetching from Supabase:', error);
    throw error;
  }

  return data;
}
