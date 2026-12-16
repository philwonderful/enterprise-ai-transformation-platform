"""Build an offline HTML with the simulation in an isolated document."""
import html,re
from pathlib import Path
root=Path(__file__).resolve().parent
def inline(name):
    def read(f):return (root/'web'/f).read_text(encoding='utf8')
    s=read(name).replace('<link rel="stylesheet" href="board.css">','<style>'+read('board.css')+'</style>')
    return re.sub(r'<script src="([a-z]+\.js)"></script>',lambda m:'<script>'+read(m[1])+'</script>',s)
factory=inline('factory.html').replace('href="index.html"','href="#" onclick="parent.document.getElementById(\'sim\').close();return false"')
board=inline('index.html').replace('href="factory.html"','href="#" onclick="document.getElementById(\'sim\').showModal();return false"')
doc='<dialog id="sim" style="width:100%;padding:0"><iframe title="試產與上版" style="display:block;width:100%;height:100%;border:0" srcdoc="'+html.escape(factory,quote=True)+'"></iframe></dialog>'
out=board.replace('</body>',doc+'</body>')
assert 'script src=' not in out and 'board.css' not in out
(root/'Enterprise-AI-v2.0.3.html').write_text(out,encoding='utf8')

# Seed a separate, browser-local training portfolio.
import json
cases=json.loads((root/'docs/Factory-Cases.json').read_text(encoding='utf8'))
assert len(cases)==12
lab=out.replace("key='enterpriseAI.v20'","key='factory.training.12'").replace('??localStorage.getItem("enterpriseAI.v05")','')
lab=lab.replace('function valid(a){','rows='+json.dumps(cases,ensure_ascii=False).replace('<',r'\u003c')+';\nfunction valid(a){')
lab=lab.replace('手機製造事業部','手機製造實作班').replace('從一個現場問題開始','製造業實作班｜12 筆模擬需求')
lab=lab.replace('按下分析會套用內建規則。專案儲存在此瀏覽器，不會同步給其他人。AI 模型需另啟動地端版。','從下方搜尋 F01，練習備料對帳與驗收。內建規則分析，資料只存此瀏覽器。')
lab=lab.replace("'tp1'","'factorytrain1'").replace("'tpr2'","'factorytrain2'")
assert 'factory.training.12' in lab
(root/'Factory-Lab.html').write_text(lab,encoding='utf8')
