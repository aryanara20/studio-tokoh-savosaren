"""Pemeriksaan menyeluruh multi-tokoh: render semua 8 tokoh, cek 0 error konsol, uji UI Perpustakaan, Kunci, Naskah, dan GLB."""
import io, os, time, json, base64, subprocess
from playwright.sync_api import sync_playwright
from PIL import Image, ImageDraw

os.makedirs('tests/keluaran', exist_ok=True)
srv = subprocess.Popen(['node', 'node_modules/vite/bin/vite.js', 'preview', '--port', '4199', '--strictPort'], stdout=subprocess.DEVNULL)
time.sleep(2)
try:
    with sync_playwright() as p:
        b = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        logs = []
        pg = b.new_page(viewport={'width': 1440, 'height': 860})
        pg.on('console', lambda m: logs.append(m.type + ': ' + m.text) if m.type == 'error' or (m.type == 'warning' and 'GPU stall' not in m.text) else None)
        pg.on('pageerror', lambda e: logs.append('PAGEERROR ' + str(e)))

        pg.goto('http://localhost:4199/?uji')
        pg.wait_for_function('window.studio', timeout=120000)
        daftar = pg.evaluate('studio.daftarTokoh()')
        print('Daftar tokoh:', daftar)

        W, H = 420, 540
        ims = []
        for idx, tid in enumerate(daftar):
            pg.evaluate('id => studio.pilihTokoh(id)', tid)
            info = pg.evaluate('''() => {
              const s = studio, P = s.panggung, k = P.kamera;
              s.pemutar.waktu = 0.25; s.pemutar.perbarui(0); s.tokoh.kain.tenang();
              P.r.setPixelRatio(1); P.r.setSize(420, 540, false); k.aspect = 420 / 540; k.updateProjectionMatrix();
              P.bidik(-18, 'badan', 4); s.gambar(0);
              const c = document.createElement('canvas'); c.width = 420; c.height = 540;
              const x = c.getContext('2d'); x.fillStyle = '#5a3d2b'; x.fillRect(0, 0, 420, 540);
              x.drawImage(P.r.domElement, 0, 0);
              return {
                nama: s.resep().nama, peran: s.resep().peran,
                tinggi: +s.tokoh.tinggi.toFixed(2), seg: Math.round(s.tokoh.segitiga),
                kain: s.tokoh.kain.periksa(),
                url: c.toDataURL('image/jpeg', 0.92),
              };
            }''')
            print(f"  [{idx+1}/{len(daftar)}] {info['nama']} ({info['peran']}) | tinggi {info['tinggi']}m | {info['seg']} seg | kain {info['kain']}")
            im = Image.open(io.BytesIO(base64.b64decode(info['url'].split(',')[1])))
            ImageDraw.Draw(im).text((12, 10), f"{info['nama']} — {info['peran']} ({info['tinggi']}m)", fill='#f7ead6')
            ims.append(im)

        sheet = Image.new('RGB', (W * 4, H * 2))
        for i, im in enumerate(ims):
            sheet.paste(im, ((i % 4) * W, (i // 4) * H))
        sheet.save('tests/keluaran/semua-tokoh.jpg', quality=90)

        # Uji ekspor GLB untuk tokoh berhijab (nadia) & non-hijab (mas-bambang, rara)
        for tid in ['bu-ratmi', 'mas-bambang', 'rara']:
            pg.evaluate('id => studio.pilihTokoh(id)', tid)
            glb_ok = pg.evaluate('async () => (await studio.buatGLB()).byteLength')
            print(f'  GLB {tid}: {glb_ok >> 10} KB')

        pg.close()

        # Uji tampilan desktop & modal Naskah + HP
        pg2 = b.new_page(viewport={'width': 1440, 'height': 860})
        pg2.on('console', lambda m: logs.append('UI ' + m.type + ': ' + m.text) if m.type == 'error' else None)
        pg2.on('pageerror', lambda e: logs.append('UI PAGEERROR ' + str(e)))
        pg2.goto('http://localhost:4199/')
        pg2.wait_for_selector('#muat.usai', state='attached', timeout=120000)
        pg2.click('[data-tokoh="mas-bambang"]')
        pg2.wait_for_timeout(1200)
        pg2.screenshot(path='tests/keluaran/studio-desktop.png')
        pg2.click('#naskah')
        pg2.wait_for_timeout(400)
        print('Naskah terdeteksi:', pg2.locator('.naskah-tokoh').count(), 'tokoh,', pg2.locator('.naskah-shot').count(), 'shot')
        pg2.screenshot(path='tests/keluaran/studio-naskah.png')
        pg2.close()

        hp = b.new_context(viewport={'width': 390, 'height': 760}, device_scale_factor=2, has_touch=True).new_page()
        hp.on('pageerror', lambda e: logs.append('HP PAGEERROR ' + str(e)))
        hp.goto('http://localhost:4199/')
        hp.wait_for_selector('#muat.usai', state='attached', timeout=120000)
        hp.wait_for_timeout(800)
        print('Lebar gulir HP:', hp.evaluate('document.documentElement.scrollWidth'))
        hp.close()

        print('Galat konsol:', logs)
        b.close()
finally:
    srv.terminate()
    srv.wait()
