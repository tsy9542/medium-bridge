# Medium Bridge

[支持這個專案](https://sponsor.madebyseren.com/support?project=medium-bridge)

**[直接使用網頁版](https://tsy9542.github.io/medium-bridge/)** · [網頁版說明與原始碼](web/)

貼上公開文章網址或直接貼入正文，整理成適合 Medium 草稿的段落、程式碼、表格與圖片。勾選確認持有作品權利或已取得轉載授權後，按「產生 Medium 匯入網址」可建立有效 24 小時的公開頁，再按「複製並前往 Medium Import」，將網址貼入 [Medium Import](https://medium.com/p/import)。網頁版免安裝，可處理不同網站的公開 HTML。若來源拒絕讀取或需要 JavaScript，請改用「貼上內文」。轉換後請檢查圖表及格式再發布。

可直接試用[獨立雨量範例](https://tsy9542.github.io/medium-bridge/demo/)。有原文網址時，工具會在文末附上出處，並在匯入頁設定 canonical。公開可讀不代表同意轉載。

## 先試一篇

下載並解壓縮後，用 Chrome 或 Edge 開啟 Medium-Ready.html，即可試用已轉好的雨量示範文章。這個檔案可單獨使用。若檔案預覽限制剪貼簿，請下載到電腦再用瀏覽器開啟。

## 在電腦上執行本機工具

需要 Python 3.10 以上和 Chrome 或 Edge。第一次啟動會在工具資料夾內建立 .venv 並從 PyPI 安裝 Playwright。請保留終端機視窗，使用完按 Ctrl+C 停止。瀏覽器沒有自動開啟時，請複製終端機顯示的本機網址。

- Windows 先解壓縮，雙擊 Start-Windows.bat。若未安裝 Python，請先從 python.org 安裝並勾選加入 PATH。
- macOS 或 Linux 在解壓縮後的資料夾中開啟終端機，執行 `sh Start.command`。Linux 也支援系統的 Chromium。
- 貼入文章網址，按「轉換文章」。此時需連網讀取文章。請核對原文、圖說、圖表數、程式碼和所有轉換警告。

## 分享到 Medium

1. 按「開啟 Medium」建立空白草稿，再回來按「複製整篇文章」並貼上。整篇複製會提供 HTML 和純文字。Medium 可能重新整理標題、程式碼與圖片，若標題落在正文請移到標題欄。
2. 若圖不見了，在工具取消勾選「一併複製圖片」，再貼到空白草稿。搜尋「〔」找到每個編號，在獨立的行以同編號 PNG 取代標記。可複製圖片或用編輯器的圖片上傳功能。編號代表原始段落順序，不一定連號。
3. 若程式碼格式不對，建立 Medium 程式碼區塊，再按「複製原碼」貼入。想逐一確認時，使用「逐段複製」，每次貼完按右箭頭。圖說會在後續文字中。
4. 「下載素材包」會保存靜態 index.html、圖片、程式碼原文、表格資料與來源網址。解壓後開啟 index.html 可對照，無法把本機檔案網址交給 Medium Import。
5. 按「複製原文網址」，到 Medium 草稿的進階設定填入 canonical link。確認署名、AI 揭露、圖片授權和預覽結果，移除所有定位標記，再決定是否發布。

## 進階用法

在已安裝 requirements.txt 的 Python 環境中執行下列指令，產生可離線開啟的工作台。請指定尚未使用的輸出檔名，已有檔案會被覆寫。

```sh
python bridge.py https://tsy9542.github.io/medium-bridge/demo/ rainfall.html
```

bridge.py 負責本機服務、瀏覽器渲染、截圖與 ZIP。extract.js 清理文章結構，ui.html 提供預覽及剪貼簿操作。僅監聽 127.0.0.1。讀取使用獨立的瀏覽器環境，不載入使用者現有 Cookie。資源擷取限本站，外部嵌入與未載入圖片需手動核對。互動圖表僅保留當下畫面，特別寬的表格、延遲載入的內容和自訂版型可能需要修整。大量高解析圖片會增加記憶體使用量。

## 測試範圍

已在 Linux Chromium 測試三篇英文文章的內容擷取，並比對 OneNote 文章的三份原碼及剪貼簿輸出。未在 Medium 實際發布，未測試 Windows 或 macOS 啟動器。若網站版型變動，可先用獨立雨量範例檢查輸出。
