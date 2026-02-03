'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Search, Download, TrendingUp, BarChart3, Loader2, Trash2, RefreshCw, LogOut, Coins } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { supabase, getCurrentUser, getUserProfile, signOut, getPAAAnalyses, deletePAAAnalysis, deleteAllPAAAnalyses } from '@/lib/supabase';

interface Question {
  question: string;
  initialAnswer: string;
  optimizedAnswer: string;
  initialCharCount?: number;
  optimizedCharCount?: number;
  wordCount: number;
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
  remainingCredits?: number;
}

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8', '#82CA9D'];

function detectQuestionType(question: string): string {
  const q = question.toLowerCase();
  if (q.includes('什麼') || q.includes('甚麼')) return '什麼';
  if (q.includes('如何') || q.includes('怎麼') || q.includes('怎樣')) return '如何';
  if (q.includes('何時') || q.includes('什麼時候')) return '何時';
  if (q.includes('為什麼') || q.includes('為何')) return '為什麼';
  if (q.includes('哪裡') || q.includes('哪個')) return '哪裡/哪個';
  if (q.includes('是否') || q.includes('可以') || q.includes('能否')) return '是否/可以';
  if (q.includes('多少')) return '多少';
  if (q.startsWith('what')) return 'What (什麼)';
  if (q.startsWith('how')) return 'How (如何)';
  if (q.startsWith('when')) return 'When (何時)';
  return '其他';
}

