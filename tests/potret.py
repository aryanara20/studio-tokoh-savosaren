"""Potret tokoh di browser sungguhan. Pakai: python3 tests/potret.py keluaran.jpg pose:ekspresi:sudut:fokus:waktu ..."""
import sys, io, time, subprocess
from playwright.sync_api import sync_playwright
from PIL import Image, ImageDraw
out, shots = sys.argv[1], [ (a.split(':')+['']*5)[:5] for a in sys.argv[2:] ]
import os
W,H = (int(v) for v in os.environ.get('UKURAN','520x640').split('x'))
srv = subprocess.Popen(['node','node_modules/vite/bin/vite.js','preview','--port','4199','--strictPort'],stdout=subprocess.DEVNULL); time.sleep(2)
try:
    with sync_playwright() as p:
        b = p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
        pg = b.new_page(viewport={'width':1000,'height':900}); logs=[]
        pg.on('console',lambda m:logs.append(m.type+': '+m.text) if m.type=='error' or m.type=='info' else None); pg.on('pageerror',lambda e:logs.append('PAGEERROR '+str(e)))
        pg.goto('http://localhost:4199/?uji'); 
        try: pg.wait_for_function('window.studio',timeout=120000)
        except Exception as e: print(e)
        print(pg.evaluate('({rakit:studio.lama|0,segitiga:studio.tokoh.segitiga})'), [l for l in logs if not l.startswith('info')])
        ims=[]; print(pg.evaluate('studio.tokoh.kain.ukurBiaya()'))
        for pose,eks,sudut,fokus,t in shots:
            url = pg.evaluate('''([pose,eks,sudut,fokus,t,W,H])=>{const s=studio,P=s.panggung;s.pemutar.waktu=+t||0;s.pilihPose(pose,true);s.pilihEkspresi(eks||'senang',true);s.pemutar.main=true;
              const k=P.kamera;P.r.setPixelRatio(1);P.r.setSize(W,H,false);k.aspect=W/H;k.updateProjectionMatrix();const [sd,el]=String(sudut||-14).split('/');P.bidik(+sd,fokus||'badan',el===undefined?4:+el);s.gambar(0);
              const c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');x.fillStyle='#6b4a35';x.fillRect(0,0,W,H);x.drawImage(P.r.domElement,0,0);return c.toDataURL('image/jpeg',.92)}''',[pose,eks,sudut,fokus,t,W,H])
            import base64; im=Image.open(io.BytesIO(base64.b64decode(url.split(',')[1]))); ImageDraw.Draw(im).text((12,10),f'{pose}, {eks}, {sudut or -14} derajat',fill='white'); ims.append(im)
        n=min(4,len(ims)); r=-(-len(ims)//n); s=Image.new('RGB',(W*n,H*r))
        for i,im in enumerate(ims): s.paste(im,((i%n)*W,(i//n)*H))
        s.save(out,quality=90); b.close()
finally: srv.terminate(); srv.wait()
