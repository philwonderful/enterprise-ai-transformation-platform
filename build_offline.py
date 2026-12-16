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
(root/'Enterprise-AI-v2.0.1.html').write_text(out,encoding='utf8')
