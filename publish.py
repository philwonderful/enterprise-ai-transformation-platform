"""Package a clean static site, offline HTML and a source archive."""
from pathlib import Path
import shutil, subprocess, sys, zipfile, hashlib
root=Path(__file__).resolve().parent
dest=root/'public'
dest.mkdir(exist_ok=True)
subprocess.run([sys.executable,str(root/'build_offline.py')],check=True)
names=['Enterprise-AI-v2.0.3.html','Enterprise-AI-Project-v2.0.3.zip']
shutil.copy(root/names[0],dest)
files=['README.md','Start.bat','Start.command','server.py','build_offline.py','verify.py','publish.py','.gitignore','.github/workflows/check.yml','CHANGELOG.md','SECURITY.md','CONTRIBUTING.md','docs/Lifecycle.md','docs/inventory.csv','docs/OPERATIONS.md','docs/USER-GUIDE.md','docs/ARCHITECTURE.md','docs/DEMO.md','docs/Development-Prompt.md','docs/PRD-v0.5.pdf','docs/PRD-v0.5.docx',names[0]]
training=['docs/Factory-Guide.pdf','docs/Factory-Guide.docx','docs/Factory-Cases.json','docs/Factory-Requests.xlsx','docs/inventory.csv','Factory-Lab.html']
files.extend(n for n in training if n not in files)
shutil.copy(root/'Factory-Lab.html',dest)
with zipfile.ZipFile(dest/'Factory-Toolkit.zip','w',zipfile.ZIP_DEFLATED) as z:
    for n in training:z.write(root/n,Path(n).name)
for pattern in ['web/*.html','web/*.css','web/*.js','tests/*.js']:
    files.extend(str(x.relative_to(root).as_posix()) for x in sorted(root.glob(pattern)))
with zipfile.ZipFile(dest/names[1],'w',zipfile.ZIP_DEFLATED) as z:
    for n in files:z.write(root/n,'enterprise-ai/'+n)
for n in files:
    if n.startswith('web/'):shutil.copy(root/n,dest)
for n in ['guide.html','index.html']:
    f=dest/n
    s=f.read_text(encoding='utf8')
    if n=='index.html':
        s=s.replace('<nav>','<nav><a href="guide.html">教學與下載 ↓</a>').replace('<div id="msg"','<p class="notice">公開試用　·　資料僅存在此瀏覽器，請使用模擬資料。 <a href="guide.html">操作說明與離線版</a></p><div id="msg"')
        s=s.replace('<button id="ask"','<button disabled id="ask"').replace('<button type="button" id="race"','<button type="button" id="race"')
        s=s.replace('送出問題給本機模型','本機安裝版限定').replace('06　模型實驗與成本調度','06　模型實驗與成本調度（限本機安裝）')
    else:
        s=s.replace('<!--downloads-->',' '.join('<a class="cta" href="'+x+'" download>'+label+' ↓</a>' for x,label in zip(names,['單檔 HTML','完整 ZIP']))+'<p><a style="color:white" href="SHA256SUMS.txt">SHA-256 校驗碼</a></p>')
    f.write_text(s,encoding='utf8')
