"""Uji lewat tombol sungguhan: kustomisasi, Atur Sendi, simpan, muat ulang, unduh, buka resep lama."""
import subprocess, time, json, os
from playwright.sync_api import sync_playwright
srv = subprocess.Popen(['node','node_modules/vite/bin/vite.js','preview','--port','4199','--strictPort'],stdout=subprocess.DEVNULL); time.sleep(2)
SIDIK='''()=>{const s=studio,t=s.tokoh;s.pemutar.main=false;s.pemutar.waktu=.5;s.pemutar.perbarui(0);t.kain.tenang();const r=(o)=>o.toArray().map(v=>+v.toFixed(4));const o={pose:s.pemutar.pose,geser:s.pemutar.geser,tulang:t.rig.daftar.map(b=>r(b.quaternion)),pinggul:r(t.rig.tulang.pinggul.position)};for(const n of['tas_selempang','pita']){const g=t.akar.getObjectByName(n);o[n]=[g.visible,r(g.position),r(g.quaternion),g.children[0].material.color.getHexString()]}o.resep=JSON.stringify({...s.resep(),geser:0});return o}'''
try:
    with sync_playwright() as p:
        b = p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
        logs=[]; cx=b.new_context(viewport={'width':1366,'height':820},accept_downloads=True); pg=cx.new_page()
        pg.on('console',lambda m:logs.append(m.text) if m.type=='error' or(m.type=='warning' and 'GPU stall' not in m.text) else None); pg.on('pageerror',lambda e:logs.append('PAGEERROR '+str(e)))
        siap=lambda:pg.wait_for_function('window.studio',timeout=120000)
        pg.goto('http://localhost:4199/?uji'); siap()
        tab=lambda n:pg.click(f'[data-tab={n}]')
        geser=lambda id,v:pg.evaluate('([i,v])=>{const e=document.getElementById(i);e.value=v;e.dispatchEvent(new Event("input"));e.dispatchEvent(new Event("change"))}',[id,v])
        for t in ['Tubuh','Wajah','Rambut','Baju','Aksesori']:
            tab(t); n=pg.evaluate('''()=>{let n=0;for(let i=0;i<document.querySelectorAll('#isi input').length;i++){const e=document.querySelectorAll('#isi input')[i];if(e.type==='range'){e.value=+e.max;e.dispatchEvent(new Event('input'));e.dispatchEvent(new Event('change'));n++}else if(e.type==='color'){e.value='#336699';e.dispatchEvent(new Event('input'));e.dispatchEvent(new Event('change'));n++}else if(e.type==='checkbox'){e.click();e.click();n++}}return n}'''); print(t,n,'kendali jalan')
            if t=='Tubuh': pg.evaluate("studio.pilihPose('santai',true)"); print('  tubuh maks, tembus:',pg.evaluate('({...studio.tokoh.aksesori.periksa(),hijab:studio.tokoh.kain.periksa().tembus_mm})'))
            pg.click('#kembalikan')
        print('kembali resmi:',pg.evaluate("(()=>{const r=studio.resep();return [r.tubuh.tinggi,r.wajah.kulit,r.rambut.warna,r.kostum.tas.warna]})()"))
        tab('Aksesori'); pg.select_option('#f-kostum-tas-sisi','kanan'); pg.select_option('#f-kostum-pita-letak','kerudung'); geser('f-kostum-tas-warna','#34527d')
        pg.uncheck('#f-kostum-pita-aktif'); print('pita mati:',pg.evaluate("studio.tokoh.akar.getObjectByName('pita').visible")); pg.check('#f-kostum-pita-aktif')
        pg.click('#strip-pose [data-id=siapKerja]'); tab('Sendi')
        for sd,i,v in [('kepala',1,30),('lengan_atas_kiri',0,-60),('lengan_bawah_kanan',0,60),('paha_kiri',0,-40),('betis_kiri',0,50)]: pg.select_option('#pilih-sendi',sd); geser(f'sendi-{i}',v)
        pg.fill('#nama-pose','Angkat galon'); pg.click('.simpan-pose button'); pg.select_option('#pilih-sendi','torso'); geser('sendi-2',10)
        print('status:',pg.inner_text('#info')); pg.click('#simpan'); print('status:',pg.inner_text('#info'))
        a=pg.evaluate(SIDIK); pg.screenshot(path='tests/keluaran/panel.png')
        with pg.expect_download() as d: pg.click('#unduh')
        d.value.save_as('tests/keluaran/unduh.json')
        pg.reload(); siap(); c=pg.evaluate(SIDIK); print('MUAT ULANG SAMA:',a==c, [k for k in a if a[k]!=c[k]])
        # resep lama: v1 (ada warnaCiput, tanpa tas/pita) dan v2
        v2=json.load(open('src/data/tokoh/bu-ratmi.json')); [v2['kostum'].pop(k) for k in('tas','pita')]; v2.pop('poseKustom'); v2['versi']=2
        v1=json.loads(json.dumps(v2)); v1['versi']=1; v1.pop('riwayat'); v1['rambut']['warnaCiput']='#8a5a3c'
        for n,o in [('v1',v1),('v2',v2)]:
            f=f'tests/keluaran/{n}.json'; json.dump(o,open(f,'w')); pg.set_input_files('#pilih-berkas',f); pg.wait_for_function("document.querySelector('#info').textContent.startsWith('Dibuka')",timeout=60000)
            print(n,pg.inner_text('#info'),'| tas,pita tampak:',pg.evaluate("[studio.tokoh.akar.getObjectByName('tas_selempang').visible,studio.tokoh.akar.getObjectByName('pita').visible]"))
        pg.set_input_files('#pilih-berkas','tests/keluaran/unduh.json'); pg.wait_for_function("document.querySelector('#info').textContent==='Resep dibuka'",timeout=60000); e=pg.evaluate(SIDIK); print('BUKA UNDUHAN SAMA:',a==e,[k for k in a if a[k]!=e[k]])
        open('tests/keluaran/rusak.json','w').write('{oops'); pg.set_input_files('#pilih-berkas','tests/keluaran/rusak.json'); pg.wait_for_timeout(300); print('rusak:',pg.inner_text('#info'))
        h=b.new_context(viewport={'width':390,'height':760},device_scale_factor=2,has_touch=True).new_page(); h.on('pageerror',lambda e:logs.append('HP '+str(e))); h.goto('http://localhost:4199/'); h.wait_for_selector('#muat.usai',state='attached',timeout=120000); h.click('#ubah'); h.wait_for_timeout(2500); h.screenshot(path='tests/keluaran/hp.png'); print('lebar hp',h.evaluate('document.documentElement.scrollWidth'))
        print('galat konsol:',logs); b.close()
finally: srv.terminate(); srv.wait()
