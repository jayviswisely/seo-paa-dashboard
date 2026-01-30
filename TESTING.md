# Testing and Usage Guide

## 🧪 Testing Workflow

### Local Development Testing

#### 1. Setup Environment

```bash
# Install dependencies
npm install

# Copy environment template
cp .env.local.example .env.local

# Edit .env.local and add your API keys
nano .env.local
```

#### 2. Start Development Server

```bash
npm run dev
```

Visit: http://localhost:3000

#### 3. Test Basic Functionality

**Test 1: Single Keyword Analysis**
- Enter keyword: "滴雞精推薦"
- Click "Analyze"
- Verify:
  - [ ] Loading indicator appears
  - [ ] Results display with correct keyword
  - [ ] Questions are shown
  - [ ] Optimized answers are generated
  - [ ] Charts render properly

**Test 2: Different Keywords**
Try various keywords from the Excel file:
- 滴雞精品牌
- 老協珍熬雞精
- 娘家滴雞精

**Test 3: Chart Functionality**
- [ ] Bar chart shows word counts
- [ ] Pie chart displays question types
- [ ] Charts are responsive

**Test 4: Export Functionality**
- Click download icon
- Verify JSON file downloads with correct data

### API Endpoint Testing

#### Test PAA Scraping API

```bash
# Using curl
curl -X POST http://localhost:3000/api/scrape-paa \
  -H "Content-Type: application/json" \
  -d '{"keyword":"滴雞精推薦"}'

# Expected response:
{
  "keyword": "滴雞精推薦",
  "totalQuestions": 6,
  "questions": [...]
}
```

#### Test with Apify (if configured)

```bash
curl -X POST http://localhost:3000/api/scrape-paa-apify \
  -H "Content-Type: application/json" \
  -d '{"keyword":"滴雞精推薦"}'
```

### Supabase Integration Testing

#### 1. Verify Database Connection

Create a test file: `test-supabase.js`

```javascript
const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

async function testConnection() {
  const { data, error } = await supabase
    .from('paa_analyses')
    .select('count');
  
  if (error) {
    console.error('❌ Connection failed:', error);
  } else {
    console.log('✅ Connection successful!');
  }
}

testConnection();
```

Run: `node test-supabase.js`

#### 2. Test Data Insertion

```javascript
async function testInsert() {
  const { data, error } = await supabase
    .from('paa_analyses')
    .insert([{
      keyword: 'test',
      total_questions: 3,
      questions: [{ question: 'test', answer: 'test' }]
    }])
    .select();
  
  console.log(error ? '❌ Insert failed' : '✅ Insert successful', data);
}
```

### Performance Testing

#### 1. Response Time Measurement

```javascript
async function measurePerformance(keyword) {
  const start = Date.now();
  
  const response = await fetch('/api/scrape-paa', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ keyword })
  });
  
  const data = await response.json();
  const duration = Date.now() - start;
  
  console.log(`⏱️  Processing time: ${duration}ms`);
  console.log(`📊 Questions processed: ${data.totalQuestions}`);
  console.log(`📈 Average per question: ${Math.round(duration / data.totalQuestions)}ms`);
}
```

#### 2. Batch Processing Test

Process multiple keywords:

```javascript
const keywords = ['滴雞精推薦', '滴雞精品牌', '老協珍熬雞精'];

async function batchTest() {
  for (const keyword of keywords) {
    console.log(`\n🔍 Testing: ${keyword}`);
    await measurePerformance(keyword);
    await new Promise(resolve => setTimeout(resolve, 2000)); // Delay between requests
  }
}
```

## 📊 Sample Test Data

### Test Keywords (from Excel)

High Priority (should export to slides):
1. 滴雞精推薦 - 28,500 impressions
2. 滴雞精推薦ptt - 15,600 impressions
3. 老協珍熬雞精 - 12,400 impressions
4. 滴雞精品牌 - 11,200 impressions

Medium Priority:
5. 滴雞精哪裡買 - 9,800 impressions
6. 滴雞精比較 - 8,900 impressions

### Expected PAA Questions

For "滴雞精推薦":
- 滴雞精的功效是什麼？
- 如何選擇好的滴雞精品牌？
- 滴雞精和雞精有什麼不同？
- 孕婦可以喝滴雞精嗎？
- 滴雞精什麼時候喝最好？
- 滴雞精有副作用嗎？

## 🐛 Common Issues and Solutions

### Issue 1: API Key Invalid

**Symptom**: "API key not valid" error

**Solution**:
1. Check `.env.local` has correct key
2. Verify no spaces or quotes around key
3. Restart dev server after changing .env
4. Test key directly at https://makersuite.google.com

### Issue 2: No Questions Returned

**Symptom**: "No PAA questions found"

**Solutions**:
1. Try different keyword variations
2. Check if Apify is configured (for real scraping)
3. Verify internet connection
4. Check API rate limits

### Issue 3: Slow Response

**Symptom**: Takes >30 seconds to process

**Solutions**:
1. Reduce number of questions processed
2. Optimize Gemini Pro prompts
3. Implement caching
4. Use streaming responses

### Issue 4: Charts Not Rendering

**Symptom**: Empty chart areas

**Solutions**:
1. Check browser console for errors
2. Verify recharts is installed
3. Check data format matches chart expectations
4. Ensure parent container has height

### Issue 5: Supabase Connection Failed

**Symptom**: Database errors

**Solutions**:
1. Verify Supabase URL and key
2. Check table exists (run schema.sql)
3. Verify RLS policies
4. Check network connectivity

## ✅ Pre-Deployment Checklist

### Code Quality
- [ ] All TypeScript errors resolved
- [ ] No console.errors in production code
- [ ] Environment variables properly configured
- [ ] API keys stored securely

### Functionality
- [ ] All features work in development
- [ ] Charts render correctly
- [ ] Export functionality works
- [ ] Error handling is proper
- [ ] Loading states display correctly

### Performance
- [ ] Page loads in <3 seconds
- [ ] API responses in <10 seconds
- [ ] No memory leaks
- [ ] Proper cleanup on unmount

### Security
- [ ] No API keys in client code
- [ ] CORS properly configured
- [ ] Input validation implemented
- [ ] SQL injection prevention (Supabase)

### Deployment
- [ ] Build succeeds locally (`npm run build`)
- [ ] Environment variables documented
- [ ] README.md complete
- [ ] Deployment guide tested

## 📈 Success Metrics

After deployment, monitor:

1. **Response Times**
   - API calls: <10s average
   - Page load: <3s
   - Chart render: <1s

2. **Success Rates**
   - API success rate: >95%
   - Question extraction: >90%
   - Answer generation: >98%

3. **User Experience**
   - Mobile responsiveness
   - Chart readability
   - Error message clarity

## 🔄 Continuous Testing

Set up automated tests:

```bash
# Add to package.json
"scripts": {
  "test": "node scripts/test-all.js",
  "test:api": "node scripts/test-api.js",
  "test:db": "node scripts/test-supabase.js"
}
```

Run regularly:
```bash
npm test
```

## 📝 Test Results Log

Keep a log of test results:

```
Date: 2025-01-30
Tester: [Your Name]
Environment: Development

Test Results:
✅ Single keyword analysis - PASSED
✅ Multiple keywords - PASSED
✅ Chart rendering - PASSED
✅ Export functionality - PASSED
⚠️  Supabase integration - NEEDS_SETUP
❌ Apify scraping - API_KEY_NEEDED

Notes:
- Response time ~8s per keyword
- All charts display correctly
- Need to configure Supabase before production
```

---

Happy Testing! 🚀