# Serve raw download bytes without the host's HTML page transformations.
(dest/names[0]).replace(dest/(names[0]+'.bin'))
page=dest/'guide.html'
page.write_text(page.read_text(encoding='utf8').replace('href="'+names[0]+'" download','href="'+names[0]+'.bin" download="'+names[0]+'"'),encoding='utf8')
from html import escape
import re
def manual(text):
    # Minimal renderer for the project's fixed Markdown subset.
    out=[]
    for raw in text.splitlines():
        line=escape(raw)
        line=re.sub(r'\[([^\]]+)\]\(([a-zA-Z0-9./:_#?=&-]+)\)',lambda m:'<a href="'+(m[2] if m[2].startswith('https://') else ('manual-'+Path(m[2]).stem.lower()+'.html' if m[2].endswith('.md') else Path(m[2]).name))+'">'+m[1]+'</a>',line)
        line=re.sub(r'\*\*([^*]+)\*\*',r'<strong>\1</strong>',line)
        line=re.sub(r'`([^`]+)`',r'<code>\1</code>',line)
        if line.startswith('#'):
            out.append('<h2>'+line.lstrip('# ')+'</h2>')
        elif line.startswith('    '):
            out.append('<pre>'+line.strip()+'</pre>')
        elif line.startswith('|'):
            if not re.fullmatch(r'[| :\-]+',line):
                out.append('<div class="table">'+' '.join('<span>'+field.strip()+'</span>' for field in line.strip('|').split('|'))+'</div>')
        elif line.strip():
            out.append('<p>'+line+'</p>')
    return ''.join(out)

names.append('Enterprise-AI-Docs-v2.0.3.zip')
documents=[n for n in files if n.startswith('docs/') or n.endswith('.md')]
with zipfile.ZipFile(dest/names[-1],'w',zipfile.ZIP_DEFLATED) as z:
    for name in documents:z.write(root/name,'enterprise-ai/'+name)
links=[]
titles={'USER-GUIDE':'操作與安裝','ARCHITECTURE':'架構與資料','DEMO':'三分鐘示範','OPERATIONS':'建置與發布','Lifecycle':'上版流程','SECURITY':'資料保護','CHANGELOG':'更新紀錄','CONTRIBUTING':'參與開發','Development-Prompt':'設計構想','README':'專案概覽'}
for name in documents:
    f=root/name
    if f.suffix=='.md':
        title=titles[f.stem]
        target='manual-'+f.stem.lower()+'.html'
        content=manual(f.read_text(encoding='utf8'))
        (dest/target).write_text('<!doctype html><html lang="zh-Hant"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+title+'</title><style>body{max-width:860px;margin:auto;padding:24px;font:16px/1.8 system-ui;color:#202742}body{overflow-wrap:anywhere}pre{white-space:pre-wrap;margin:0;padding:8px 12px;background:#edf1fa}h2{font-size:21px;margin:28px 0 6px}.table{display:flex;border-bottom:1px solid #dee3ec}.table span{flex:1;padding:8px;min-width:0}.table span:first-child{font-weight:bold;color:#4134a5}a{color:#4438bb}</style><a href="guide.html">← 教學與下載</a><h1>'+title+'</h1>'+content+'</html>',encoding='utf8')
        links.append('<a href="'+target+'">'+title+'</a>')
    else:
        shutil.copy(f,dest)
toc='<article><h2>文件中心</h2><p><a download href="'+names[-1]+'">全部文件 ZIP ↓</a>　<a href="PRD-v0.5.pdf">18 頁 PRD</a>　<a download href="PRD-v0.5.docx">Word 版</a>　<a download href="inventory.csv">CSV 範例</a></p><p>'+'　 ·　'.join(links)+'</p><small>產品規劃含未上線功能。請以本版使用手冊為準。</small></article>'
training_section='<article><h2>手機工廠實作班</h2><p>從 F01 試產備料開始，換角色驗收良率和交期。12 筆模擬需求與原工作台分開儲存。</p><p><a href="Factory-Lab.html">開啟製造業實作班</a>　<a href="Factory-Guide.pdf">角色操作手冊</a>　<a download href="Factory-Requests.xlsx">需求 Excel ↓</a>　<a download href="Factory-Toolkit.zip">離線練習包 ↓</a></p></article>'
page.write_text(page.read_text(encoding='utf8').replace('</header>','</header>'+training_section+toc),encoding='utf8')
(dest/'SHA256SUMS.txt').write_text(''.join(hashlib.sha256((root/x if x==names[0] else dest/x).read_bytes()).hexdigest()+'  '+x+'\n' for x in names),encoding='utf8')
