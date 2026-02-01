'use client';

import { useState, useEffect } from 'react';
import { Search, Download, TrendingUp, BarChart3, Loader2, Trash2, RefreshCw } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { supabase } from '@/lib/supabase';

interface Question {
  question: string;
  initialAnswer: string;
  optimizedAnswer: string;
  wordCount: number;
  charCount?: number;
  chineseCharCount?: number;
  error?: boolean;
}

interface AnalysisResult {
  id?: number;
  keyword: string;
  totalQuestions: number;
  questions: Question[];
  timestamp: string;
  method?: string;
  created_at?: string;
}

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8', '#82CA9D'];

// Helper function to detect question type
function detectQuestionType(question: string): string {
  const q = question.toLowerCase();
  
  // Check Chinese patterns first (more specific)
  if (q.includes('什麼') || q.includes('甚麼')) return '什麼';
  if (q.includes('如何') || q.includes('怎麼') || q.includes('怎樣') || q.includes('怎么')) return '如何';
  if (q.includes('何時') || q.includes('什麼時候') || q.includes('何时') || q.includes('什么时候')) return '何時';
  if (q.includes('為什麼') || q.includes('為何') || q.includes('为什么') || q.includes('为何')) return '為什麼';
  if (q.includes('哪裡') || q.includes('哪兒') || q.includes('哪個') || q.includes('哪里') || q.includes('哪儿') || q.includes('哪个')) return '哪裡/哪個';
  if (q.includes('是否') || q.includes('可以') || q.includes('能否') || q.includes('會不會') || q.includes('会不会') || q.includes('可不可以')) return '是否/可以';
  if (q.includes('多少') || q.includes('几')) return '多少';
  
  // English fallbacks
  if (q.startsWith('what') || q.includes(' what ')) return 'What (什麼)';
  if (q.startsWith('how') || q.includes(' how ')) return 'How (如何)';
  if (q.startsWith('when') || q.includes(' when ')) return 'When (何時)';
  if (q.startsWith('why') || q.includes(' why ')) return 'Why (為什麼)';
  if (q.startsWith('where') || q.includes(' where ') || q.startsWith('which') || q.includes(' which ')) return 'Where/Which (哪裡)';
  if (q.startsWith('can') || q.startsWith('is') || q.startsWith('are') || q.startsWith('does')) return 'Can/Is (是否)';
  
  return '其他';
}

