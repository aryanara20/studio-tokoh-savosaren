"""Bandingkan mulut studio dengan klip bicara di GLB pada detik yang sama: python tests/bicara_glb.py keluar.jpg id "teks" a.glb [b.glb]"""
import sys,io,base64,shutil,subprocess,time
from playwright.sync_api import sync_playwright
from PIL import Image, ImageDraw
srv=subprocess.Popen(['node','node_modules/vite/bin/vite.js','--port','4193','--strictPort'],stdout=subprocess.DEVNULL); time.sleep(3); L=[]; N=10
buka=lambda u:Image.open(io.BytesIO(base64.b64decode(u.split(',')[1]))).convert('RGB').crop((90,40,390,430)).resize((210,273))
try:
    with sync_playwright() as p:
        b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']); pg=b.new_page(); pg.set_default_timeout(180000); pg.on('pageerror',lambda e:L.append(str(e))); baris=[]
        pg.goto('http://localhost:4193/?uji'); pg.wait_for_function('window.studio'); d,F=pg.evaluate('''([id,teks,N])=>{const s=studio;s.rakitSaja(s.ambilTokoh(id));const J=s.susunBicara(teks);return [J.durasi,Array.from({length:N},(_,i)=>s.potret({teks,detik:J.durasi*(i+.5)/N,fokus:'wajah',sudut:-10,lebar:480,tinggiGambar:600}).toDataURL('image/jpeg',.92))]}''',[sys.argv[2],sys.argv[3],N]); baris.append([buka(u) for u in F])
        for f in sys.argv[4:]:
            shutil.copy(f,'tests/keluaran/uji.glb'); pg.goto('http://localhost:4193/tests/glb.html'); pg.wait_for_function('window.uji'); baris.append([buka(pg.evaluate('a=>uji.foto(...a)',['santai','bicara_uji',d*(i+.5)/N,-10,'wajah'])) for i in range(N)])
        s=Image.new('RGB',(210*N,273*len(baris))); [s.paste(im,(i*210,j*273)) for j,r in enumerate(baris) for i,im in enumerate(r)]; s.save(sys.argv[1],quality=90); print('galat',L); b.close()
finally: srv.terminate(); srv.wait()
