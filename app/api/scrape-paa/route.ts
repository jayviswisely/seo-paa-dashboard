import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { createClient } from '@supabase/supabase-js';

const genAI = new GoogleGenerativeAI(process.env.NEXT_PUBLIC_GEMINI_API_KEY || '');
const APIFY_API_KEY = process.env.APIFY_API_KEY || '';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL || '',
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ''
);

export async function POST(request: NextRequest) {
  try {
    const { keyword, userId } = await request.json();

    if (!keyword) {
      return NextResponse.json({ error: 'Keyword is required' }, { status: 400 });
    }

    if (!userId) {
      return NextResponse.json({ error: 'User ID is required. Please log in.' }, { status: 401 });
    }

    // Check and use credit
    const { data: creditData, error: creditError } = await supabase.rpc('use_credit', {
      user_id_param: userId
    });

    if (creditError || !creditData || creditData.length === 0) {
      return NextResponse.json({ 
        error: '無法使用額度',
        details: 'Database error'
      }, { status: 500 });
    }

    const { success, remaining_credits } = creditData[0];

    if (!success) {
      return NextResponse.json({ 
        error: '額度不足',
        details: '您已用完所有分析額度。請聯繫管理員以獲取更多額度。',
        remainingCredits: 0
      }, { status: 403 });
    }

    console.log(`✅ Credit used. Remaining: ${remaining_credits}`);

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
        message: 'No PAA questions found for this keyword',
        remainingCredits: remaining_credits
      });
    }

    // Step 2: Generate DUAL AI answers for each question
    const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash-lite' });
    
    const answeredQuestions = await Promise.all(
      paaQuestions.map(async (question) => {
        try {
          // FIRST ANSWER: Standard AI-generated answer
          const initialPrompt = `作為SEO專家，請針對以下問題提供完整的答案："${question}"

要求：
1. 提供準確、有用的資訊
2. 使用清晰、簡潔的語言
3. 包含相關細節和例子
4. 結構合理
5. 字數控制在150-250字

請用繁體中文提供答案：`;

          const initialResult = await model.generateContent(initialPrompt);
          const initialAnswer = initialResult.response.text();

          // Small delay to avoid rate limiting
          await new Promise(resolve => setTimeout(resolve, 500));

          // SECOND ANSWER: Human-like optimized answer
          const optimizedPrompt = `請將以下AI生成的答案優化成更自然、更像人類寫作的風格：

原始問題：「${question}」
AI答案：
${initialAnswer}

優化要求：
1. 使用更口語化、對話式的語氣（像是在和朋友聊天）
2. 加入個人語氣詞如「其實」、「不過」、「基本上」等
3. 使用更生活化的例子和比喻
4. 保持資訊準確性，但讓文字更有溫度
5. 適度使用表情符號或語氣詞（但不要過度）
6. 段落之間要有自然的過渡
7. 結尾可以加上個人建議或小提醒
8. 字數控制在150-250字

請用繁體中文提供優化後的答案：`;

          const optimizedResult = await model.generateContent(optimizedPrompt);
          const optimizedAnswer = optimizedResult.response.text();

          // Count characters
          const initialCharCount = initialAnswer.length;
          const optimizedCharCount = optimizedAnswer.length;
          
          console.log(`Question: ${question.substring(0, 30)}... | Initial: ${initialCharCount} chars | Optimized: ${optimizedCharCount} chars`);
          
          return {
            question,
            initialAnswer,
            optimizedAnswer,
            initialCharCount,
            optimizedCharCount,
            wordCount: optimizedCharCount // For backward compatibility
          };
        } catch (error) {
          console.error(`Error processing question: ${question}`, error);
          return {
            question,
            initialAnswer: '生成答案時發生錯誤 - API配額可能已超過限制',
            optimizedAnswer: '生成答案時發生錯誤 - API配額可能已超過限制',
            error: true,
            initialCharCount: 0,
            optimizedCharCount: 0,
            wordCount: 0
          };
        }
      })
    );

    const response = {
      keyword,
      totalQuestions: paaQuestions.length,
      questions: answeredQuestions,
      method: APIFY_API_KEY ? 'apify' : 'mock',
      timestamp: new Date().toISOString(),
      remainingCredits: remaining_credits
    };

    // Save to database
    try {
      await supabase
        .from('paa_analyses')
        .insert([{
          user_id: userId,
          keyword: keyword,
          total_questions: paaQuestions.length,
          questions: answeredQuestions
        }]);
      console.log('💾 Saved analysis to database');
    } catch (dbError) {
      console.error('Error saving to database:', dbError);
      // Continue even if save fails
    }

    return NextResponse.json(response);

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
