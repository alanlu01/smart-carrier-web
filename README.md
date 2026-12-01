# Smart Carrier Web

室內自主決策能源共享載具的顧客端與管理端網頁。專案是純 Vite SPA，可在 GitHub Pages 執行；路由採用 hash history，避免 Pages 重新整理子路由時回傳 404。

介面支援繁體中文與英文，語言偏好會保存在瀏覽器，適用於同一台裝置後續掃描不同地點的 QR Code。

## 本機啟動

```bash
cp .env.example .env.local
npm install
npm run dev
```

完整離線展示不需要連線至雲端 API：

- 顧客端：`http://127.0.0.1:5173/#/call?location=A1&demo=true`
- 管理端：`http://127.0.0.1:5173/#/admin?demo=true`

## GitHub Pages

1. 在 Repository Settings → Pages 將 Source 設為 **GitHub Actions**。
2. 在 Settings → Secrets and variables → Actions → Variables 設定 `VITE_API_BASE_URL`。
3. Push 到 `main` 後，`.github/workflows/pages.yml` 會建置並發布 `dist`。

正式網站路徑為 `https://alanlu01.github.io/smart-carrier-web/`，顧客 QR Code 路徑例如：

```text
https://alanlu01.github.io/smart-carrier-web/#/call?location=A1
```

敏感資料不得使用 `VITE_*` 或放進此 Repository。

## 正式 API

非 Demo 模式透過 FastAPI 存取 Oracle Autonomous Database，不再由瀏覽器直接連線資料庫：

```dotenv
VITE_API_BASE_URL=https://api.138-2-34-203.sslip.io
```

- 顧客端可以讀取地點、建立及取消工單，並每 3 秒同步工單狀態。
- 管理端登入後可管理訂單與地點，寫入操作使用短效管理員 session，網頁不包含管理密鑰。
- `?demo=true` 仍使用 `localStorage`，不受網路或後端狀態影響。

## 後台地點管理

開啟 `#/admin` 並登入，切換「地點管理」即可新增、編輯或刪除地點。
可設定名稱、說明、樓層、機器人地圖的 X／Y 座標與 yaw（弧度）；
代碼限 1–32 個英數字，建立後固定，供下單與 QR Code 使用。
新增／修改後切換「QR Code」即可取得最新地點。

刪除前會顯示確認視窗，既有訂單紀錄保留，已刪除的代碼不可重用。
有待處理或執行中訂單的地點暫時禁止修改或刪除。
連線失敗會保留輸入與已知地點資料，請重新載入確認操作結果；登入過期須重新登入。

後台操作測試：`npx playwright install chromium`，然後 `npm run test:admin:ui`。

## Live workflow verification

The production location list always comes from the API. Only `?demo=true` enables
local demo data. API failures never substitute demo coordinates. Navigation orders
send the selected destination code, and all production orders send `quantity: 1`.

The admin console displays all claimed IDs, the current task, and each order's own
queue/progress/result state. Customer progress uses the API deadline, never marks an
order terminal on arrival or timeout, and restores the active order after a page
reload. During `result_pending` it hides physical-action instructions and new-order
controls. Active cancellation waits for the robot's safe-stop acknowledgement.

```bash
npm run typecheck
npm test
npm run lint
npm run build
```

For local UI verification with four independent fixture orders and three enabled
slots, start `python3 tests/mock_api.py`, then in another terminal:

```bash
VITE_API_BASE_URL=http://127.0.0.1:8765 npm run dev -- --host 127.0.0.1 --port 5174
```

Open `http://127.0.0.1:5174/#/admin` (any dummy password) or
`http://127.0.0.1:5174/#/call?location=A1`. This separate local fixture server is never
included in production builds. Its `POST /qa/progress` endpoint updates only its last
in-memory fixture order for testing wrong-slot, deadline, sync, and terminal screens.

### Manual finalization and reconnect handling

Active customer orders poll every 1 second after each response, with at most one
request in flight. A stalled request times out after 5 seconds and retries while
preserving the last order. Polling stops immediately for API `done`, `failed`, or
`cancelled` states. Terminal orders hide stale progress warnings, slot details,
wrong-slot dialogs, and countdowns.

The admin console's **強制取消** always uses `force-cancel` and waits for a safe-stop
acknowledgement. After the cancellation request has remained active for at least
60 seconds, it offers **已人工確認車輛停止並強制結案**. Opening this action does not
send a request. The operator must visually verify the robot is stopped and check
the confirmation box before submitting `force-finalize` with:

```json
{ "reason": "Operator confirmed robot stopped", "operator_confirmed_stopped": true }
```

Offline status alone never authorizes finalization. A 401 ends the admin session;
a 409 or connection failure displays an error, clears the checkbox, and refreshes
the order without changing its status locally. Finalization never retries automatically.
The robot-only reconciliation endpoint is not called by the web client.

## 智慧場域服務與故宮知識庫（2026-10-03）

預設國立故宮博物院北部院區；租借、歸還、場域導航、呼叫 FlowCharge 均提供八秒一組的小知識輪播。知識庫入口只在服務首頁底部出現，收錄 30 件文物、42 則冷知識與 12 項展演快照；支援搜尋、分批載入與官方來源查閱。知識庫連結 `/#/knowledge`，原 `/#/tourism` 轉為同一知識庫。工單的重要操作期間會暫停輪播。

資料與分類文案集中在 `src/data/venue/palace.json`；31 筆官方來源原文、72 則整理短文與重建腳本一併保留。實際使用觀光署景點資料集 7777（12 則整理主題）及平臺登錄的五類故宮資料集，並以官方展演頁補充。按 84 項內容計算，觀光署占 14.3%、政府資料開放平臺占 85.7%；72 則輪播全部有平臺來源。資料集登錄、原始 JSON 匯入與快照重建腳本一併保留。更換場域資訊的方法、來源、展示與測試步驟見 [docs/venue.md](docs/venue.md)。資訊內容設定與實體導航地圖、服務點配置分開管理。

2026-10-02 的城市推薦、收藏與徽章已由這次場域知識庫取代；舊模組、資料與單元測試保留為歷史功能，詳見 [docs/tourism.md](docs/tourism.md) 與 [當時發布紀錄](docs/tourism-release-20261002.md)。

## 第二正式網站

第二正式站使用 https://kj040921.github.io/flowcharge/ ，舊 `/smart-carrier-web-preview/` 入口保留參數轉址。一般客戶端網址預設使用正式資料，操作體驗使用 `demo=true`；本站正式／Demo 後台均需登入。部署隔離、QR Code 與驗證請見 [docs/ui-preview.md](docs/ui-preview.md)。隊友的原正式 main 不由此分支替換。
