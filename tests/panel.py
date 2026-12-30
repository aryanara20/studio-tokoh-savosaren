"""Uji panel: tab Mimik, sendi jari, pilihan baru, dialog ekspor GLB, warna kulit langsung ke kerutan, tampilan HP."""
import subprocess, time, json
from playwright.sync_api import sync_playwright
srv = subprocess.Popen(['node','node_modules/vite/bin/vite.js','preview','--port','4197','--strictPort'],stdout=subprocess.DEVNULL); time.sleep(2)
try:
    with sync_playwright() as p:
        b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']); logs=[]
        pg=b.new_context(viewport={'width':1366,'height':820},accept_downloads=True).new_page(); pg.set_default_timeout(90000)
        pg.on('console',lambda m:logs.append(m.text) if m.type=='error' or(m.type=='warning' and 'GPU stall' not in m.text) else None); pg.on('pageerror',lambda e:logs.append('PAGEERROR '+str(e)))
        pg.goto('http://localhost:4197/?uji'); pg.wait_for_function('window.studio')
        geser=lambda id,v:pg.evaluate('([i,v])=>{const e=document.getElementById(i);e.value=v;e.dispatchEvent(new Event("input"));e.dispatchEvent(new Event("change"))}',[id,v])
        pg.click('[data-tab=Wajah]'); geser('f-wajah-kerutan','0.8'); pg.wait_for_timeout(1500); K='''()=>{const o={};studio.tokoh.akar.traverse(m=>{if(m.material?.name==='kerutan')o.k=m.material.color.getHexString()});return o.k}'''; lama=pg.evaluate(K); geser('f-wajah-kulit','#000000'); geser('f-wajah-kulit','#7a4a30'); print('kerut ikut kulit:',lama,'->',pg.evaluate(K))
        pg.select_option('#f-wajah-mata-bentuk','sipit'); pg.click('[data-tab=Rambut]'); pg.select_option('#f-rambut-gaya','kuncir-dua'); pg.wait_for_timeout(1500); print('warna rambut:',pg.evaluate("studio.resep().rambut.warna")); geser('f-rambut-warna','#2b1b14')
        pg.click('[data-tab=Aksesori]'); pg.select_option('#f-kostum-telinga-jenis','headphone'); pg.select_option('#f-kostum-pergelangan-jenis','jam-tangan'); pg.select_option('#f-tangan-kanan','damai'); pg.wait_for_timeout(800)
        pg.click('[data-tab=Mimik]'); ids=pg.evaluate("[...document.querySelectorAll('#isi input[type=range]')].map(e=>e.id)"); print(len(ids),'otot'); geser(ids[0],1); pg.fill('#nama-ekspresi','Alis Terangkat'); pg.click('#isi .simpan-pose button'); pg.wait_for_timeout(4000); pg.screenshot(path='tests/keluaran/p-mimik.png')
        print('ekspresi tersimpan:',pg.evaluate("[studio.resep().ekspresi,studio.resep().ekspresiKustom]"))
        pg.click('[data-tab=Sendi]'); print('kelompok sendi:',pg.evaluate("[...document.querySelectorAll('#pilih-sendi optgroup')].map(g=>g.label+' '+g.children.length)"))
        pg.click('#simpan'); pg.reload(); pg.wait_for_function('window.studio'); print('sesudah muat ulang:',pg.evaluate("[studio.resep().ekspresi,studio.resep().ekspresiKustom.length,studio.resep().kostum.telinga.jenis,studio.resep().tangan.kanan]"))
        pg.click('#unduh-glb'); pg.select_option('#glb-mode','game')
        with pg.expect_download(timeout=300000) as d: pg.click('#glb-mulai')
        print('unduhan:',d.value.suggested_filename); pg.wait_for_timeout(400); pg.screenshot(path='tests/keluaran/p-glb.png')
        h=b.new_context(viewport={'width':390,'height':760},device_scale_factor=2,has_touch=True).new_page(); h.on('pageerror',lambda e:logs.append('HP '+str(e))); h.goto('http://localhost:4197/'); h.wait_for_selector('#muat.usai',state='attached',timeout=120000); h.click('#ubah'); h.click('[data-tab=Mimik]'); h.wait_for_timeout(1500); h.screenshot(path='tests/keluaran/p-hp.png'); print('lebar hp',h.evaluate('document.documentElement.scrollWidth')); print('galat konsol:',logs); b.close()
finally: srv.terminate(); srv.wait()
