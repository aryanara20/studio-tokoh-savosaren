"""Lembar bentuk mulut: python tests/mulut.py keluar.jpg id[,id] [teks dialog]. Tanpa teks: semua viseme. Dengan teks: bingkai tiap 1/12 bagian."""
import sys, io, base64, subprocess, time
from playwright.sync_api import sync_playwright
from PIL import Image, ImageDraw
srv=subprocess.Popen(['node','node_modules/vite/bin/vite.js','preview','--port','4194','--strictPort'],stdout=subprocess.DEVNULL); time.sleep(2); logs=[]
try:
    with sync_playwright() as p:
        b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']); pg=b.new_page(); pg.set_default_timeout(180000)
        pg.on('console',lambda m:logs.append(m.text) if m.type=='error' else None); pg.on('pageerror',lambda e:logs.append(str(e)))
        pg.goto('http://localhost:4194/?uji'); pg.wait_for_function('window.studio'); ims=[]; teks=sys.argv[3] if len(sys.argv)>3 else ''; fokus=sys.argv[4] if len(sys.argv)>4 else ('wajah' if teks else 'mulut')
        for id in sys.argv[2].split(','):
            for n,u in pg.evaluate('''([id,teks,fokus])=>{const s=studio;s.rakitSaja(s.ambilTokoh(id));const o=[],u=(q)=>s.potret({fokus,sudut:-12,lebar:300,tinggiGambar:260,...q}).toDataURL('image/jpeg',.9);if(teks){const J=s.susunBicara(teks);for(let i=0;i<16;i++){const t=J.durasi*(i+.5)/16,k=J.kata.find(k=>t>=k.a&&t<k.b);o.push([t.toFixed(2)+' '+(k?k.kata:'-'),u({teks,detik:t})])}}else for(const v of Object.keys(s.VISEME))o.push([v,u({viseme:v,ekspresi:'datar'})]);return o}''',[id,teks,fokus]):
                im=Image.open(io.BytesIO(base64.b64decode(u.split(',')[1]))); ImageDraw.Draw(im).text((8,6),n,fill='#fff'); ims.append(im)
        N=8 if teks else 6; W,H=ims[0].size; s=Image.new('RGB',(W*N,H*-(-len(ims)//N))); [s.paste(im,((i%N)*W,(i//N)*H)) for i,im in enumerate(ims)]; s.save(sys.argv[1],quality=90); print('galat',logs); b.close()
finally: srv.terminate(); srv.wait()