export default function DashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [userProfile, setUserProfile] = useState<any>(null);
  const [keyword, setKeyword] = useState('');
  const [loading, setLoading] = useState(false);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [results, setResults] = useState<AnalysisResult | null>(null);
  const [history, setHistory] = useState<AnalysisResult[]>([]);

  useEffect(() => {
    checkUser();
  }, []);

  const checkUser = async () => {
    const currentUser = await getCurrentUser();
    
    if (!currentUser) {
      router.push('/login');
      return;
    }

    setUser(currentUser);
    
    // Get user profile with credits
    const profile = await getUserProfile(currentUser.id);
    setUserProfile(profile);
    
    // Load history
    loadHistory(currentUser.id);
  };

  const loadHistory = async (userId: string) => {
    setLoadingHistory(true);
    try {
      const data = await getPAAAnalyses(userId, 20);
      
      if (data) {
        const transformedHistory = data.map(item => ({
          id: item.id,
          keyword: item.keyword,
          totalQuestions: item.total_questions,
          questions: item.questions,
          timestamp: item.created_at,
          created_at: item.created_at,
        }));
        
        setHistory(transformedHistory);
        console.log(`✅ Loaded ${transformedHistory.length} items from history`);
      }
    } catch (error) {
      console.error('Error loading history:', error);
    } finally {
      setLoadingHistory(false);
    }
  };

  const handleAnalyze = async () => {
    if (!keyword.trim() || !user) return;

    // Check if user has credits
    if (userProfile && userProfile.credits <= 0) {
      alert('額度不足！您已用完所有分析額度。');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch('/api/scrape-paa', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ keyword, userId: user.id }),
      });

      const data = await response.json();
      
      if (data.error) {
        alert(`錯誤: ${data.error}\n${data.details || ''}`);
        return;
      }
      
      setResults(data);
      
      // Update user profile credits
      if (data.remainingCredits !== undefined) {
        setUserProfile((prev: any) => ({
          ...prev,
          credits: data.remainingCredits,
          total_analyses: (prev?.total_analyses || 0) + 1
        }));
      }
      
      // Reload history
      await loadHistory(user.id);
      
    } catch (error) {
      console.error('Error analyzing keyword:', error);
      alert('分析關鍵字失敗。請檢查您的API密鑰後重試。');
    } finally {
      setLoading(false);
    }
  };

  const handleSignOut = async () => {
    await signOut();
    router.push('/login');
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
    if (!confirm('確定要清除所有歷史記錄嗎？此操作無法復原。') || !user) return;

    try {
      await deleteAllPAAAnalyses(user.id);
      setHistory([]);
      console.log('🗑️ All history cleared');
    } catch (error) {
      console.error('Error clearing history:', error);
      alert('清除歷史記錄失敗');
    }
  };

  const deleteHistoryItem = async (id: number) => {
    if (!user) return;

    try {
      await deletePAAAnalysis(id, user.id);
      setHistory(prev => prev.filter(item => item.id !== id));
      console.log(`🗑️ Deleted item ${id}`);
    } catch (error) {
      console.error('Error deleting item:', error);
    }
  };

  // Prepare chart data
  const wordCountData = results?.questions.map((q, idx) => ({
    name: `Q${idx + 1}`,
    initial: q.initialCharCount || 0,
    optimized: q.optimizedCharCount || q.wordCount || 0,
  })) || [];

  const questionTypeData = results?.questions.reduce((acc, q) => {
    const type = detectQuestionType(q.question);
    acc[type] = (acc[type] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const pieData = questionTypeData ? Object.entries(questionTypeData).map(([name, value]) => ({
    name,
    value,
  })) : [];

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="animate-spin" size={48} />
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header with User Info */}
        <div className="bg-white rounded-2xl shadow-xl p-6 mb-8">
          <div className="flex justify-between items-start mb-4">
            <div>
              <h1 className="text-4xl font-bold text-gray-800 mb-2 flex items-center gap-3">
                <TrendingUp className="text-blue-600" size={40} />
                SEO PAA 分析儀表板
              </h1>
              <p className="text-gray-600">使用AI分析Google「其他人也問了以下問題」</p>
            </div>
            <button
              onClick={handleSignOut}
              className="flex items-center gap-2 px-4 py-2 text-red-600 hover:bg-red-50 rounded-lg transition"
            >
              <LogOut size={20} />
              登出
            </button>
          </div>

          {/* User Stats */}
          <div className="flex gap-4 flex-wrap">
            <div className="flex items-center gap-2 px-4 py-2 bg-blue-50 rounded-lg">
              <span className="text-sm text-gray-600">用戶：</span>
              <span className="font-semibold text-gray-800">{user.email}</span>
            </div>
            <div className="flex items-center gap-2 px-4 py-2 bg-green-50 rounded-lg">
              <Coins className="text-green-600" size={20} />
              <span className="text-sm text-gray-600">剩餘額度：</span>
              <span className="font-bold text-green-600 text-lg">{userProfile?.credits || 0}</span>
            </div>
            <div className="flex items-center gap-2 px-4 py-2 bg-purple-50 rounded-lg">
              <BarChart3 className="text-purple-600" size={20} />
              <span className="text-sm text-gray-600">總分析次數：</span>
              <span className="font-semibold text-purple-600">{userProfile?.total_analyses || 0}</span>
            </div>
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
                disabled={loading || (userProfile?.credits || 0) <= 0}
              />
            </div>
            <button
              onClick={handleAnalyze}
              disabled={loading || !keyword.trim() || (userProfile?.credits || 0) <= 0}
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
                  分析 ({userProfile?.credits || 0} 額度)
                </>
              )}
            </button>
          </div>
          {(userProfile?.credits || 0) <= 0 && (
            <p className="mt-2 text-red-600 text-sm">⚠️ 額度已用完。請聯繫管理員以獲取更多額度。</p>
          )}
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
                      {Math.round(results.questions.reduce((sum, q) => sum + (q.optimizedCharCount || q.wordCount || 0), 0) / results.questions.length)}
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
              <div className="bg-white rounded-xl shadow-lg p-6">
                <h3 className="text-xl font-bold mb-4 text-gray-800">答案長度比較</h3>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={wordCountData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="initial" fill="#94A3B8" name="AI生成" />
                    <Bar dataKey="optimized" fill="#3B82F6" name="人性化優化" />
                  </BarChart>
                </ResponsiveContainer>
              </div>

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

            {/* Questions and Dual Answers */}
            <div className="bg-white rounded-xl shadow-lg p-6">
              <h3 className="text-2xl font-bold mb-6 text-gray-800">問題與AI答案對比</h3>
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
                    
                    <div className="ml-10 space-y-4">
                      {q.error ? (
                        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                          <p className="text-sm font-semibold text-red-600 mb-2">⚠️ 錯誤：</p>
                          <p className="text-gray-700">{q.optimizedAnswer}</p>
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                          {/* AI Generated Answer */}
                          <div className="bg-slate-50 border-2 border-slate-200 rounded-lg p-4">
                            <p className="text-sm font-semibold text-slate-600 mb-2 flex items-center gap-2">
                              🤖 AI生成答案 ({q.initialCharCount || 0} 字元)
                            </p>
                            <div className="text-gray-700 whitespace-pre-wrap leading-relaxed text-sm">
                              {q.initialAnswer}
                            </div>
                          </div>

                          {/* Human-like Optimized Answer */}
                          <div className="bg-blue-50 border-2 border-blue-200 rounded-lg p-4">
                            <p className="text-sm font-semibold text-blue-600 mb-2 flex items-center gap-2">
                              ✨ 人性化優化答案 ({q.optimizedCharCount || q.wordCount || 0} 字元)
                            </p>
                            <div className="text-gray-700 whitespace-pre-wrap leading-relaxed text-sm">
                              {q.optimizedAnswer}
                            </div>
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
        <div className="mt-8 bg-white rounded-xl shadow-lg p-6">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-2xl font-bold text-gray-800">
              歷史記錄 {loadingHistory ? '...' : `(${history.length})`}
            </h3>
            <div className="flex gap-2">
              <button
                onClick={() => user && loadHistory(user.id)}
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
      </div>
    </main>
  );
}
