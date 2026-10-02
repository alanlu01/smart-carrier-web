# FlowCharge 城市偏好推薦 POC

2026-10-02，臺灣時間。旅客在商場／旅宿休息或補電時，選城市與興趣，規劃下一站。

## 使用與展示

- 獨立入口：`/#/tourism`，不呼叫租借 API，不需要機器人在線。
- QR 服務入口：`/#/call?location=A1`，點「旅遊探索／景點推薦」。也可直接使用 `/#/call?location=A1&tourism=true`。
- Demo 使用 `/#/call?location=A1&demo=true&tourism=true`。`location`、`demo` 保留，工單元件與輪詢仍在原服務頁運作。
- 三城：台北／新北／台中。三種偏好：歷史文化／自然景觀／休閒遊憩。
- 每次只取城市相符且具有所選標籤的前三筆，依快照固定順序。沒有相符資料就顯示真實筆數，不補入不相符景點。
- 可收藏、取消收藏、看完整官方描述及分類代碼、來源、更新日期，開啟座標地圖。
- 取還操作、錯槽、驗證、結果同步、安全復原或取消處理期間，探索內容暫停；工單提示仍顯示，API 決定終態。
- 收藏只存在此瀏覽器的 localStorage。儲存被禁止或內容損壞時顯示降級說明，當次記憶體收藏仍可使用。語言偏好亦處理儲存例外。
- 三城各一題「知識探索徽章」，答錯可重試，答對顯示解說／來源，三城完成顯示完成畫面。徽章以獨立 localStorage key 保存、重整保留、重置須確認，收藏不受影響。只代表閱讀學習，無 GPS、實體到訪或兌獎。
- 英文介面明示景點官方文字為繁體中文。照片未納入，使用既有圖示。

建議展示順序（約 2 分鐘）：

1. 打開獨立探索入口，說明室內休息規劃後續旅遊情境。
2. 選新北＋歷史文化，顯示三個真實景點與每筆推薦依據。
3. 展開官方介紹，指向資料集 7777、原始景點 ID／更新日期及團隊下載日期。
4. 收藏一筆 → 收藏清單 → 重整，顯示本機保存；開地圖展示座標查詢。
5. 改選台中＋自然景觀；切換英文，說明中文官方內容保留。
6. 在 Demo QR 入口進入探索再返回，顯示原位置與 Demo 保留。不要在正式模式按租借／呼叫建立展示訂單。
7. 點「知識探索徽章」，先答錯再重試正確選項；完成三城、重整展示保存，再展示重置確認。

可宣稱：實際使用觀光署開放資料、三城偏好規則推薦、可追溯推薦理由、本機收藏與知識徽章、手機 POC。不能宣稱新 AI 模型、最適行程、即時景點狀態、GPS 到訪驗證、正式金流、商品實體出貨或生成式 AI 客服。

## 官方資料與重現

- [景點－觀光資訊資料庫／7777](https://data.gov.tw/dataset/7777)，提供機關交通部觀光署，政府資料開放授權條款第 1 版。
- [官方 JSON ZIP](https://media.taiwan.net.tw/XMLReleaseAll_public/v2.0/Zh_tw/Attraction-json.zip)。2026-10-02 實際下載；解壓後主檔為 `AttractionList.json`，頂層含 `Attractions` 陣列，共 6,225 筆。
- 官方總檔更新：`2026-10-02T14:30:04+08:00`；各景點更新日期另保留，與下載日區分。
- `src/data/tourism/snapshot.json` 保留 24 筆（各城 8 筆）、來源 metadata、原始主檔 SHA-256。完整 ZIP／主檔不進 repo／bundle。
- `scripts/import-tourism.py` 用原始 ID 固定選樣，檢查城市及標籤詞句，擷取首句（龍山寺採建築描述句）。完整官方描述另保留。
- 標籤為團隊依描述／名稱整理的衍生欄位；`officialClasses` 為官方代碼原值，不推測代碼意義。每個 `tagEvidence` 可追溯原文。
- 目前所有選樣 `MapURLs` 都缺值，地圖使用實際官方經緯度建 Google Maps 查詢 URL；不使用定位或付費 SDK。缺座標時不產生地圖，外部 URL 僅接受 HTTP(S)、拒絕帳密 URL，開新頁加 `noopener noreferrer`。
- module import 納入小型快照，正式 `/smart-carrier-web/` 子路徑不以 `/data/` 絕對 URL 載入。

重現：下載 ZIP、解壓至任意本機資料目錄後，在 web repo 執行：

```text
python scripts/import-tourism.py PATH/AttractionList.json --downloaded-at YYYY-MM-DD
```

快照與排序可重現，但官方資料每日更新，重新下載時須重查選樣、證據與更新日期，再執行測試。不是即時服務，不提供首次離線載入保證。

## 驗證方式

Node 22（與 Pages CI 相同）：

```text
npm ci
npm run typecheck
npm test
npm run lint
npm run build
npx playwright install chromium
npm run test:tourism:ui
```

瀏覽器測試會自動啟動本機 Vite 與 repo `tests/mock_api.py`；Python 不在 PATH 時設定 `MOCK_PYTHON` 為執行檔路徑。只在 `127.0.0.1:8765` 建立 mock 訂單。設定 `QA_BASE_URL` 可驗證預覽／正式子路徑，這時跳過 mock 工單案例，其他案例僅操作探索、Demo 或攔截 API 失敗，不送正式任務。

單元測試涵蓋原有槽位、倒數、佇列、終態與輪詢；新增快照證據、九種城市興趣組合、去重、資料不足、安全 URL／座標、收藏保存、壞資料與禁用儲存、重要工單狀態暫停探索、徽章答案／來源／去重／保存／重置。瀏覽器涵蓋手機與桌面、收藏重整、英文、獨立頁無 API 呼叫、三組 QR 返回、mock 工單追蹤／錯槽／同步／斷線重整、正式模式 API 失敗不轉 Demo，以及答錯重試／三城徽章／保存／取消與確認重置。

純前端部署，API／資料庫／ROS 不改。未執行真實機器人任務或硬體租借測試。完整結果及部署紀錄見 `docs/tourism-release-20261002.md`。
