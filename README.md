# AI Prompt Pocket

> Your Creative Ideas, One Prompt Away.

**🔗 網站：<https://xym0116.github.io/ai-prompt-pocket/>**

填空就能產生給 AI 的完整 prompt：簡報、口頭報告講稿、專題海報、書面報告、網站，以及來回修改用的 prompts。適用於課堂與職場。

## 功能

- **產生器**：選情境 → 選視覺風格或文體 → 填空（每個欄位附寫法提示）→ 即時預覽 → 一鍵複製
- **範例**：每種情境都有「學生版」與「職場版」範例，一鍵載入
- **修改用 prompts**：批評、濃縮、換對象、只改指定部分等，所有情境通用
- **原則**：寫好 prompt 的五個原則（背景、對象、格式、限制、來回修改）與使用 AI 的提醒
- 填寫內容只存在使用者自己的瀏覽器（localStorage），不會上傳

## 檔案結構

```
index.html             網頁外框（導覽列、頁尾）
assets/css/style.css   設計系統（色彩、字體、間距等 token）與所有樣式
assets/js/data.js      內容：情境、欄位、範例、風格、修改用 prompts、原則
assets/js/app.js       頁面與互動（路由、表單、預覽、複製）
assets/img/favicon.svg 網站小圖示
```

純 HTML／CSS／JavaScript，不需要安裝或建置。

## 本機預覽

直接用瀏覽器開啟 `index.html` 即可。若要模擬正式網站環境，可以在專案資料夾執行：

```
python -m http.server 8000
```

再開啟 http://localhost:8000

## 新增或修改內容

所有內容都在 `assets/js/data.js`：

- **修改文字、範例**：直接改對應的字串
- **新增情境**：在 `scenarios` 陣列中，照現有格式加一個物件（`fields` 欄位、`build` 組 prompt 的函式、`examples` 範例、`followups` 追問）。編號 `no` 決定排列順序
- **新增修改用 prompt**：在 `refine` 的某個群組 `items` 裡加一筆

## 部署到 GitHub Pages

Repo 的 **Settings → Pages → Build and deployment**：Source 選 **Deploy from a branch**，Branch 選 `main`、資料夾選 `/ (root)`，儲存後約一分鐘即可在
`https://xym0116.github.io/ai-prompt-pocket/` 看到網站。
