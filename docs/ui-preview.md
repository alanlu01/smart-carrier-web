# FlowCharge 新版介面獨立預覽

2026-11-30。原始開發分支為 `codex/mobile-ui-preview`，基於正式專案 `cc9241a`。

## 網址與部署

- 預覽首頁：https://kj040921.github.io/smart-carrier-web-preview/
- 手機服務：https://kj040921.github.io/smart-carrier-web-preview/#/call?location=E1
- 情境切換：https://kj040921.github.io/smart-carrier-web-preview/#/preview?scenario=serving
- 現有正式版：https://alanlu01.github.io/smart-carrier-web/

預覽部署在目前登入帳號 KJ040921 的獨立儲存庫，正式儲存庫 main 不合併、不替換其 Pages。原專案保存預覽開發分支以供版本比較。原始 production workflow 增加 repository/ref 條件，避免預覽儲存庫或手動執行功能分支時替換正式站；`preview-pages.yml` 僅允許獨立預覽儲存庫發布。

預覽建置設定 `VITE_PREVIEW_ONLY=true`、`VITE_BASE_PATH=/smart-carrier-web-preview/`。預覽版直接開啟 `/call` 時使用模擬資料；`/admin` 轉至既有後台（詳見文末修訂）。API request 與訂單 EventSource 另有建置旗標阻擋。Demo 資料、事件及語言偏好使用 `flowcharge-ui-preview:` 命名空間，與正式站同源時仍不共用原本鍵值。原 API、機器人程式與實體工單不修改。

## 內容與操作

- 首頁採使用者提供的第三張透明實機圖片，搭配淡入、背景柔光與三個可點選的功能標註。保留原始 PNG，網頁改採無損 WebP 編碼，沒有裁切或重繪硬體外觀。影片封面接近可視區後才載入，避免與主視覺搶占頻寬。
- 第二張圖片作為影片區設計示意封面。YouTube 影片 `io4fjYA4KwA` 長度 2:47，只有點擊封面後才建立播放器，支援頁內播放及全螢幕。
- 首頁加入能源共享、導引、場域知識三個服務故事，以及完整服務與操作情境入口；手機首屏使用六格選單。
- 任務畫面使用左右排列的服務名稱與訂單號、當前階段、六段進度標記、可展開歷程。操作槽位及倒數放大，避免重複展示全域設備資訊。
- 槽位示意依編號提示，須核對實機標籤，不宣稱示意位置等同實機左右方位。
- 保留最新 `action_ready`、目標槽狀態、進度已同步、斷線及期限判斷。抵達但未就緒時不提示取放；錯槽只提示復原已確認的誤動槽；驗證／同步不提前完成；零秒只等待回報。
- 成功／失敗／取消各自呈現；原始結果訊息放在詳情。租借完成提供租借摘要與歸還入口指示，不使用裝飾 QR 圖示充當有效憑證。
- 知識庫入口維持服務首頁限定。四種服務頁仍提供文字輪播；任務中等候時直接顯示故事，操作／同步時仍套用既有暫停判斷。
- 情境頁提供前往、準備槽位、取放、錯槽、供電待確認、驗證、同步、完成、斷線、失敗與取消；可切換租借／歸還及重設模擬倒數。情境不自動改變真實或模擬訂單狀態。

## 本機驗證

使用 Node 22 以上及現有依賴：

```powershell
$env:VITE_PREVIEW_ONLY='true'
$env:VITE_BASE_PATH='/'
node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 5176 --strictPort
```

另開終端執行 `npm run typecheck`、`npm test`、`npm run test:preview:ui`。預覽瀏覽器設定預設 Edge Chromium；正式網址檢查可設定 `QA_BASE_URL`。

`npm run test:preview:live` 使用獨立本機 mock API 8766 與一般建置旗標的 Vite 5177，驗證實際訂單串流與重新整理復原；可用 `MOCK_PYTHON` 指定 Python 路徑。這些測試不連線正式 API。

驗證涵蓋 320×640、375×667、390×844、402×746、430×932 的手機尺寸，首屏服務選單及操作提示、橫向溢出、字級、來源圖片、影片延遲載入、中英文、減少動態效果、期限歸零與 API／儲存隔離。這是桌面 Chromium 的手機尺寸測試，Safari／iPhone 實機工具列與縮放仍適合在使用者實機確認。

現有 `venue-ui.spec.ts` 包含舊版文案、直列進度、錯槽彈窗及日期快照斷言，未當作新版完整驗收；既有資料與狀態單元測試持續執行，新版另有畫面與本機串流整合測試。

## 本次驗證結果

- TypeScript、預覽子路徑正式建置通過。
- 35 項既有單元測試通過。
- 23 項新版瀏覽器測試通過，另 1 項本機 mock 訂單串流整合測試通過。
- 修改模組與新測試 ESLint 0 errors（本機以 endOfLine:auto 處理 Git Windows 換行）；i18n 保留 2 項既有 Fast Refresh warnings。
- 已目視檢查首頁桌面／手機、手機選單、320px 取放與完成畫面；截圖在本機 test-results，不納入 Git。
- 尚未把開發分支合併至正式 main；此版只發布於獨立預覽站。

## 2026-11-30 呈現與手機版修訂

依使用者回饋，宣傳文案統一為「讓服務來找您」，全站介紹採正式產品文案與客戶端藍／青漸層。操作體驗兩個入口名稱統一；影片描述改為「觀看完整功能介紹」，不另標示片長。

管理體驗直接連至原站 `https://alanlu01.github.io/smart-carrier-web/#/admin?demo=true`，管理後台連至原站 `/admin`。舊預覽站 `/admin` 書籤亦轉向原站，因此不經過會被預覽 API guard 阻擋的登入表單。現有 Demo 後台與新版顧客頁為不同網站來源，本機模擬資料不互通；後端驗證及正式後台程式保持原樣。未使用正式密碼進行測試。

客戶端移除 DEMO 標籤與車況下拉，補齊服務狀態介面翻譯。借還數量以獨立玻璃質感圓弧區塊呈現，租借為綠色、歸還為橙色。一般標題／服務名稱／說明回調為約22／14／12px；取放槽位與倒數為42／29px。首頁知識庫改成簡介及三個分類入口，使用中英文、含縮短可視高度的手機尺寸檢查完整可見。任務中場域故事改為等候時直接顯示，操作、異常與結果同步仍遵守原暫停規則。

本次修訂已通過 TypeScript、子路徑建置、35 項既有單元測試、23 項本機瀏覽器測試及 1 項 mock 訂單串流回歸。管理入口測試攔截原站頁面，只驗證連結與轉址，不提交密碼。
