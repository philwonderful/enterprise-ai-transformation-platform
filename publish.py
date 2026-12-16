"""Package a clean static site, offline HTML and a source archive."""
from pathlib import Path
import shutil, subprocess, sys, zipfile, hashlib
root=Path(__file__).resolve().parent
dest=root/'public'
dest.mkdir(exist_ok=True)
subprocess.run([sys.executable,str(root/'build_offline.py')],check=True)
names=['Enterprise-AI-v2.0.1.html','Enterprise-AI-Project-v2.0.1.zip']
shutil.copy(root/names[0],dest)
files=['README.md','Start.bat','Start.command','server.py','build_offline.py','verify.py','publish.py','.gitignore','.github/workflows/check.yml','CHANGELOG.md','SECURITY.md','CONTRIBUTING.md','docs/Lifecycle.md','docs/inventory.csv','docs/OPERATIONS.md','docs/USER-GUIDE.md',names[0]]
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
(dest/'SHA256SUMS.txt').write_text(''.join(hashlib.sha256((dest/x).read_bytes()).hexdigest()+'  '+x+'\n' for x in names),encoding='utf8')
# Serve raw download bytes without the host's HTML page transformations.
(dest/names[0]).replace(dest/(names[0]+'.bin'))
page=dest/'guide.html'
page.write_text(page.read_text(encoding='utf8').replace('href="'+names[0]+'" download','href="'+names[0]+'.bin" download="'+names[0]+'"'),encoding='utf8')
