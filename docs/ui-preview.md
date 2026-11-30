# FlowCharge 獨立預覽操作與驗證

更新：2026-11-30。開發分支為 `codex/mobile-ui-preview`，原正式 main 保持 `cc9241a`。

## 入口與資料模式

| 入口 | 網址／行為 |
| --- | --- |
| 首頁 | https://kj040921.github.io/smart-carrier-web-preview/ |
| 體驗服務 | https://kj040921.github.io/smart-carrier-web-preview/#/call?location=E1&demo=false |
| 操作體驗 | https://kj040921.github.io/smart-carrier-web-preview/#/call?location=E1&demo=true |
| 體驗後台 | https://kj040921.github.io/smart-carrier-web-preview/#/admin?demo=true |
| 正式管理後台 | https://alanlu01.github.io/smart-carrier-web/#/admin |

正式與 Demo 共用 CustomerPage、相同背景、頁首、六項服務、借還流程、TaskPanel 及場域故事。Demo 額外顯示可收合情境控制；舊 `/preview?scenario=...` 連結轉向完整 Demo 客戶端，不再使用獨立展示畫面。首頁「體驗服務」明確帶 `demo=false`，操作體驗使用 `demo=true`。

`VITE_PREVIEW_ONLY=true` 現在代表獨立預覽站的隔離設定：未指定模式時預設 Demo，儲存仍使用 `flowcharge-ui-preview:` 前綴。只有明確 `/call?demo=false` 路徑允許 API／訂單 SSE；Demo、首頁、預覽站後台均由 guard 阻擋正式 API。切換資料模式時重新掛載客戶端，正式工單使用獨立 sessionStorage，Demo 不接管正式工單。

## 雲端正式資料連線

使用者已授權將 `https://kj040921.github.io` 加入正式 API CORS。已備份雲端 `/home/ubuntu/smart-carrier-api/.env`，保留原有 `http://127.0.0.1:5173`、`https://alanlu01.github.io` 並加入預覽來源；沿用同一映像重建 API 容器，核對前後所有環境鍵，只有 `CORS_ORIGINS` 改變。未改 API 原始碼、管理員認證值、資料庫或機器人程式。

雲端來源版本為 `45d40dfdc81c094a28ef8201aba56043d547f111`。私密 env 備份位於 `/home/ubuntu/smart-carrier-deploy-backups/cors-preview-20261130T153012Z.env`，檔案權限 0600，未下載或提交。SSH 原始金鑰未改權限，作業暫存副本在每次連線後移除。

已驗證 `/ready` HTTP 200、新舊來源 GET `/api/v1/locations` 都回正確 Access-Control-Allow-Origin、預覽來源的 POST `/api/v1/orders` OPTIONS 預檢通過；未允許來源仍不回該標頭。這些檢查沒有提交訂單。更新前車輛為離線待命、沒有目前或已領取任務。

前端使用既有正式 API 與同一工單契約；若讀取失敗，顯示連線狀態及原站正式服務入口，保持正式模式，不以 Demo 車況／槽位補值。正式管理員密碼驗證仍由既有原站負責，本次不提交密碼或真實工單。

## 本機 Demo 與後台

沿用既有 Demo 後台及資料模組，放回預覽站同一來源。Demo 後台直接進入本機控制台，不要求正式管理員密碼，亦不送正式登入請求；正式管理入口仍連回原站並維持原認證。

客戶端與 Demo 後台可在同一瀏覽器不同分頁同步。可設定三個槽位狀態、調整機器人模式、派發／完成任務、推進模擬節點與重設任務庫存。沒有跨裝置同步。

情境控制可選租借／歸還及前往、準備、取放、錯槽、供電待確認、驗證、同步、完成、斷線、失敗、取消；情境任務寫入同一份 Demo 資料，後台可看到及重設。手選情境保持目前階段，重設倒數更新模擬期限；後台推進節點可回到原有自動流程。指定槽位優先使用設定中的可借／空槽。控制台重設會清除另一分頁的目前 Demo 追蹤。

正式 `action_ready`、目標槽健康、進度同步、錯槽復原、斷線及期限判斷保留。零秒等待回報，雲端終態仍是正式任務完成依據。場域知識庫入口維持服務首頁限定，操作及同步時仍遵守原輪播暫停規則。

## 視覺與互動

左側門面採固定玻璃材質：半透明底、模糊、高光邊緣及柔和陰影，沒有閒置漂浮位移。門面文字與車體在正常捲動時分別進退場，手機車體不會因左側已捲走而提前退場。保留正常滾輪與上下滑動。

桌面車體互動約 18／14px 位移及 5／7 度微幅傾斜。手機可左右拖曳並放開回正，保留上下捲動與雙指縮放；點選功能標籤及鍵盤聚焦仍可切換介紹。減少動態效果偏好停用相關動畫。

主視覺使用使用者提供的透明實機無損 WebP，原 PNG 保留；影片點擊才建立 YouTube 播放器。客戶端使用中性玻璃狀態區，數字租借綠、歸還藍、零值橘；租借主卡藍紫漸層。借還卡片採共同最低高度，長警告、展開歷程及放大文字仍可延伸，不裁切操作提示。

## 驗證與執行

- TypeScript、預覽子路徑建置、35 項既有單元測試通過。
- 31 項本機介面測試通過，含五種手機尺寸、中英文、相同正式／Demo 版面、跨分頁後台重設／槽位設定、完整 Demo 租借、觸控拖曳、玻璃進退場與連線失敗保持正式模式。
- 1 項本機 mock 串流回歸通過：就緒、錯槽、驗證、同步、重整、雲端完成與卡片高度／故事間距。
- 瀏覽器套件攔截全部 `/api/v1/` 為測試資料；未發送正式工單、密碼或硬體操作。
- 目視檢查桌面／手機玻璃門面與共用 Demo 客戶端。這是桌面 Chromium 手機模擬，未宣稱 iPhone 實機驗收。

```powershell
$env:VITE_PREVIEW_ONLY='true'
$env:VITE_BASE_PATH='/'
npm run dev -- --host 127.0.0.1 --port 5176 --strictPort
# 另開終端
npm run typecheck
npm test
npm run test:preview:ui
npm run test:preview:live
```

線上測試可設定 `QA_BASE_URL=https://kj040921.github.io/smart-carrier-web-preview/`。mock 串流使用 Vite 5177 與本機 API 8766，可用 `MOCK_PYTHON` 指定 Python。

## 發布方式

獨立儲存庫 `KJ040921/smart-carrier-web-preview` 的 main 發布預覽站；原專案保存 `codex/mobile-ui-preview` 分支供版本控制。未合併原正式 main。`pages.yml` 的 repository/ref 條件與 `preview-pages.yml` 的獨立儲存庫條件維持，不替換原正式站。
