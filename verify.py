import os,tempfile,subprocess,sys,zipfile
from pathlib import Path
root=Path(__file__).resolve().parent
os.chdir(root)
for f in (root/'web').glob('*.js'):subprocess.run(['node','--check',str(f)],check=True)
subprocess.run(['node','tests/check.js'],check=True)
with tempfile.TemporaryDirectory() as t:
    os.environ['TWINPILOT_DB']=str(Path(t)/'test.db')
    import server
    server.init()
    row=dict(kind='material',version='1.1',config={'units':1000},created='test',summary='ok')
    server.save(row)
    if server.recent()!=[row]:sys.exit('SQLite error')
    print('SQLite insert/read passed')
    subprocess.run(['node','tests/score.js'],check=True)
    from unittest.mock import patch
    with patch('http.client.HTTPConnection') as http:
        resp=http.return_value.getresponse.return_value
        resp.status=200
        resp.read.return_value=b'{"response":"ok"}'
        assert server.advice(dict(model='local:1',question='test'))=={'answer':'ok'}
        http.assert_called_once_with('127.0.0.1',11434,timeout=90)
    print('Mock model check passed')
    import threading,http.client,json
    with server.ThreadingHTTPServer(('127.0.0.1',0),server.Local) as app:
        threading.Thread(target=app.serve_forever,daemon=True).start()
        try:
            client=http.client.HTTPConnection('127.0.0.1',app.server_port,timeout=4)
            for path in ['/','/portal.js','/factory.html','/api/runs']:
                client.request('GET',path)
                res=client.getresponse()
                assert res.status==200 and res.read()
            client.request('POST','/api/runs',json.dumps(row),{'Content-Type':'application/json','Origin':'http://127.0.0.1:'+str(app.server_port)})
            assert client.getresponse().status==200 and len(server.recent())==2
            client.close()
        finally:
            app.shutdown()
    print('Local API passed')
    subprocess.run(['node','tests/portal.js'],check=True)
subprocess.run(['node','tests/models.js'],check=True)
