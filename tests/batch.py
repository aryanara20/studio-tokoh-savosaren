"""Potret tokoh per batch: depan, serong, samping, belakang, dan wajah. Maksimal 3 tokoh sekali jalan supaya SwiftShader tidak kehabisan waktu.
   Pakai: python3 tests/batch.py id [id id] [--pose lari] [--eks kaget] [--keluar nama.jpg]
   Tanpa id: menampilkan daftar tokoh. Keluar dengan kode 1 bila ada galat konsol."""
import argparse, base64, io, os, subprocess, sys, time
from playwright.sync_api import sync_playwright
from PIL import Image, ImageDraw

a = argparse.ArgumentParser(); a.add_argument('id', nargs='*'); a.add_argument('--pose', default='santai'); a.add_argument('--eks', default='senang'); a.add_argument('--keluar'); a.add_argument('--port', default='4199'); a = a.parse_args()
if len(a.id) > 3: sys.exit('Maksimal 3 tokoh sekali jalan.')
os.makedirs('tests/keluaran', exist_ok=True); W, H = 460, 580; gagal = 0
srv = subprocess.Popen(['node', 'node_modules/vite/bin/vite.js', 'preview', '--port', a.port, '--strictPort'], stdout=subprocess.DEVNULL); time.sleep(2)
AMBIL = '''([sudut, fokus, W, H]) => { const P = studio.panggung, k = P.kamera; P.r.setPixelRatio(1); P.r.setSize(W, H, false); k.aspect = W / H; k.updateProjectionMatrix(); P.bidik(sudut, fokus, 4); studio.gambar(0);
  const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); x.fillStyle = '#6b4a35'; x.fillRect(0, 0, W, H); x.drawImage(P.r.domElement, 0, 0); return c.toDataURL('image/jpeg', .92); }'''
try:
    with sync_playwright() as p:
        b = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        baris = []
        for i in a.id or [None]:
            logs = []; pg = b.new_page(viewport={'width': 1000, 'height': 800}); pg.set_default_timeout(150000)
            pg.on('console', lambda m: logs.append(m.text) if m.type == 'error' or (m.type == 'warning' and 'GPU stall' not in m.text and 'GL Driver' not in m.text) else None); pg.on('pageerror', lambda e: logs.append('PAGEERROR ' + str(e)))
            pg.goto(f'http://localhost:{a.port}/?uji'); pg.wait_for_function('window.studio')
            if not i: print(*pg.evaluate('studio.daftarTokoh()')); break
            pg.evaluate('id => studio.pilihTokoh(id)', i); pg.evaluate('([p, e]) => { studio.pemutar.waktu = .4; studio.pilihEkspresi(e, true); studio.pilihPose(p, true); }', [a.pose, a.eks])
            ims = [Image.open(io.BytesIO(base64.b64decode(pg.evaluate(AMBIL, [s, f, W, H]).split(',')[1]))) for s, f in [(0, 'badan'), (-40, 'badan'), (-90, 'badan'), (180, 'badan'), (-14, 'wajah')]]
            s = Image.new('RGB', (W * 5, H)); [s.paste(im, (k * W, 0)) for k, im in enumerate(ims)]; ImageDraw.Draw(s).text((10, 8), f'{i} {a.pose} {a.eks}', fill='white'); baris.append(s)
            print(i, 'segitiga', pg.evaluate('Math.round(studio.tokoh.segitiga)'), 'tinggi', pg.evaluate('+studio.tokoh.tinggi.toFixed(3)'), 'galat', logs); gagal += len(logs); pg.close()
        if baris:
            L = Image.new('RGB', (W * 5, H * len(baris))); [L.paste(s, (0, k * H)) for k, s in enumerate(baris)]; f = a.keluar or 'tests/keluaran/batch-' + '-'.join(a.id) + '.jpg'; L.save(f, quality=90); print(f)
        b.close()
finally: srv.terminate(); srv.wait()
sys.exit(1 if gagal else 0)
