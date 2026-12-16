# 維護手冊

## 執行與發行

1. 安裝 Python 3.12、Node.js 22 及 Git。測試不需要 Ollama。執行 python3 verify.py，Windows 改用 py -3 verify.py。涵蓋 JS 語法、表單模擬、ROI、CSV、規則、SQLite 與本機 HTTP、模擬模型路由。不等於跨瀏覽器、正式資料或真實模型驗收。
2. 於乾淨的工作目錄執行 python3 publish.py。public/ 是可部署的靜態成品，含教學、單檔、來源 ZIP 與 SHA256SUMS.txt。不要將專案根目錄直接當成公開服務。發布前檢查 public/ 沒有額外檔案。
3. 以靜態主機提供 public/。GitHub Actions 在 push 與 PR 驗證並上傳成品，不會自動發佈。若使用 GitHub Pages，可在 Pages 選 GitHub Actions 後以官方靜態網站流程發佈 public/。更換網址須同步更新 README。
4. 驗收首頁、下載、舊版 JSON 匯入、週會報表、三種規則及手機窄螢幕。核對下載檔可在兩個檔案與校驗碼同一目錄執行 shasum -a 256 -c SHA256SUMS.txt。Windows 可用 Get-FileHash 對照。
5. 保留上一版 Git 提交與下載產物。異常時切回舊版靜態檔，再處理資料遷移。切換網域無法自動讀取原有紀錄，請先匯出。

## 資料生命週期

瀏覽器以 enterpriseAI.v20 保存專案，.prev 保存前一份。舊版 enterpriseAI.v05 僅在首次啟動時嘗試複製。清除網站資料將清掉瀏覽器紀錄。請勿在多分頁同時更新。JSON 備份含使用者填寫內容、模型試題和 SOP，僅匯入可信檔案。獨立試產演練紀錄不在此 JSON 內。

Python 服務僅監聽 127.0.0.1，GET /api/runs 讀最近 30 筆，POST /api/runs 寫入本機試產紀錄，POST /api/advice 將指定文字傳給本機 Ollama。SQLite 預設位置是專案目錄下的 twinpilot.sqlite3，請停機後複製備份。

## 常見狀況

- 模型按鈕不可用時，確認正在使用 Python 本機服務，並確認 Ollama 已在本機啟動、模型名稱正確。
- 空間不足時立即匯出備份，避免重新整理造成遺失。試用版不含遠端備援。
- 規則無法啟用時，檢查資料扣減、時間單位、UAT 姓名與驗收狀態。變更參數後一律重跑。
- 若瀏覽器不接受直接開檔的儲存方式，改用 Python 本機服務搭配固定連接埠。

## GitHub 初次上傳

若下載的是程式壓縮檔，可在解壓的 enterprise-ai 目錄執行下列指令。只對新建空白專案使用。若已有儲存庫，改用該儲存庫既有分支與 PR 流程。公開前先核對 git status 及帳號，不需要把私人資料或模型檔加入版本控制。

    gh auth login --web --git-protocol https --scopes workflow
    git init -b main
    git add .github .gitignore *.md *.py Start.bat Start.command docs tests web
    git status
    git commit -m "Publish Enterprise AI 2.0.3"
    gh repo create enterprise-ai-transformation-platform --public --source=. --remote=origin --push
    git tag v2.0.3
    git push origin v2.0.3

若要建立 Release，請先執行 python3 publish.py。以下命令使用實際 HTML 而非網站伺服器用的 .bin 檔。

    gh release create v2.0.3 Enterprise-AI-v2.0.3.html public/Enterprise-AI-Project-v2.0.3.zip public/Enterprise-AI-Docs-v2.0.3.zip public/SHA256SUMS.txt --verify-tag --title "Enterprise AI v2.0.3" --notes-file CHANGELOG.md

若瀏覽器把單檔下載命名為 .html.bin，請先改回 .html 再開啟及比對。公開頁只分發檔案，不會取得你的 GitHub 權限。