export default function Home() {
  const [keyword, setKeyword] = useState('');
  const [loading, setLoading] = useState(false);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [results, setResults] = useState<AnalysisResult | null>(null);
  const [history, setHistory] = useState<AnalysisResult[]>([]);
  const [supabaseConfigured, setSupabaseConfigured] = useState(false);

  // Check if Supabase is configured
  useEffect(() => {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    setSupabaseConfigured(!!(supabaseUrl && supabaseKey));
  }, []);

  // Load history from Supabase on mount
  useEffect(() => {
    loadHistory();
  }, []);

  const loadHistory = async () => {
    if (!supabaseConfigured) {
      console.log('⚠️ Supabase not configured - history disabled');
      setLoadingHistory(false);
      return;
    }

    setLoadingHistory(true);
    try {
      const { data, error } = await supabase
        .from('paa_analyses')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(20);

      if (error) {
        console.error('Error loading history from Supabase:', error);
        return;
      }

      if (data) {
        // Transform Supabase data to match our interface
        const transformedHistory = data.map(item => ({
          id: item.id,
          keyword: item.keyword,
          totalQuestions: item.total_questions,
          questions: item.questions,
          timestamp: item.created_at,
          created_at: item.created_at,
          method: 'supabase'
        }));
        
        setHistory(transformedHistory);
        console.log(`✅ Loaded ${transformedHistory.length} items from Supabase`);
      }
    } catch (error) {
      console.error('Error loading history:', error);
    } finally {
      setLoadingHistory(false);
    }
  };

  const handleAnalyze = async () => {
    if (!keyword.trim()) return;

    setLoading(true);
    try {
      const response = await fetch('/api/scrape-paa', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ keyword }),
      });

      const data = await response.json();
      
      if (data.error) {
        alert(`錯誤: ${data.error}\n${data.details || ''}`);
        return;
      }
      
      setResults(data);
      
      // Save to Supabase
      if (supabaseConfigured) {
        await saveToSupabase(data);
      } else {
        console.log('⚠️ Supabase not configured - results not saved');
      }
      
    } catch (error) {
      console.error('Error analyzing keyword:', error);
      alert('分析關鍵字失敗。請檢查您的API密鑰後重試。');
    } finally {
      setLoading(false);
    }
  };

  const saveToSupabase = async (analysisData: AnalysisResult) => {
    try {
      const { data, error } = await supabase
        .from('paa_analyses')
        .insert([{
          keyword: analysisData.keyword,
          total_questions: analysisData.totalQuestions,
          questions: analysisData.questions
        }])
        .select();

      if (error) {
        console.error('Error saving to Supabase:', error);
        return;
      }

      if (data && data.length > 0) {
        console.log('💾 Saved to Supabase:', data[0]);
        // Reload history to include the new item
        await loadHistory();
      }
    } catch (error) {
      console.error('Error saving to Supabase:', error);
    }
  };

  const exportResults = () => {
    if (!results) return;
    
    const dataStr = JSON.stringify(results, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `paa-analysis-${results.keyword}-${Date.now()}.json`;
    link.click();
  };

  const clearHistory = async () => {
    if (!confirm('確定要清除所有歷史記錄嗎？此操作無法復原。')) return;

    if (!supabaseConfigured) {
      alert('Supabase 未配置');
      return;
    }

    try {
      const { error } = await supabase
        .from('paa_analyses')
        .delete()
        .neq('id', 0); // Delete all rows

      if (error) {
        console.error('Error clearing history:', error);
        alert('清除歷史記錄失敗');
        return;
      }

      setHistory([]);
      console.log('🗑️ All history cleared from Supabase');
    } catch (error) {
      console.error('Error clearing history:', error);
      alert('清除歷史記錄失敗');
    }
  };

  const deleteHistoryItem = async (id: number) => {
    if (!supabaseConfigured) return;

    try {
      const { error } = await supabase
        .from('paa_analyses')
        .delete()
        .eq('id', id);

      if (error) {
        console.error('Error deleting item:', error);
        return;
      }

      // Remove from local state
      setHistory(prev => prev.filter(item => item.id !== id));
      console.log(`🗑️ Deleted item ${id} from Supabase`);
    } catch (error) {
      console.error('Error deleting item:', error);
    }
  };

  // Prepare chart data - using total character count
  const wordCountData = results?.questions.map((q, idx) => ({
    name: `Q${idx + 1}`,
    chars: q.charCount || q.wordCount || 0,
  })) || [];

  // Calculate question type distribution using the helper function
  const questionTypeData = results?.questions.reduce((acc, q) => {
    const type = detectQuestionType(q.question);
    acc[type] = (acc[type] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const pieData = questionTypeData ? Object.entries(questionTypeData).map(([name, value]) => ({
    name,
    value,
  })) : [];

  return (
    <main className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="bg-white rounded-2xl shadow-xl p-6 mb-8">
          <h1 className="text-4xl font-bold text-gray-800 mb-2 flex items-center gap-3">
            <TrendingUp className="text-blue-600" size={40} />
            SEO PAA 分析儀表板
          </h1>
          <p className="text-gray-600">使用AI分析Google「其他人也問了以下問題」</p>
          <div className="flex gap-4 mt-2 text-sm">
            {results?.method && (
              <p className="text-blue-600">
                數據來源: {results.method === 'apify' ? '🔍 Apify真實爬蟲' : '📝 模擬數據'}
              </p>
            )}
            {supabaseConfigured ? (
              <p className="text-green-600">✅ Supabase 已連接</p>
            ) : (
              <p className="text-orange-600">⚠️ Supabase 未配置 (歷史記錄功能已停用)</p>
            )}
          </div>
        </div>

        {/* Search Section */}
        <div className="bg-white rounded-2xl shadow-xl p-6 mb-8">
          <div className="flex gap-4">
            <div className="flex-1">
              <input
                type="text"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleAnalyze()}
                placeholder="輸入關鍵字 (例如: 滴雞精推薦, 滴雞精品牌)"
                className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg focus:border-blue-500 focus:outline-none text-lg"
                disabled={loading}
              />
            </div>
            <button
              onClick={handleAnalyze}
              disabled={loading || !keyword.trim()}
              className="px-8 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed flex items-center gap-2 font-semibold"
            >
              {loading ? (
                <>
                  <Loader2 className="animate-spin" size={20} />
                  分析中...
                </>
              ) : (
                <>
                  <Search size={20} />
                  分析
                </>
              )}
            </button>
          </div>
        </div>

        {/* Results Section */}
        {results && (
          <>
            {/* Summary Stats */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
              <div className="bg-white rounded-xl shadow-lg p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-600 text-sm">問題總數</p>
                    <p className="text-3xl font-bold text-blue-600">{results.totalQuestions}</p>
                  </div>
                  <Search className="text-blue-600" size={40} />
                </div>
              </div>
              
              <div className="bg-white rounded-xl shadow-lg p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-600 text-sm">平均字元數</p>
                    <p className="text-3xl font-bold text-green-600">
                      {Math.round(results.questions.reduce((sum, q) => sum + (q.charCount || q.wordCount || 0), 0) / results.questions.length)}
                    </p>
                  </div>
                  <BarChart3 className="text-green-600" size={40} />
                </div>
              </div>
              
              <div className="bg-white rounded-xl shadow-lg p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-600 text-sm">關鍵字</p>
                    <p className="text-2xl font-bold text-purple-600 break-words">{results.keyword}</p>
                  </div>
                  <Download className="text-purple-600 cursor-pointer hover:scale-110 transition" size={40} onClick={exportResults} />
                </div>
              </div>
            </div>

            {/* Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
              {/* Character Count Bar Chart */}
              <div className="bg-white rounded-xl shadow-lg p-6">
                <h3 className="text-xl font-bold mb-4 text-gray-800">答案長度分佈</h3>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={wordCountData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis />
                    <Tooltip 
                      formatter={(value) => [`${value} 字元`, '字元數']}
                    />
                    <Legend />
                    <Bar dataKey="chars" fill="#3B82F6" name="字元數" />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              {/* Question Type Pie Chart */}
              <div className="bg-white rounded-xl shadow-lg p-6">
                <h3 className="text-xl font-bold mb-4 text-gray-800">問題類型分佈</h3>
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={pieData}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={(entry) => `${entry.name}: ${entry.value}`}
                      outerRadius={100}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      {pieData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Questions and Answers */}
            <div className="bg-white rounded-xl shadow-lg p-6">
              <h3 className="text-2xl font-bold mb-6 text-gray-800">問題與AI優化答案</h3>
              <div className="space-y-6">
                {results.questions.map((q, idx) => (
                  <div key={idx} className="border-l-4 border-blue-500 pl-4 py-2">
                    <h4 className="text-lg font-semibold text-gray-800 mb-3 flex items-start gap-2">
                      <span className="bg-blue-500 text-white rounded-full w-8 h-8 flex items-center justify-center flex-shrink-0 text-sm">
                        {idx + 1}
                      </span>
                      <span className="flex-1">{q.question}</span>
                      <span className="text-xs bg-gray-100 px-2 py-1 rounded">
                        {detectQuestionType(q.question)}
                      </span>
                    </h4>
                    
                    <div className="ml-10 space-y-3">
                      {q.error ? (
                        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                          <p className="text-sm font-semibold text-red-600 mb-2">⚠️ 錯誤：</p>
                          <p className="text-gray-700">{q.optimizedAnswer}</p>
                          <p className="text-xs text-red-500 mt-2">
                            提示：請稍後幾分鐘再試，或檢查您的Gemini API配額
                          </p>
                        </div>
                      ) : (
                        <div className="bg-gray-50 rounded-lg p-4">
                          <p className="text-sm font-semibold text-gray-600 mb-2">
                            ✨ 優化答案 ({q.charCount || q.wordCount || 0} 字元
                            {q.chineseCharCount ? ` / ${q.chineseCharCount} 中文字` : ''})：
                          </p>
                          <div className="text-gray-700 whitespace-pre-wrap leading-relaxed">
                            {q.optimizedAnswer}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}

        {/* History Section */}
        {supabaseConfigured && (
          <div className="mt-8 bg-white rounded-xl shadow-lg p-6">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-2xl font-bold text-gray-800">
                歷史記錄 {loadingHistory ? '...' : `(${history.length})`}
              </h3>
              <div className="flex gap-2">
                <button
                  onClick={loadHistory}
                  disabled={loadingHistory}
                  className="flex items-center gap-2 px-4 py-2 text-sm text-blue-600 hover:bg-blue-50 rounded-lg transition disabled:opacity-50"
                >
                  <RefreshCw size={16} className={loadingHistory ? 'animate-spin' : ''} />
                  重新整理
                </button>
                {history.length > 0 && (
                  <button
                    onClick={clearHistory}
                    className="flex items-center gap-2 px-4 py-2 text-sm text-red-600 hover:bg-red-50 rounded-lg transition"
                  >
                    <Trash2 size={16} />
                    清除全部
                  </button>
                )}
              </div>
            </div>

            {loadingHistory ? (
              <div className="text-center py-8 text-gray-500">
                <Loader2 className="animate-spin mx-auto mb-2" size={32} />
                <p>載入歷史記錄中...</p>
              </div>
            ) : history.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                <p>尚無歷史記錄</p>
                <p className="text-sm mt-2">開始分析關鍵字以建立歷史記錄</p>
              </div>
            ) : (
              <div className="space-y-2">
                {history.map((item, idx) => (
                  <div
                    key={item.id || idx}
                    className="p-4 border rounded-lg hover:bg-gray-50 transition flex justify-between items-center group"
                  >
                    <div 
                      className="flex-1 cursor-pointer"
                      onClick={() => setResults(item)}
                    >
                      <p className="font-semibold text-gray-800">{item.keyword}</p>
                      <p className="text-sm text-gray-600">
                        {item.totalQuestions} 個問題 • {new Date(item.created_at || item.timestamp).toLocaleString('zh-TW')}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button 
                        onClick={() => setResults(item)}
                        className="text-blue-600 hover:text-blue-800 px-3 py-1"
                      >
                        查看
                      </button>
                      {item.id && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            deleteHistoryItem(item.id!);
                          }}
                          className="text-red-400 hover:text-red-600 opacity-0 group-hover:opacity-100 transition p-1"
                        >
                          <Trash2 size={16} />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Supabase Not Configured Warning */}
        {!supabaseConfigured && (
          <div className="mt-8 bg-orange-50 border border-orange-200 rounded-xl p-6">
            <h3 className="text-lg font-bold text-orange-800 mb-2">⚠️ Supabase 未配置</h3>
            <p className="text-orange-700 mb-2">
              歷史記錄功能需要 Supabase 設定才能使用。
            </p>
            <p className="text-sm text-orange-600">
              請在 .env.local 中設定 NEXT_PUBLIC_SUPABASE_URL 和 NEXT_PUBLIC_SUPABASE_ANON_KEY
            </p>
          </div>
        )}
      </div>
    </main>
  );
}