export function ResearchNotice() {
  return (
    <aside
      className="research-data-notice"
      aria-labelledby="research-data-heading"
    >
      <h2 id="research-data-heading">匿名測試資料告知</h2>
      <p>
        本測試會保存職務、年資、產業、25
        題作答與測驗結果，以及自願送出的難度星數與回饋時間，用來檢查題目難度、調整測驗及彙整匿名統計
      </p>
      <p>
        每份紀錄使用隨機編號，另保存題庫與評分版本、完成時間。研究資料採以上欄位，姓名、Email、IP
        與裝置指紋均在研究資料保存範圍之外
      </p>
      <p>
        研究管理者經授權後，可查閱匿名作答紀錄、統計及匯出資料。測試資料保存至管理者確認結束測試，之後由管理者決定刪除安排
      </p>
      <p>
        網站託管與資料庫由 Cloudflare
        提供，網站連線所需的技術資訊由該平台依其服務政策處理
      </p>
    </aside>
  );
}
