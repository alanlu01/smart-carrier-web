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
| 本機 Vite＋`tests/mock_api.py` 瀏覽器測試 | 7/7 通過，375×812 手機，截图視覺檢查無横向溢出 |
| 正式子路徑 production build＋preview | 6/6 通過，mock 工單案例依設計跳過。preview 與 build 都需 `GITHUB_ACTIONS=true` 才採相同 base |

瀏覽器涵蓋九種偏好、收藏重整／取消、英文中文資料說明、地圖 rel／座標 URL、獨立頁沒有 API 請求、損壞／封鎖儲存；A1/E1/F1 Demo QR 進入／返回／重整保留參數且無 API 寫入；本機 mock 真實模式工單導航時持續輪詢、取還提示暫停探索、錯槽警示、result_pending 不重複操作、API 503 下重整保存、恢复連線由 API 回報 done；正式模式 API 失敗仍可探索且不顯示 Demo。

首次 mock 重整案例因測試 addInitScript 每次載入都寫回初始 pending 狀態而失敗，已改為僅在無保存工單時設定 fixture，重跑通過；不是以刪減驗收條件繞過。

## 發布及限制

本紀錄的部署 commit 為引入本檔的 Git commit，可從 GitHub 歷史精確定位。發布後將由工作區總驗收報告記錄完整 commit、成功 workflow URL 與正式瀏覽器測試結果。

- 正式獨立頁：[旅遊探索](https://alanlu01.github.io/smart-carrier-web/#/tourism)。
- [正式 A1 探索](https://alanlu01.github.io/smart-carrier-web/#/call?location=A1&tourism=true)。
- [安全展示 Demo](https://alanlu01.github.io/smart-carrier-web/#/call?location=A1&demo=true&tourism=true)。
- 回復基準 `923e1e8` 保留；需要回退時 revert 本次功能 commit，再讓既有 Pages workflow 發布，不 force push。
- 未進行實體硬體測試。測試結果代表前端與本機 mock POC，不能聲稱已驗證真實租借／導航。
- 景點快照不是即時開放／天氣／交通資訊；收藏僅本機，沒有帳戶同步。
- 探索徽章為第二階段選配，不影響本次第一階段發布驗收。
