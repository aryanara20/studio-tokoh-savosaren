"""Ukur siku/lengan atas yang menyembul dari hijab: diam, bergerak, transisi, dan saat berangin."""
import subprocess, time, sys
from playwright.sync_api import sync_playwright
srv=subprocess.Popen(['node','node_modules/vite/bin/vite.js','preview','--port','4199','--strictPort'],stdout=subprocess.DEVNULL); time.sleep(2)
try:
    with sync_playwright() as p:
        b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']); pg=b.new_page(); L=[]
        pg.on('pageerror',lambda e:L.append(str(e))); pg.goto('http://localhost:4199/?uji'); pg.wait_for_function('window.studio',timeout=120000)
        r=pg.evaluate('''()=>{const s=studio,t=()=>s.tokoh.kain.lengan().join('mm/'),o={};s.pemutar.main=true;for(const id of Object.keys(s.POSE)){s.pemutar.angin=0.5;s.pemutar.waktu=.35;s.pilihPose(id,true);const d=t();let g=[0,0],a=[0,0];const m=(x)=>{const q=s.tokoh.kain.lengan();if(q[0]>x[0]){x[0]=q[0];x[1]=q[1]}};for(let i=0;i<60;i++){s.pemutar.perbarui(1/60);if(i%15==14)m(g)}s.pemutar.angin=5;for(let i=0;i<120;i++){s.pemutar.perbarui(1/60);if(i%20==19)m(a)}o[id]='diam '+d+'  gerak '+g.join('mm/')+'  angin '+a.join('mm/')}return o}''')
        for k,v in r.items(): print(k,v)
        print(pg.evaluate('studio.tokoh.kain.ukurBiaya()'),L); b.close()
finally: srv.terminate(); srv.wait()
