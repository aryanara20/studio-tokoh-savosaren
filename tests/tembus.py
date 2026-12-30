"""Ukur tembus tas, tali, pita, dan hijab di semua pose (diam, saat bergerak, dan transisi)."""
import subprocess, time, json, sys
from playwright.sync_api import sync_playwright
srv = subprocess.Popen(['node','node_modules/vite/bin/vite.js','preview','--port','4199','--strictPort'],stdout=subprocess.DEVNULL); time.sleep(2)
try:
    with sync_playwright() as p:
        b = p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
        pg=b.new_page(); logs=[]; pg.on('pageerror',lambda e:logs.append(str(e))); pg.on('console',lambda m:logs.append(m.text) if m.type=='error' else None)
        pg.goto('http://localhost:4199/?uji'); pg.wait_for_function('window.studio',timeout=120000)
        for sisi,letak in ([('kiri','dada'),('kanan','kerudung')] if len(sys.argv)<2 else [('kiri','dada')]):
            r=pg.evaluate('''([sisi,letak])=>{const s=studio,t=s.tokoh,K=structuredClone(t.resep.kostum);K.tas.sisi=sisi;K.pita.letak=letak;K.tas.aktif=K.pita.aktif=true;t.aksesori.atur(K);const o={};
              for(const id of Object.keys(s.POSE)){const m={tas:0,tali:0,pita:0,hijab:0,oleh:''};const u=()=>{const q=t.aksesori.periksa(),h=t.kain.periksa().tembus_mm;for(const k of['tas','tali','pita'])if(q[k]>m[k]){m[k]=q[k];m['oleh_'+k]=q[k+'_oleh']}m.hijab=Math.max(m.hijab,h)};
                s.pemutar.waktu=.35;s.pilihPose(id,true);u();const diam=[m.tas,m.tali,m.pita,m.hijab].join('/');s.pemutar.main=true;for(let i=0;i<72;i++){s.pemutar.perbarui(1/60);if(i%12==11)u()}o[id]=diam+'  gerak '+[m.tas,m.tali,m.pita,m.hijab].join('/')+'  '+[m.oleh_tas,m.oleh_tali,m.oleh_pita].join(',')}return o}''',[sisi,letak])
            print(sisi,letak); [print('  ',k,v) for k,v in r.items()]
        print('galat',logs); b.close()
finally: srv.terminate(); srv.wait()
