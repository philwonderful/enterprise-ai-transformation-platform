"""TwinPilot local-only server. Python 3.9+ standard library."""
from pathlib import Path
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from urllib.parse import urlsplit
import json, sqlite3, webbrowser, os, threading, contextlib

BASE=Path(__file__).resolve().parent
def advice(data):
    import http.client,re
    model,q=data['model'],data['question']
    if not re.fullmatch(r'[a-zA-Z0-9_.:/-]{1,120}',model) or 'cloud' in model.lower() or not isinstance(q,str) or not 0<len(q)<=1500:
        raise ValueError()
    client=http.client.HTTPConnection('127.0.0.1',11434,timeout=90)
    try:
        body=json.dumps(dict(model=model,stream=False,system='只輸出一個數字，判斷此訊息是否有異常或待追蹤事項。1 表示有，0 表示無。' if data.get('classify') else '以繁體中文回答。提出三個流程釐清問題、一項非 AI 解法、資料缺口和反證實驗。不要假設已有實測。',prompt=q))
        client.request('POST','/api/generate',body,{'Content-Type':'application/json'})
        r=client.getresponse()
        if r.status==200:return {'answer':json.loads(r.read())['response']}
    except (OSError,http.client.HTTPException,ValueError,KeyError):
        pass
    finally:
        client.close()
    return {'answer':None}
DB=Path(os.environ.get('TWINPILOT_DB',str(BASE/'twinpilot.sqlite3')))
@contextlib.contextmanager
def database():
    with contextlib.closing(sqlite3.connect(DB)) as con:
        con.execute('PRAGMA foreign_keys=ON')
        with con:
            yield con
def init():
    with database() as c:
        c.executescript("""CREATE TABLE IF NOT EXISTS agents(
        id INTEGER PRIMARY KEY, kind TEXT NOT NULL, version TEXT NOT NULL, UNIQUE(kind,version));
        CREATE TABLE IF NOT EXISTS runs(id INTEGER PRIMARY KEY, agent_id INTEGER NOT NULL REFERENCES agents(id),
        created TEXT NOT NULL, config TEXT NOT NULL, summary TEXT NOT NULL);
        CREATE INDEX IF NOT EXISTS history ON runs(agent_id,created);""")
def save(r):
    if r['kind'] not in ('material','yield','schedule') or r['version']!='1.1' or not isinstance(r['config'],dict):
        raise ValueError()
    with database() as c:
        key=(r['kind'],r['version'])
        c.execute('INSERT OR IGNORE INTO agents(kind,version) VALUES(?,?)',key)
        aid=c.execute('SELECT id FROM agents WHERE kind=? AND version=?',key).fetchone()[0]
        c.execute('INSERT INTO runs(agent_id,created,config,summary) VALUES(?,?,?,?)',(aid,r['created'],json.dumps(r['config']),r['summary']))
def recent():
    with database() as c:
        return [dict(kind=k,version=v,created=d,config=json.loads(p),summary=s) for k,v,d,p,s in c.execute('SELECT a.kind,a.version,r.created,r.config,r.summary FROM runs r JOIN agents a ON a.id=r.agent_id ORDER BY r.id DESC LIMIT 30')]
class Local(SimpleHTTPRequestHandler):
    def __init__(self,*args,**kwargs):
        super().__init__(*args,directory=str(BASE/'web'),**kwargs)
    def reply(self,data):
        out=json.dumps(data).encode()
        self.send_response(200)
        self.send_header('Content-Type','application/json')
        self.send_header('Cache-Control','no-store')
        self.send_header('Content-Length',str(len(out)))
        self.end_headers()
        self.wfile.write(out)
    def do_GET(self):
        if self.headers.get('Host')!='127.0.0.1:'+str(self.server.server_port):return self.send_error(403)
        if urlsplit(self.path).path=='/api/runs':return self.reply(recent())
        super().do_GET()
    def do_POST(self):
        target='127.0.0.1:'+str(self.server.server_port)
        if self.headers.get('Host')!=target or self.headers.get('Origin')!='http://'+target or self.path not in ('/api/runs','/api/advice') or self.headers.get_content_type()!='application/json':return self.send_error(403)
        try:
            n=int(self.headers.get('Content-Length',0))
            if not 0<n<16000:raise ValueError()
            data=json.loads(self.rfile.read(n))
            if self.path=='/api/advice':return self.reply(advice(data))
            save(data)
        except (TypeError,KeyError,ValueError,sqlite3.Error):return self.send_error(400)
        self.reply({'saved':True})
if __name__=='__main__':
    init()
    with ThreadingHTTPServer(('127.0.0.1',int(os.getenv('PORT','8765'))),Local) as app:
        url='http://127.0.0.1:'+str(app.server_port)
        print(url,flush=True)
        if not os.getenv('NO_BROWSER'): threading.Timer(.4,webbrowser.open,args=(url,)).start()
        try:app.serve_forever()
        except KeyboardInterrupt:pass
