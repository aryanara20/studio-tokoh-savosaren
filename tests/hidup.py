"""Potret saat animasi berjalan langsung. Pakai: python3 tests/hidup.py keluaran.jpg pose:ekspresi:sudut:angin:detik[:fokus] ... (UKURAN=440x560)"""
import sys, io, time, base64, subprocess, os
from playwright.sync_api import sync_playwright
from PIL import Image, ImageDraw
W,H=(int(v) for v in os.environ.get('UKURAN','440x560').split('x')); A=[(a.split(':')+['']*6)[:6] for a in sys.argv[2:]]
srv = subprocess.Popen(['node','node_modules/vite/bin/vite.js','preview','--port','4199','--strictPort'],stdout=subprocess.DEVNULL); time.sleep(2)
try:
    with sync_playwright() as p:
        b = p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
        pg = b.new_page(viewport={'width':700,'height':600}); L=[]; pg.on('pageerror',lambda e:L.append(str(e))); pg.goto('http://localhost:4199/?uji'); pg.wait_for_function('window.studio',timeout=120000); ims=[]
        for a in A:
            u = pg.evaluate('''([pose,eks,sd,angin,t,fokus,W,H])=>{const s=studio,P=s.panggung;s.pemutar.main=true;s.pemutar.angin=+angin||0;if(s.pemutar.pose!==pose)s.pilihPose(pose);if(eks&&s.pemutar.ekspresi!==eks)s.pilihEkspresi(eks);for(let i=0;i<Math.round(+t*60);i++)s.pemutar.perbarui(1/60);const k=P.kamera;P.r.setPixelRatio(1);P.r.setSize(W,H,false);k.aspect=W/H;k.updateProjectionMatrix();P.bidik(+sd,fokus||'badan');s.gambar(0);
              const c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');x.fillStyle='#6b4a35';x.fillRect(0,0,W,H);x.drawImage(P.r.domElement,0,0);return c.toDataURL('image/jpeg',.92)}''',a+[W,H])
            im=Image.open(io.BytesIO(base64.b64decode(u.split(',')[1]))); ImageDraw.Draw(im).text((8,8),' '.join(a),fill='white'); ims.append(im)
        n=min(6,len(ims)); s=Image.new('RGB',(W*n,H*-(-len(ims)//n)))
        for i,im in enumerate(ims): s.paste(im,((i%n)*W,(i//n)*H))
        s.save(sys.argv[1],quality=90); print(L); b.close()
finally: srv.terminate(); srv.wait()
