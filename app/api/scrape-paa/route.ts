import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenerativeAI } from '@google/generative-ai';

const genAI = new GoogleGenerativeAI(process.env.NEXT_PUBLIC_GEMINI_API_KEY || '');
const APIFY_API_KEY = process.env.APIFY_API_KEY || '';

export async function POST(request: NextRequest) {
  try {
    const { keyword } = await request.json();

    if (!keyword) {
      return NextResponse.json({ error: 'Keyword is required' }, { status: 400 });
    }

    // Step 1: Scrape PAA questions (Apify if available, fallback to mock)
    let paaQuestions: string[] = [];
    
    if (APIFY_API_KEY) {
      try {
        console.log('Using Apify for real scraping...');
        paaQuestions = await scrapeWithApify(keyword);
      } catch (error) {
        console.error('Apify failed, using fallback:', error);
        paaQuestions = await scrapePAAQuestions(keyword);
      }
    } else {
      console.log('No Apify key, using mock data');
      paaQuestions = await scrapePAAQuestions(keyword);
    }

    if (paaQuestions.length === 0) {
      return NextResponse.json({ 
        keyword,
        questions: [],
        message: 'No PAA questions found for this keyword'
      });
    }

    // Step 2: Generate AI answers - OPTIMIZED to use only 1 API call per question
    const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });
    
    const answeredQuestions = await Promise.all(
      paaQuestions.map(async (question) => {
        try {
          // SINGLE API CALL with combined prompt - saves quota!
          const combinedPrompt = `作為SEO專家，請針對以下問題提供優化的答案："${question}"

要求：
1. 直接給出答案（結論優先）
2. 適當使用項目符號或編號列表
3. 包含具體例子或數據
4. 段落簡短（2-3句為限）
5. 使用對話但專業的語氣
6. 提供可行的見解
7. 以關鍵要點或下一步行動結尾
8. 字數控制在150-250字
9. 優化以適合精選摘要和AI助手

請用繁體中文提供優化答案：`;

          const result = await model.generateContent(combinedPrompt);
          const optimizedAnswer = result.response.text();

          // Count ALL characters (including Chinese, English, numbers, punctuation, spaces, newlines)
          const totalChars = optimizedAnswer.length;
          
          // Also provide Chinese character count (optional, for reference)
          const chineseChars = (optimizedAnswer.match(/[\u4e00-\u9fa5]/g) || []).length;
          
          console.log(`Question: ${question.substring(0, 30)}... | Total chars: ${totalChars} | Chinese chars: ${chineseChars}`);
          
          return {
            question,
            initialAnswer: optimizedAnswer,
            optimizedAnswer,
            wordCount: totalChars, // Total character count (all chars)
            charCount: totalChars, // Same as wordCount
            chineseCharCount: chineseChars // Pure Chinese characters only
          };
        } catch (error) {
          console.error(`Error processing question: ${question}`, error);
          return {
            question,
            initialAnswer: '生成答案時發生錯誤 - API配額可能已超過限制',
            optimizedAnswer: '生成答案時發生錯誤 - API配額可能已超過限制',
            error: true,
            wordCount: 0,
            charCount: 0,
            chineseCharCount: 0
          };
        }
      })
    );

    return NextResponse.json({
      keyword,
      totalQuestions: paaQuestions.length,
      questions: answeredQuestions,
      method: APIFY_API_KEY ? 'apify' : 'mock',
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('Error in scrape-paa API:', error);
    return NextResponse.json(
      { error: 'Failed to process request', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}

// Real Apify scraping
async function scrapeWithApify(keyword: string): Promise<string[]> {
  const apifyUrl = `https://api.apify.com/v2/acts/apify~google-search-scraper/run-sync-get-dataset-items?token=${APIFY_API_KEY}`;
  
  const requestBody = {
    queries: keyword,
    maxPagesPerQuery: 1,
    resultsPerPage: 10,
    mobileResults: false,
    languageCode: 'zh-TW',
    includeUnfilteredResults: false,
    savePeopleAlsoAsk: true
  };

  const response = await fetch(apifyUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(requestBody),
  });

  if (!response.ok) {
    throw new Error(`Apify API error: ${response.statusText}`);
  }

  const data = await response.json();
  const paaQuestions: string[] = [];
  
  if (data && data.length > 0 && data[0].peopleAlsoAsk) {
    data[0].peopleAlsoAsk.forEach((paa: any) => {
      if (paa.question) {
        paaQuestions.push(paa.question);
      }
    });
  }

  console.log(`✅ Apify found ${paaQuestions.length} questions`);
  return paaQuestions;
}

// Fallback mock data - Chinese patterns
async function scrapePAAQuestions(keyword: string): Promise<string[]> {
  const paaPatterns = [
    `${keyword}有什麼好處？`,
    `如何選擇${keyword}？`,
    `${keyword}和一般雞湯有什麼不同？`,
    `什麼時候喝${keyword}最好？`,
    `${keyword}有副作用嗎？`,
    `${keyword}價格多少？`,
    `哪個品牌的${keyword}最好？`,
    `孕婦可以喝${keyword}嗎？`,
    `${keyword}怎麼保存？`,
    `為什麼要喝${keyword}？`
  ];

  const numQuestions = Math.floor(Math.random() * 3) + 4;
  return paaPatterns.slice(0, numQuestions);
}

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';