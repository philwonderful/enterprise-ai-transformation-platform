# Enterprise AI Transformation Platform

**企業 AI 轉型平台 · v2.0.3 公開試用版**  
用手機製造案例評估需求、比較投資、試跑預警規則、追蹤實際成效。繁體中文介面，支援瀏覽器單機使用。
製造業練習請先閱讀 [角色手冊](docs/Factory-Guide.pdf)，再開啟 Factory-Lab.html。可下載 [需求試算表](docs/Factory-Requests.xlsx)。練習版使用獨立的瀏覽器儲存空間。

**v3.0 發展藍圖（規劃中）**　[閱讀 PDF](docs/Enterprise-AI-v3.0-Roadmap.pdf) · [下載 Word 與每週追蹤表](docs/Enterprise-AI-v3.0-Roadmap.docx)

[線上工作台](https://enterprise-ai-studio-tw.team-9505.chatgpt.site/) · [下載與教學](https://enterprise-ai-studio-tw.team-9505.chatgpt.site/guide.html) · [完整使用手冊](docs/USER-GUIDE.md) · [測試與發布](docs/OPERATIONS.md)

| 模式 | 如何開始 | 適合用途 |
| --- | --- | --- |
| 線上試用 | 點上方工作台 | 免安裝試算、CSV、週報與規則演練 |
| 單檔 HTML | 下載後在桌面瀏覽器開啟 | 離線展示相同功能 |
| 原始碼 | 完整解壓，開 web/index.html | 自行修改或離線使用 |
| Python 本機服務 | 在專案目錄執行 python3 server.py 或 Windows 的 py -3 server.py | SQLite 試產紀錄、選用本機模型 |

## 五分鐘體驗

1. 點「手機試產備料預警」。在投資頁改變每月處理量，觀察首年 ROI 和優先順序。案例的 600 筆為 100%，300 筆則為 0%。
2. 在資料頁載入示範或 [CSV](docs/inventory.csv)。確認現貨 600 扣除保留 100 和待驗 100 後，可用量為 400。
3. 在上版頁建立參數、引用可用量、將 lot 改為 600，點「A 建立 · B 驗收」。檢視延誤原因。驗收人欄位只用於演練。
4. 填下一步及追蹤日、儲存專案、匯出週會報表。若需帶走完整資料，使用「匯出備份」並在另一個環境匯入。

## 功能與邊界

需求訪談提供規則提示，三種規則 Agent 可試跑備料、良率與里程碑。兩個獨立模組負責產生及驗收範本。資料整合依賴使用者提供的簡化 CSV，沒有連入企業系統、實際生產線、LINE 或 Teams。此版本不會下載模型、呼叫雲端 LLM 或自動發出工單。

本機版可選用已安裝的 Ollama 做文字建議或兩模型分類比較。所有示範數據為假設。沒有多人帳號、共用資料庫或背景同步。託管平台可能處理一般網頁存取紀錄。請勿在展示站輸入企業機密。

## 安裝與驗證

推薦 Python 3.12，僅使用標準函式庫。本機服務網址為 http://127.0.0.1:8765/ 。模型安裝及離線設定見使用手冊。開發測試另需 Node.js 22。無需手機韌體或 GPU。

    python3 verify.py
    python3 publish.py

[版本紀錄](CHANGELOG.md) · [資料處理與回報](SECURITY.md) · [參與方式](CONTRIBUTING.md) · [雙腦與上版設計](docs/Lifecycle.md)

本專案提供公開試用及下載。尚未指定開源授權，請勿假設另有再散布或商業授權。

## 文件索引

- [產品需求書 PDF](docs/PRD-v0.5.pdf) 與 [可編輯 Word](docs/PRD-v0.5.docx) 描述產品目標和示範假設，文件版號獨立於軟體版號。
- [技術架構、CSV 格式、API 與驗收](docs/ARCHITECTURE.md)
- [三分鐘展示](docs/DEMO.md) 和 [開發構想](docs/Development-Prompt.md)
- [公開文件與下載中心](https://enterprise-ai-studio-tw.team-9505.chatgpt.site/guide.html)
