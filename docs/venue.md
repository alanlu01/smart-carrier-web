# 智慧場域服務：故宮示範

2026-10-03 依與老師討論後的新方向，預設國立故宮博物院北部院區資訊，替代原城市旅遊探索。這是前端資訊示範，沒有變更 API、ROS、導航或建立實體部署。

## 操作與展示

1. 開啟 `/#/call?location=A1&demo=true`，介面上方為「智慧場域服務」。E1、F1 入口亦支援。
2. 點租借或歸還，服務卡下方顯示標題加兩行摘要，每八秒換一組；六組短文全出現後再洗牌，不連續重複。
3. 可暫停／繼續或切下一則；切到其他瀏覽器分頁會暫停。減少動態效果設定停用切換動畫。
4. 點底部「近期展演／文物介紹／冷知識」，或輪播的「到知識庫看更多」，看完整介紹及官方來源。返回保留 location、Demo 模式、租還畫面與購物車。
5. 獨立入口 `/#/knowledge`、`/#/knowledge?topic=artifact`、`/#/knowledge?topic=fact`；舊 `/tourism`、`tourism=true` 連結仍可進入知識庫。

工單追蹤持續輪詢。到站、取放、錯槽、驗證、結果同步與安全恢復期間，輪播停止且知識庫收起，原訂單提示保持優先。API 斷線保留工單，不切換 Demo；終態仍由後端決定。

## 如何更換場域

內容入口為 `src/data/venue/index.ts`，型別為 `src/lib/venue-content.ts` 的 `VenueContent`。

複製 `palace.json` 為新資料檔，修改場域名稱、副標題、分類與來源按鈕 `labels`、`collectionNotice`、官方連結、查核日期、輪播短文與展演日期，再將 `activeVenue` 指向新資料檔。`artifact`、`fact` 為固定內部分類代碼；可用分類文案改為商場「品牌介紹」、展覽場「展品故事」等。

每則短文需要唯一 ID、兩句短摘要、詳情、官方來源 URL、來源署名與證據關鍵字。使用可信來源，改寫摘要；引用規範依來源授權設定。每筆展演需 ISO 起訖日期及官方詳情連結。展覽按臺灣日期判斷展期，過期自動不顯示，查核日期與官方當期資訊入口持續顯示；此版本沒有自動抓取新展覽。

資訊層可透過資料檔更換；實體跨場域部署另需導航地圖、服務點、通行與安全設定。location A1/E1/F1 仍為既有室內服務點代碼，不會因更換場域資料自行重新定位機器人。

## 資料來源與查核

查核日期：2026-10-03。僅使用文字摘要，沒有複製典藏圖片。

- [翠玉白菜](https://digitalarchive.npm.gov.tw/Collection/Detail?dep=U&id=3)：天然綠白色、蟈蟈與蝗蟲、琺瑯盆景。
- [肉形石](https://digitalarchive.npm.gov.tw/opendata/Pub/Detail/49961?dep=U&mode=full)：依此典藏記錄使用「碧石」，天然層理、染色與細密鑽點。
- [毛公鼎](https://digitalarchive.npm.gov.tw/Collection/Detail/1438?dep=U)：西周晚期、五百字銘文、三蹄足與立耳。

三筆故宮官方典藏皆列 CC BY 4.0；卡片載明「國立故宮博物院，臺北，CC BY 4.0 @ www.npm.gov.tw；文字經團隊摘要改寫」。短文的 evidence 欄位可對照官方原文；收藏介紹不代表當日展出。

展覽快照：

- [真知灼見：美感原則與書法欣賞](https://www.npm.gov.tw/Exhibition-Content.aspx?sno=04014549&l=1)：2026-09-25～12-27。
- [養心：巨幅名作展（官方新聞介紹）](https://www.npm.gov.tw/News-Content.aspx?idstr=MDMwMDAwOTY%3D&l=1&sno=04014651&type=03000096)：2026-09-22～12-27。採可讀取的官方新聞入口。
- [匯流1950：新入藏文物風華](https://www.npm.gov.tw/Exhibition-Content.aspx?sno=04014553&l=1)：2026-09-11～2028-09-10。
- [官方當期展覽](https://www.npm.gov.tw/Exhibition-Current.aspx?l=1&sno=03000060)、[官方當期活動](https://www.npm.gov.tw/Activity-Current.aspx?cat=06%2C02%2C04&l=1&sno=03000079&type=1)：提供進一步了解及報名資訊的入口。

「認識場域」摘要使用原已下載的觀光署資料集 7777 故宮記錄 `Attraction_379000000A_000019`，下載日 2026-10-02，記錄 UpdateTime 2026-05-20T11:55:06+08:00，依政府資料開放授權條款第 1 版。文物知識的直接來源為上述故宮典藏，展期直接來源為故宮官方展覽頁與新聞，不將觀光資料集冒稱為文物、展期來源。

## 驗證與發布

Node 22，`npm run typecheck`、`npm test`、`npm run build`；瀏覽器驗證 `npm run test:venue:ui`。設定 `MOCK_PYTHON` 可指定本機 Python，UI 測試自動啟動 Vite 與本機 mock API；設定 `QA_BASE_URL` 可驗證正式或預覽站（跳過本機工單案例）。

瀏覽器案例涵蓋手機／桌面、六則不重複、八秒切換、暫停／背景分頁／減少動態效果、分類與安全來源連結、A1/E1/F1、語言、返回與重新整理、購物車、舊路由、既有訂單輪詢、錯槽、結果同步、API 斷線與恢復。模擬 API 測試不代表硬體實測。

保留既有 Pages workflow，推送 main 觸發建置發布。發布後需確認 workflow 對應 commit，並以正式子路徑重跑 UI 測試。
