# 部署指南 (Deployment Guide)

## 部署到 Vercel

### 步驟 1: 準備 GitHub Repository

```bash
# 初始化 Git 儲存庫
git init

# 添加所有文件
git add .

# 提交
git commit -m "Initial commit: SEO PAA Dashboard"

# 連接到 GitHub（請先在 GitHub 創建一個新的 repository）
git remote add origin https://github.com/your-username/seo-paa-dashboard.git

# 推送到 GitHub
git push -u origin main
```

### 步驟 2: 在 Vercel 部署

1. 前往 [vercel.com](https://vercel.com) 並登入
2. 點擊 "New Project"
3. 導入你的 GitHub repository
4. 配置環境變數:
   - `NEXT_PUBLIC_GEMINI_API_KEY`: 你的 Gemini API 密鑰
   - `NEXT_PUBLIC_SUPABASE_URL`: 你的 Supabase URL（可選）
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`: 你的 Supabase 匿名密鑰（可選）
5. 點擊 "Deploy"
6. 等待部署完成（通常需要 2-3 分鐘）

### 步驟 3: 訪問你的應用

部署完成後，Vercel 會提供一個 URL，例如：
`https://seo-paa-dashboard.vercel.app`

## 部署到 Supabase

### 步驟 1: 創建 Supabase 項目

1. 前往 [supabase.com](https://supabase.com)
2. 點擊 "New Project"
3. 填寫項目資訊:
   - Name: seo-paa-dashboard
   - Database Password: 設置一個強密碼
   - Region: 選擇最近的區域
4. 點擊 "Create new project"

### 步驟 2: 設置數據庫

1. 在 Supabase Dashboard 中，點擊左側的 "SQL Editor"
2. 點擊 "New query"
3. 複製並執行以下 SQL:

```sql
-- 創建 paa_analyses 表
CREATE TABLE paa_analyses (
  id BIGSERIAL PRIMARY KEY,
  keyword TEXT NOT NULL,
  total_questions INTEGER NOT NULL,
  questions JSONB NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW())
);

-- 創建索引以加快查詢速度
CREATE INDEX idx_paa_keyword ON paa_analyses(keyword);
CREATE INDEX idx_paa_created_at ON paa_analyses(created_at DESC);

-- 啟用行級安全性
ALTER TABLE paa_analyses ENABLE ROW LEVEL SECURITY;

-- 創建允許所有操作的政策
CREATE POLICY "Allow all operations" ON paa_analyses
  FOR ALL
  USING (true)
  WITH CHECK (true);
```

### 步驟 3: 獲取 Supabase 憑證

1. 在 Supabase Dashboard 中，點擊左側的 "Settings"
2. 點擊 "API"
3. 複製:
   - Project URL
   - anon public key

### 步驟 4: 更新 Vercel 環境變數

1. 前往你的 Vercel 項目
2. 點擊 "Settings"
3. 點擊 "Environment Variables"
4. 添加:
   - `NEXT_PUBLIC_SUPABASE_URL`: 你的 Project URL
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`: 你的 anon public key
5. 點擊 "Save"
6. 重新部署應用（Vercel → Deployments → 最新部署 → ... → Redeploy）

## 獲取 Gemini API 密鑰

### 步驟 1: 前往 Google AI Studio

1. 訪問 [Google AI Studio](https://makersuite.google.com/app/apikey)
2. 使用你的 Google 帳戶登入

### 步驟 2: 創建 API 密鑰

1. 點擊 "Create API Key"
2. 選擇一個 Google Cloud 項目（或創建新項目）
3. 點擊 "Create API Key in new project"
4. 複製生成的 API 密鑰

### 步驟 3: 設置環境變數

在本地開發中，創建 `.env.local` 文件:
```env
NEXT_PUBLIC_GEMINI_API_KEY=你的_API_密鑰
```

在 Vercel 中:
1. Project Settings → Environment Variables
2. 添加 `NEXT_PUBLIC_GEMINI_API_KEY`
3. 值設為你的 API 密鑰

## 測試部署

### 1. 本地測試

```bash
# 安裝依賴
npm install

# 運行開發服務器
npm run dev

# 訪問 http://localhost:3000
```

### 2. 生產環境測試

```bash
# 構建應用
npm run build

# 運行生產服務器
npm start
```

### 3. Vercel 測試

1. 訪問你的 Vercel URL
2. 輸入關鍵字測試（例如: "滴雞精推薦"）
3. 檢查是否正確顯示結果和圖表

## 常見問題

### Q: 部署後 API 錯誤

**A**: 檢查環境變數是否正確設置，特別是 Gemini API 密鑰

### Q: Supabase 連接失敗

**A**: 
1. 檢查 Supabase URL 和密鑰是否正確
2. 確認數據庫表已創建
3. 檢查 RLS 政策是否正確設置

### Q: 圖表不顯示

**A**: 檢查瀏覽器控制台是否有錯誤，確保 recharts 正確安裝

### Q: 構建失敗

**A**:
```bash
# 清理緩存
rm -rf .next
rm -rf node_modules
npm install
npm run build
```

## 性能優化建議

1. **啟用 Vercel Analytics**: 監控應用性能
2. **配置 Caching**: 使用 Vercel Edge Config 緩存結果
3. **優化圖片**: 使用 Next.js Image 組件
4. **實施速率限制**: 防止 API 濫用

## 安全性建議

1. **保護 API 密鑰**: 永遠不要在客戶端暴露敏感密鑰
2. **實施身份驗證**: 使用 Supabase Auth 保護資源
3. **配置 CORS**: 限制允許的來源
4. **使用環境變數**: 所有敏感資訊都應該使用環境變數

## 監控和維護

1. **Vercel Analytics**: 監控流量和性能
2. **Supabase Dashboard**: 檢查數據庫使用情況
3. **錯誤追蹤**: 考慮使用 Sentry 等工具
4. **定期更新**: 保持依賴項最新

---

需要幫助？請參考主 README.md 或提交 issue。
