"""Buka kembali berkas GLB dan potret klip-klipnya. Pakai: python3 tests/glb.py berkas.glb keluaran.jpg"""
import sys,io,base64,shutil,subprocess,time
from playwright.sync_api import sync_playwright
from PIL import Image, ImageDraw
shutil.copy(sys.argv[1],'tests/keluaran/uji.glb')
srv=subprocess.Popen(['node','node_modules/vite/bin/vite.js','--port','4198','--strictPort'],stdout=subprocess.DEVNULL); time.sleep(3)
A=[(None,None,0,12,'badan'),('santai','senang',.4,12,'badan'),('melambai','senang',.2,-10,'badan'),('jalan','datar',.3,35,'badan'),('lari','kaget',.3,50,'badan'),('duduk','senang',.5,25,'badan'),('menunjuk','percayaDiri',.5,10,'badan'),('berpikir','bingung',.5,12,'badan'),('kaget','kaget',.5,12,'badan'),('percayaDiri','percayaDiri',.5,12,'badan'),('siapKerja','senang',.5,12,'badan'),('tertawa','tertawa',.5,12,'badan'),('sedih','sedih',.5,12,'badan'),('santai','marah',.4,180,'badan'),('santai','mengantuk',.4,0,'wajah'),('santai','kaget',4.05,0,'wajah')]
try:
    with sync_playwright() as p:
        b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']); pg=b.new_page(); L=[]
        pg.on('pageerror',lambda e:L.append(str(e))); pg.on('console',lambda m:L.append(m.text) if m.type=='error' or(m.type=='warning' and 'GPU' not in m.text) else None)
        pg.goto('http://localhost:4198/tests/glb.html'); pg.wait_for_function('window.uji',timeout=60000); print(pg.evaluate('uji.klip'))
        s=Image.new('RGB',(480*8,1200))
        for i,a in enumerate(A):
            im=Image.open(io.BytesIO(base64.b64decode(pg.evaluate('a=>uji.foto(...a)',list(a)).split(',')[1]))); ImageDraw.Draw(im).text((10,10),f'{a[0]} + {a[1]}',fill='white'); s.paste(im,(i%8*480,i//8*600))
        s.save(sys.argv[2],quality=90); print('galat',L); b.close()
finally: srv.terminate(); srv.wait()
