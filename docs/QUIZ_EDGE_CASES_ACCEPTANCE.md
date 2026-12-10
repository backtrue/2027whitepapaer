# 測驗操作edge case驗收

日期：2026-12-10

需求：[QUIZ_EDGE_CASES_SPEC.md](QUIZ_EDGE_CASES_SPEC.md)

## 實測與需求對照

| 需求 | 實作與驗證 | 結果 |
| --- | --- | --- |
| 下一題連點 | 先在1440×1000以原版第1題A選項重現：第2題B自動選中、進度2。修正後同視窗A／C兩種答案雙擊，均停第2題、未選、進度1、下一題停用；三擊加5次連點同樣通過 | 通過 |
| 返回與鍵盤 | 線上上一題雙擊只返回一題，既有C答案保留；Space選答、Enter換題及連續3次Return後，第2題未選、進度1 | 通過 |
| 手機與觸控機制 | 390×844實際雙擊下一題，第2題未選、進度1；pointer capture、disabled fieldset及滑動保護共用於指標輸入 | 通過既述範圍 |
| 首頁續答 | 第3題重整、返回修改第2題為不知道、回首頁再續答，原答案及位置保留。線上與瀏覽器返回都顯示已回答2題／繼續第3題 | 通過 |
| 清除確認 | 重新開始顯示確認；取消回到原草稿，確認後才回第1題、進度0，採新提交識別碼 | 通過 |
| 提交前斷線 | 獨立本機HTTP fixture直接關閉請求連線，頁面保留25題、顯示重試提交 | 通過 |
| 保存後回應遺失 | 第2次提交由Worker實際保存並回201，fixture關閉回應連線。重整仍在第25題且25題已答，第3次重送取得原receipt，HTTP200 | 通過 |
| 唯一答卷與完整性 | fixture三次請求的UUID、25題內容SHA相同；保存與重試receipt SHA相同。D1直接查得submission=1、answer=25、不同題目=25；v7並行重送測試同樣維持1份25題 | 通過 |
| 原功能與範圍 | 題庫／評分／schema、結果解析、分享圖卡與匿名條款沿用；公開資產與後台限制通過既有回歸 | 通過 |

觸控機制由共用事件及停用狀態驗證，手機版操作採iab viewport；iPhone Safari實機驗證列為裝置驗證範圍，與本輪瀏覽器結果分別記錄

## 自動檢查

13個測試檔、290項通過；beta建置包含型別檢查，公開資產檢查及diff檢查通過。fresh evaluator已通過source gate，部署後與main讀回由最終驗收核對

- [原始測試結果](evidence/quiz-edge-cases/tests.txt)
- [建置](evidence/quiz-edge-cases/build.txt)及[公開資產檢查](evidence/quiz-edge-cases/client.txt)
- [本機互動](evidence/quiz-edge-cases/interaction.json)及[線上互動](evidence/quiz-edge-cases/live-ui.json)
- [斷線與D1讀回](evidence/quiz-edge-cases/network-retry.json)，本機合成答卷ID為`6b3b3bb1-6f7c-42fc-8bf0-0b23ab41a7fb`
- [HTTP fixture](evidence/quiz-edge-cases/network-fixture.mjs)：在repo root先執行`npm run dev`及`npm run build:beta`，另執行`node docs/evidence/quiz-edge-cases/network-fixture.mjs`，使用http://127.0.0.1:4179完成測驗；前兩次提交刻意中斷，第3次回原結果
- [文字複審](QUIZ_EDGE_CASES_COPY_REVIEW.md)：可交付

## 部署讀回

Cloudflare Worker版本`c23dff0c-d7c6-40b1-bf27-d8e73820f980`，custom domain https://quiz.thinkwithblack.com/，平台100%流量

公開JS為`/assets/index-aAToW679.js`，線上SHA與本機建置相同，詳[readback](evidence/quiz-edge-cases/live-readback.json)。dev-2027-v7／dev-rules-v7、25題、development=true、noindex及未登入後台401均已讀回

斷線測試僅新增本機合成答卷，線上驗證保留於瀏覽器草稿。首頁白皮書WIP另行保留，正式發布由作者確認
