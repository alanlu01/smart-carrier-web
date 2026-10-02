# 城市推薦第一階段驗收紀錄

日期：2026-10-02（Asia/Taipei）。

## 起始狀態及授權

完整閱讀工作區 `tourism_web_handoff_20261002.md`，依使用者指示採第 13 節實作／提交／推送／Pages 發布授權。

三 repo 均無未提交變更；重新 fetch 後：web `923e1e8`、API `352840f`、robot `e460f48`。web 從 `ad574ac` fast-forward 到 `923e1e8`，保留隊友三筆更新。GitHub 權限確認 web/API 為 pull/push；使用原有 main Pages workflow，Node 22。

## 第一階段實作

- 官方資料集 7777，2026-10-02 實際下載、檢查 JSON，取三城各 8 筆，共 24 筆；來源及重現腳本已提交。
- 三城九種偏好組合都有三筆真實相符推薦、不重複、理由可追溯。
- 收藏／取消／清單／重整保存、損壞及禁用儲存降級、安全地圖 URL、完整介紹及來源／日期。
- 獨立 hash route 不連租借 API。QR 原頁嵌入探索，保留 location／demo／工單；必要操作與同步暫停探索。
- API、資料庫、ROS、硬體與導航不修改，不送真實機器人任務。

## 本機測試

Node `v22.22.0`，npm lockfile 安裝。

| 檢查 | 結果 |
| --- | --- |
| `npm ci` | 通過 |
| `npm run typecheck` | 通過 |
| `npm test` | 24/24 通過（原有 9 項＋新增 15 項） |
| 新增觀光程式／測試／Playwright config 的 ESLint | 通過 |
| 全 repo ESLint，關閉 prettier 格式規則作診斷 | 0 錯誤、8 項既有 Fast Refresh 警告 |
| `npm run lint` | 未通過；起始版 9,872 格式錯誤／8 警告；本次 9,861 格式錯誤／8 警告，主要為 CRLF 與既有排版。未大幅重排無關程式 |
| `npm run build`，包含 GitHub 子路徑 build | 通過 |
| 本機 Vite＋`tests/mock_api.py` 瀏覽器測試 | 7/7 通過，375×812 手機，截圖視覺檢查無橫向溢出 |
| 正式子路徑 production build＋preview | 6/6 通過，mock 工單案例依設計跳過。preview 與 build 都需 `GITHUB_ACTIONS=true` 才採相同 base |

瀏覽器涵蓋九種偏好、收藏重整／取消、英文中文資料說明、地圖 rel／座標 URL、獨立頁沒有 API 請求、損壞／封鎖儲存；A1/E1/F1 Demo QR 進入／返回／重整保留參數且無 API 寫入；本機 mock 真實模式工單導航時持續輪詢、取還提示暫停探索、錯槽警示、result_pending 不重複操作、API 503 下重整保存、恢復連線由 API 回報 done；正式模式 API 失敗仍可探索且不顯示 Demo。

首次 mock 重整案例因測試 addInitScript 每次載入都寫回初始 pending 狀態而失敗，已改為僅在無保存工單時設定 fixture，重跑通過；不是以刪減驗收條件繞過。

## 發布及限制

第一階段已發布：commit `4b1b8bb0e92b3d34fa924e5939fef87348070d37`，臺灣時間 2026-10-02 20:21:19 完成；[Pages workflow 37006110486](https://github.com/alanlu01/smart-carrier-web/actions/runs/37006110486) build/deploy 均成功。正式站 6 項瀏覽器案例通過，依設計跳過本機 mock 案例；HTML 引用的 9 個資源（圖示、JS、CSS）全部 HTTP 200。Linux CI 與 Windows 本機 build 的入口／CSS hash 不同，未以 HTML 位元相同宣稱驗證；以成功 workflow 的 head SHA、正式資源與實際功能測試確認部署。

- 正式獨立頁：[旅遊探索](https://alanlu01.github.io/smart-carrier-web/#/tourism)。
- [正式 A1 探索](https://alanlu01.github.io/smart-carrier-web/#/call?location=A1&tourism=true)。
- [安全展示 Demo](https://alanlu01.github.io/smart-carrier-web/#/call?location=A1&demo=true&tourism=true)。
- 回復基準 `923e1e8` 保留；需要回退時 revert 本次功能 commit，再讓既有 Pages workflow 發布，不 force push。
- 未進行實體硬體測試。測試結果代表前端與本機 mock POC，不能聲稱已驗證真實租借／導航。
- 景點快照不是即時開放／天氣／交通資訊；收藏僅本機，沒有帳戶同步。
- 第一階段正式驗證完成後才加入第二階段知識徽章。三城答案可追溯原始景點描述，錯誤重試、去重、本機保存、完成畫面、重置確認與保留收藏皆完成。

## 第二階段最終檢查

- `npm run typecheck`、production 子路徑 build、新增程式／測試 lint 通過。
- 單元測試 27/27 通過；本機手機／桌面瀏覽器 9/9 通過；production 子路徑 preview 8/8 通過、1 項本機 mock 案例依設計跳過。另追加 Demo 租借／歸還介面與購物車保留回歸案例，在 production preview 單獨執行 1/1 通過。
- 全 repo lint 仍有 9,860 格式錯誤／8 項既有警告；關閉 prettier 規則後為 0 錯誤／8 警告。沒有把整體 lint 宣稱通過。
- 徽章測試涵蓋三題正確答案與原文證據、答錯不頒發、正確只頒發一次、三城完成、損壞／舊版／重複／未知儲存、禁止儲存、重整保存，以及取消／確認重置後收藏仍保留。
- 探索期間隱藏原購物車結帳列，返回後仍保留購物車，避免在探索內容下方顯示不相關結帳操作。
- 最終部署 commit、workflow 與正式驗證由工作區 `tourism_web_delivery_20261002.md` 記錄，以免寫入自身 commit hash 造成循環。
