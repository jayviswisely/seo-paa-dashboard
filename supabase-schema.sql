-- Supabase Database Schema for SEO PAA Dashboard
-- Execute this SQL in Supabase SQL Editor

-- Create the main table for storing PAA analyses
CREATE TABLE IF NOT EXISTS paa_analyses (
  id BIGSERIAL PRIMARY KEY,
  keyword TEXT NOT NULL,
  total_questions INTEGER NOT NULL,
  questions JSONB NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW()),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW())
);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_paa_keyword ON paa_analyses(keyword);
CREATE INDEX IF NOT EXISTS idx_paa_created_at ON paa_analyses(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_paa_keyword_created ON paa_analyses(keyword, created_at DESC);

-- Create a function to automatically update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = TIMEZONE('utc', NOW());
  RETURN NEW;
END;
$$ language 'plpgsql';

-- Create trigger to call the update function
DROP TRIGGER IF EXISTS update_paa_analyses_updated_at ON paa_analyses;
CREATE TRIGGER update_paa_analyses_updated_at
  BEFORE UPDATE ON paa_analyses
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Enable Row Level Security (RLS)
ALTER TABLE paa_analyses ENABLE ROW LEVEL SECURITY;

-- Create policy to allow all operations (adjust based on your security needs)
DROP POLICY IF EXISTS "Allow all operations" ON paa_analyses;
CREATE POLICY "Allow all operations" ON paa_analyses
  FOR ALL
  USING (true)
  WITH CHECK (true);

-- Optional: Create a view for statistics
CREATE OR REPLACE VIEW paa_statistics AS
SELECT 
  keyword,
  COUNT(*) as analysis_count,
  AVG(total_questions) as avg_questions,
  MAX(created_at) as last_analyzed,
  MIN(created_at) as first_analyzed
FROM paa_analyses
GROUP BY keyword;

-- Optional: Create a function to get recent keywords
CREATE OR REPLACE FUNCTION get_recent_keywords(limit_count INTEGER DEFAULT 10)
RETURNS TABLE (
  keyword TEXT,
  total_questions INTEGER,
  created_at TIMESTAMP WITH TIME ZONE
) AS $$
BEGIN
  RETURN QUERY
  SELECT DISTINCT ON (p.keyword)
    p.keyword,
    p.total_questions,
    p.created_at
  FROM paa_analyses p
  ORDER BY p.keyword, p.created_at DESC
  LIMIT limit_count;
END;
$$ LANGUAGE plpgsql;

-- Optional: Create a function to search by keyword
CREATE OR REPLACE FUNCTION search_paa_analyses(search_term TEXT)
RETURNS SETOF paa_analyses AS $$
BEGIN
  RETURN QUERY
  SELECT *
  FROM paa_analyses
  WHERE keyword ILIKE '%' || search_term || '%'
  ORDER BY created_at DESC;
END;
$$ LANGUAGE plpgsql;

-- Grant necessary permissions (adjust role name if needed)
-- GRANT ALL ON paa_analyses TO authenticated;
-- GRANT ALL ON paa_analyses TO anon;

-- Comments for documentation
COMMENT ON TABLE paa_analyses IS 'Stores Google People Also Ask analyses with AI-generated answers';
COMMENT ON COLUMN paa_analyses.keyword IS 'The search keyword analyzed';
COMMENT ON COLUMN paa_analyses.total_questions IS 'Number of PAA questions found';
COMMENT ON COLUMN paa_analyses.questions IS 'JSONB array of questions with AI answers';
COMMENT ON COLUMN paa_analyses.created_at IS 'Timestamp when the analysis was created';
COMMENT ON COLUMN paa_analyses.updated_at IS 'Timestamp when the analysis was last updated';
