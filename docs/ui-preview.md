# FlowCharge 第二正式網站：操作與驗證

更新：2026-12-01。開發分支為 `codex/mobile-ui-preview`，原正式 main 保持 `cc9241a`。

## 入口與資料模式

| 入口 | 網址／行為 |
| --- | --- |
| 第二正式站首頁 | https://kj040921.github.io/flowcharge/ |
| 體驗服務 | https://kj040921.github.io/flowcharge/#/call?location=E1 |
| 操作體驗 | https://kj040921.github.io/flowcharge/#/call?location=E1&demo=true |
| 體驗後台 | https://kj040921.github.io/flowcharge/#/admin?demo=true |
| 本站正式管理後台 | https://kj040921.github.io/flowcharge/#/admin?demo=false |
| 第一站管理後台（保留） | https://alanlu01.github.io/smart-carrier-web/#/admin |

正式與 Demo 共用 CustomerPage、相同背景、頁首、六項服務、借還流程、TaskPanel 及場域故事。Demo 額外顯示可收合情境控制；舊 `/preview?scenario=...` 連結轉向完整 Demo 客戶端，不再使用獨立展示畫面。首頁「體驗服務」明確帶 `demo=false`，操作體驗使用 `demo=true`。

第二正式站儲存庫改名為 `KJ040921/flowcharge`，網址為 `/flowcharge/`；舊名稱另設靜態轉址儲存庫，完整保留 query 與 hash（包括地點、Demo 參數）。與第一站共用正式 API、資料庫及車輛佇列，未合併或覆蓋隊友正式 main。更名不改 GitHub Pages 來源網域，因此既有 CORS、瀏覽器本機 Demo 資料與儲存前綴沿用。

部署設定 `VITE_DEFAULT_DEMO=false`，因此 `/call?location=E1` 沒有模式參數時即為正式服務，`demo=false` 仍相容；操作體驗明確使用 `demo=true`。原 `VITE_PREVIEW_ONLY=true` 只保留此站的路徑限制及 `flowcharge-ui-preview:` 儲存前綴，原有 Demo 任務／槽位與正式工單 sessionStorage 均沿用，不因正式化清空。正式客戶端可使用正式 API／訂單 SSE；本站正式後台可讀取車況與地點，管理請求須附登入權杖。Demo 只允許既有管理員登入 API，任務、槽位及地點操作仍留在本機，切換模式會重新掛載客戶端。

## 雲端正式資料連線

使用者已授權將 `https://kj040921.github.io` 加入正式 API CORS。已備份雲端 `/home/ubuntu/smart-carrier-api/.env`，保留原有 `http://127.0.0.1:5173`、`https://alanlu01.github.io` 並加入預覽來源；沿用同一映像重建 API 容器，核對前後所有環境鍵，只有 `CORS_ORIGINS` 改變。未改 API 原始碼、管理員認證值、資料庫或機器人程式。

雲端來源版本為 `45d40dfdc81c094a28ef8201aba56043d547f111`。私密 env 備份位於 `/home/ubuntu/smart-carrier-deploy-backups/cors-preview-20261130T153012Z.env`，檔案權限 0600，未下載或提交。SSH 原始金鑰未改權限，作業暫存副本在每次連線後移除。

已驗證 `/ready` HTTP 200、新舊來源 GET `/api/v1/locations` 都回正確 Access-Control-Allow-Origin、預覽來源的 POST `/api/v1/orders` OPTIONS 預檢通過；未允許來源仍不回該標頭。這些檢查沒有提交訂單。更新前車輛為離線待命、沒有目前或已領取任務。

前端使用既有正式 API 與同一工單契約；若讀取失敗，顯示連線狀態及原站正式服務入口，保持正式模式，不以 Demo 車況／槽位補值。本站正式及 Demo 後台均沿用既有 API 的管理員密碼驗證；本次測試使用攔截的登入回應，不提交正式密碼或真實工單。

## 本機 Demo 與後台

正式及 Demo 後台都留在本站，進入時需輸入現有後端管理員密碼。登入權杖只放在元件記憶體，重新載入、重開、切換正式／Demo 或到達 API 回傳的期限會鎖定；也可按「鎖定後台」。Demo 認證後仍只操作本機資料，不取得正式管理資料或送出正式控制請求。

本站正式後台的 QR Code 預設連至第二正式站，提供第一／第二站選單；Demo 後台固定產生本站 `demo=true` 網址。QR 圖與下方可見網址使用相同目的地，均明確攜帶 `demo=true/false`。第一站後台及既有實體 QR 維持原行為；如要切換新站，可由本站正式後台重新列印。

客戶端與 Demo 後台可在同一瀏覽器不同分頁同步。可設定三個槽位狀態、調整機器人模式、派發／完成任務、推進模擬節點與重設任務庫存。沒有跨裝置同步；使用者要求本次先不實作集中管理 Demo。

情境控制可選租借／歸還及前往、準備、取放、錯槽、供電待確認、驗證、同步、完成、斷線、失敗、取消；情境任務寫入同一份 Demo 資料，後台可看到及重設。手選情境保持目前階段，重設倒數更新模擬期限；後台推進節點可回到原有自動流程。指定槽位優先使用設定中的可借／空槽。控制台重設會清除另一分頁的目前 Demo 追蹤。

正式 `action_ready`、目標槽健康、進度同步、錯槽復原、斷線及期限判斷保留。零秒等待回報，雲端終態仍是正式任務完成依據。場域知識庫入口維持服務首頁限定，操作及同步時仍遵守原輪播暫停規則。

## 視覺與互動

左側門面採固定玻璃材質：半透明底、模糊、高光邊緣及柔和陰影，沒有閒置漂浮位移。門面文字與車體在正常捲動時分別進退場，手機車體不會因左側已捲走而提前退場。保留正常滾輪與上下滑動。

