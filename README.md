# SEO PAA Dashboard - People Also Ask Analysis with AI

A Next.js dashboard that scrapes Google's "People Also Ask" questions for specified keywords and generates AI-optimized answers using Gemini Pro.

## 🌟 Features

- **PAA Question Scraping**: Extract "People Also Ask" questions from Google search results
- **AI-Powered Answers**: Generate comprehensive answers using Google Gemini Pro
- **Answer Optimization**: Two-pass AI optimization for ChatGPT-preferred content formats
- **Interactive Dashboard**: Real-time data visualization with charts
- **Data Persistence**: Optional Supabase integration for storing analysis results
- **Export Functionality**: Download results as JSON
- **Responsive Design**: Mobile-friendly interface with Tailwind CSS

## 🛠️ Tech Stack

- **Framework**: Next.js 14 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **AI**: Google Gemini Pro
- **Charts**: Recharts
- **Database**: Supabase (optional)
- **Deployment**: Vercel

## 📋 Prerequisites

- Node.js 18+ installed
- Google Gemini API key ([Get it here](https://makersuite.google.com/app/apikey))
- Supabase account (optional) ([Sign up](https://supabase.com))

## 🚀 Quick Start

### 1. Clone and Install

```bash
# Navigate to project directory
cd seo-paa-dashboard

# Install dependencies
npm install
```

### 2. Environment Setup

Create a `.env.local` file in the root directory:

```env
# Required: Gemini API Key
NEXT_PUBLIC_GEMINI_API_KEY=your_gemini_api_key_here

# Optional: Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key

# Optional: Apify for advanced scraping
APIFY_API_KEY=your_apify_key_here
```

### 3. Run Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## 📊 How It Works

### Workflow

1. **Input Keyword**: Enter a keyword (e.g., 滴雞精推薦, 滴雞精品牌)
2. **Scrape PAA**: System extracts "People Also Ask" questions
3. **Generate Answers**: Gemini Pro creates comprehensive answers
4. **Optimize Content**: Second pass optimizes for engagement and clarity
5. **Visualize Data**: Dashboard displays results with charts
6. **Save Results**: Optional storage in Supabase database

### AI Optimization Process

#### First Pass: Initial Answer
- Comprehensive information
- Clear, concise language
- Relevant details and examples
- 150-250 words

#### Second Pass: Optimization
- Direct answer upfront
- Bullet points/numbered lists
- Specific examples and data
- Short paragraphs (2-3 sentences)
- Conversational tone
- Actionable insights
- Key takeaways

## 🗄️ Supabase Setup (Optional)

### 1. Create Supabase Project

1. Go to [supabase.com](https://supabase.com)
2. Create a new project
3. Copy your project URL and anon key

### 2. Create Database Table

Run this SQL in Supabase SQL Editor:

```sql
-- Create the paa_analyses table
CREATE TABLE paa_analyses (
  id BIGSERIAL PRIMARY KEY,
  keyword TEXT NOT NULL,
  total_questions INTEGER NOT NULL,
  questions JSONB NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW())
);

-- Create index for faster keyword searches
CREATE INDEX idx_paa_keyword ON paa_analyses(keyword);
CREATE INDEX idx_paa_created_at ON paa_analyses(created_at DESC);

-- Enable Row Level Security (optional)
ALTER TABLE paa_analyses ENABLE ROW LEVEL SECURITY;

-- Create policy to allow all operations (adjust based on your needs)
CREATE POLICY "Allow all operations" ON paa_analyses
  FOR ALL
  USING (true)
  WITH CHECK (true);
```

### 3. Update Environment Variables

Add your Supabase credentials to `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

## 🚢 Deployment

### Deploy to Vercel

1. **Push to GitHub**
   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   git remote add origin your-github-repo-url
   git push -u origin main
   ```

2. **Deploy on Vercel**
   - Go to [vercel.com](https://vercel.com)
   - Click "New Project"
   - Import your GitHub repository
   - Add environment variables:
     - `NEXT_PUBLIC_GEMINI_API_KEY`
     - `NEXT_PUBLIC_SUPABASE_URL` (optional)
     - `NEXT_PUBLIC_SUPABASE_ANON_KEY` (optional)
   - Click "Deploy"

3. **Access Your Dashboard**
   - Your app will be available at `https://your-app.vercel.app`

### Alternative: Manual Deployment

```bash
# Build the application
npm run build

# Start production server
npm start
```

## 🔧 Configuration

### Customizing PAA Scraping

The current implementation uses simulated PAA questions. For production use with real Google scraping:

1. **Option 1: Use Apify**
   - Sign up at [apify.com](https://apify.com)
   - Get API key
   - Use Google Search Scraper actor
   - Update `app/api/scrape-paa/route.ts` with Apify integration

2. **Option 2: Custom Scraping**
   - Implement your own scraping solution
   - Consider using Puppeteer or Playwright
   - Handle rate limiting and CAPTCHA

### Modifying AI Prompts

Edit prompts in `app/api/scrape-paa/route.ts`:
- `initialPrompt`: Controls initial answer generation
- `optimizedPrompt`: Controls optimization criteria

## 📈 Features Breakdown

### Dashboard Components

- **Search Bar**: Enter keywords for analysis
- **Summary Cards**: Display key metrics
  - Total questions found
  - Average word count
  - Current keyword
- **Charts**:
  - Bar Chart: Answer length distribution
  - Pie Chart: Question type breakdown
- **Results Section**: Detailed Q&A with optimization comparison
- **History**: View previous analyses

### Data Export

Click the download icon to export results as JSON:
```json
{
  "keyword": "滴雞精推薦",
  "totalQuestions": 6,
  "questions": [...],
  "timestamp": "2025-01-30T..."
}
```

## 🎯 Use Cases

1. **SEO Research**: Identify common user questions for content planning
2. **Content Creation**: Generate optimized answers for blog posts
3. **FAQ Development**: Build comprehensive FAQ sections
4. **Competitor Analysis**: Compare question coverage across keywords
5. **Content Gap Analysis**: Find missing content opportunities

## 🔍 Advanced Usage

### Batch Processing

Process multiple keywords from Excel file:

```typescript
import * as XLSX from 'xlsx';

async function processBatch(keywords: string[]) {
  const results = [];
  
  for (const keyword of keywords) {
    const response = await fetch('/api/scrape-paa', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ keyword }),
    });
    
    const data = await response.json();
    results.push(data);
  }
  
  return results;
}
```

### Integration with Google Sheets

Use the Sheets API to import/export data directly.

## 🐛 Troubleshooting

### Common Issues

1. **API Key Invalid**
   - Verify Gemini API key is correct
   - Check API key has proper permissions
   - Ensure no extra spaces in `.env.local`

2. **No Questions Found**
   - Keyword might not have PAA results
   - Try different keyword variations
   - Check scraping implementation

3. **Supabase Connection Error**
   - Verify Supabase URL and key
   - Check database table exists
   - Review RLS policies

4. **Build Errors**
   - Clear `.next` folder: `rm -rf .next`
   - Delete `node_modules`: `rm -rf node_modules`
   - Reinstall: `npm install`

## 📝 License

This project is for educational and demonstration purposes.

## 🤝 Contributing

Contributions welcome! Please feel free to submit issues and pull requests.

## 📧 Support

For questions or issues, please open a GitHub issue.

## 🎓 Resources

- [Next.js Documentation](https://nextjs.org/docs)
- [Gemini API Documentation](https://ai.google.dev/docs)
- [Supabase Documentation](https://supabase.com/docs)
- [Apify Google Search Scraper](https://apify.com/apify/google-search-scraper)
- [Tailwind CSS](https://tailwindcss.com/docs)

---

Built with ❤️ using Next.js and Gemini Pro
