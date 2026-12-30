"""Uji tab Bicara: putar tanpa suara, sorot kata, rekaman suara (dibuat di sini), simpan dan muat ulang, jadwal JSON, naskah, HP."""
import subprocess,time,json,wave,math,struct
from playwright.sync_api import sync_playwright
def buat(f): # tiga bagian bersuara: 0.5-1.4, 2.0-3.5, 4.2-5.0
    w=wave.open(f,'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(16000); w.writeframes(b''.join(struct.pack('<h',int(12000*math.sin(i*.09)) if any(a<=i/16000<b for a,b in[(.5,1.4),(2,3.5),(4.2,5)]) else 0) for i in range(16000*6))); w.close()
buat('tests/keluaran/suara.wav'); srv=subprocess.Popen(['node','node_modules/vite/bin/vite.js','preview','--port','4192','--strictPort'],stdout=subprocess.DEVNULL); time.sleep(2); L=[]
try:
    with sync_playwright() as p:
        b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']); pg=b.new_context(viewport={'width':1366,'height':820},accept_downloads=True).new_page(); pg.set_default_timeout(90000); pg.on('pageerror',lambda e:L.append(str(e))); pg.on('console',lambda m:L.append(m.text) if m.type=='error' else None)
        pg.goto('http://localhost:4192/'); pg.wait_for_selector('#muat.usai',state='attached'); pg.click('[data-tab=Bicara]'); print('info:',pg.inner_text('#info-dialog'))
        pg.click('#putar-dialog'); pg.wait_for_timeout(1500); print('status:',pg.inner_text('#info'),'| kata:',pg.evaluate("document.querySelector('.diucap')?.textContent"),'| tombol:',pg.inner_text('#putar-dialog')); pg.screenshot(path='tests/keluaran/bc1.png')
        pg.fill('#teks-dialog','Halo semua. Hari ini kita masak soto! Siap?'); pg.set_input_files('#rekaman','tests/keluaran/suara.wav'); pg.wait_for_timeout(1500); print('rekaman:',pg.inner_text('#info'),'|',pg.inner_text('#info-dialog'))
        pg.click('#putar-dialog'); o=[]
        for _ in range(9): pg.wait_for_timeout(600); o.append(pg.evaluate("document.querySelector('.diucap')?.textContent ?? '-'"))
        print('urutan kata:',o)
        with pg.expect_download() as d: pg.click('#unduh-jadwal')
        J=json.load(open(d.value.path())); print('jadwal:',d.value.suggested_filename,J['durasi'],J['kata'])
        pg.fill('#nama-dialog','Ajak masak'); pg.click('.simpan-pose button[type=submit]'); pg.click('#simpan'); pg.reload(); pg.wait_for_selector('#muat.usai',state='attached'); pg.click('[data-tab=Bicara]'); print('tersimpan:',pg.inner_text('#isi .aksi-dialog >> xpath=..'))
        pg.click('button:has-text("Naskah")'); pg.click('.naskah-shot button >> nth=1'); pg.wait_for_timeout(2500); print('naskah:',pg.input_value('#teks-dialog')[:60],'|',pg.inner_text('#info')); 
        h=b.new_context(viewport={'width':390,'height':760},device_scale_factor=2,has_touch=True).new_page(); h.goto('http://localhost:4192/'); h.wait_for_selector('#muat.usai',state='attached',timeout=120000); h.click('#ubah'); h.click('[data-tab=Bicara]'); h.click('#putar-dialog'); h.wait_for_timeout(1800); h.screenshot(path='tests/keluaran/bc2.png'); print('lebar hp',h.evaluate('document.documentElement.scrollWidth'),'galat',L); b.close()
finally: srv.terminate(); srv.wait()