實車圖本身以 5.8 秒週期上下漂浮約 12px，與進場及滑鼠／感應傾斜使用不同外層，陰影同步縮放。圓環改為較明顯的高光線條，光弧每 12 秒旋轉、外圈虛線每 24 秒旋轉。

桌面車體互動約 18／14px 位移及 5／7 度微幅傾斜。手機保留左右拖曳及上下捲動，另可點「啟用手機傾斜」啟用 DeviceOrientationEvent；需要授權的瀏覽器會在該次點擊中呼叫 requestPermission。以第一筆有效讀值作為中立姿勢，旋轉螢幕後重新校準，數據只用於本頁 CSS，不儲存或上傳。可關閉，背景／離頁會停止監聽；拒絕、不支援或 5 秒未收到有效資料時保留拖曳備援。減少動態效果偏好停用漂浮與傾斜互動。API 行為參考 https://developer.mozilla.org/en-US/docs/Web/API/DeviceOrientationEvent/requestPermission_static 。

主視覺使用使用者提供的透明實機無損 WebP，原 PNG 保留；影片點擊才建立 YouTube 播放器。客戶端使用中性玻璃狀態區，數字租借綠、歸還藍、零值橘；租借主卡藍紫漸層。借還卡片採共同最低高度，長警告、展開歷程及放大文字仍可延伸，不裁切操作提示。

首頁下半部以藍紫、薄荷綠及杏色區分三種服務故事，影片區使用淺藍漸層，技術卡使用淡紫玻璃背景，最下方改為藍紫行動區。影片說明改為「服務流程一覽」，底部按鈕改為「前往體驗服務」。客戶端版面與任務判斷維持，僅將 `ready`／`full` 的顯示文字統一為「可租借」，充電中、空槽及不可用仍各自顯示，未改可借判斷。

首頁平板修正：分隔線加深，車體視覺、傾斜控制與功能說明改為上下排列。觸控橫向版依可用視窗高度調整車體區，保留底部品牌及服務文字。授權拒絕顯示「重新申請傾斜」與開啟說明，可複製目前網址到 Safari；申請中的暫存旗標在成功、拒絕及例外後都釋放。網頁不儲存拒絕狀態，也不清除或繞過瀏覽器的權限決定。Safari／內建瀏覽器可能在重新載入後仍保留拒絕，需要由使用者換到 Safari 或完全關閉 Safari 後重新開啟再允許；此處參考 WebKit 官方紀錄 https://bugs.webkit.org/show_bug.cgi?id=197750 及 W3C 規範 https://www.w3.org/TR/orientation-event/ 。

## 驗證與執行

2026-12-01 首頁擴充：門面底部以淺藍到頁面底色的漸層銜接，首頁中英文服務點文案移除「固定」。在影片前新增四步驟流程與實際客戶端中英文服務選單截圖，影片後新增故宮文物／冷知識／展演分類預覽，底部增加五題原生可收合 FAQ。各區沿用進退場動畫及減少動態效果偏好，FAQ 支援鍵盤。預覽摘要沿用現有故宮資料，不新增或宣稱即時展訊。客戶端六大圖示新增淡色底座，租借使用半透明玻璃，原有卡片與字級維持；服務選單截圖只擷取本機 Demo 的通用選單，不包含車況或正式訂單。

- TypeScript、預覽子路徑建置、35 項既有單元測試通過。
- 47 項介面測試涵蓋五種手機尺寸、中英文、相同正式／Demo 版面、跨分頁後台重設／槽位設定、完整 Demo 租借、觸控拖曳、玻璃進退場、預設正式模式、Demo 儲存保留、傾斜授權／拒絕／無資料備援與連線失敗保持正式模式；後台登入／失敗／重新上鎖／到期、QR 目的站及可租借標籤；新增流程區中英文圖片、知識分類連結、FAQ 鍵盤操作及六種圖示底座；四種平板尺寸的控制／說明分離與橫向首屏完整性、拒絕後重試、重新載入及再次允許、原生拒絕例外復原。
- 2 項正式後台模擬測試通過：登入後地點增刪改、QR 更新、重複代碼、執行中工單限制、連線失敗及認證過期。
- 1 項本機 mock 串流回歸通過：就緒、錯槽、驗證、同步、重整、雲端完成與卡片高度／故事間距。
- 瀏覽器套件攔截全部 `/api/v1/` 為測試資料；未發送正式工單、密碼或硬體操作。
- 目視檢查桌面／手機玻璃門面與共用 Demo 客戶端。這是桌面 Chromium 手機模擬，陀螺儀測試使用模擬感應事件與授權結果，未宣稱 iPhone 實際感應驗收。使用者將於明天驗收實機借還；本次不建立真實訂單。

```powershell
$env:VITE_PREVIEW_ONLY='true'
$env:VITE_DEFAULT_DEMO='false'
$env:VITE_BASE_PATH='/'
npm run dev -- --host 127.0.0.1 --port 5176 --strictPort
# 另開終端
npm run typecheck
npm test
npm run test:preview:ui
npm run test:preview:live
```

線上測試可設定 `QA_BASE_URL=https://kj040921.github.io/flowcharge/`。mock 串流使用 Vite 5177 與本機 API 8766，可用 `MOCK_PYTHON` 指定 Python。

## 發布方式

獨立儲存庫 `KJ040921/flowcharge` 的 main 發布第二正式站；原專案保存 `codex/mobile-ui-preview` 分支供版本控制。未合併原正式 main。`pages.yml` 的 repository/ref 條件與 `preview-pages.yml` 的獨立儲存庫條件維持，不替換原正式站。workflow 顯示名稱改為 Deploy second production site，檔名保留以相容既有部署設定。
