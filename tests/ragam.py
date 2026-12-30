"""Potret ragam bentuk. Pakai: python3 tests/ragam.py keluaran.jpg 'dasar|jalur=nilai,jalur=nilai|pose|sudut|fokus' ...  (maks 12 per jalan)"""
import base64, io, json, subprocess, sys, time
from playwright.sync_api import sync_playwright
from PIL import Image, ImageDraw
W, H = 400, 520; srv = subprocess.Popen(['node', 'node_modules/vite/bin/vite.js', 'preview', '--port', '4199', '--strictPort'], stdout=subprocess.DEVNULL); time.sleep(2); ims = []; logs = []
try:
    with sync_playwright() as p:
        b = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']); pg = b.new_page(); pg.set_default_timeout(150000)
        pg.on('console', lambda m: logs.append(m.text) if m.type == 'error' or (m.type == 'warning' and 'GPU stall' not in m.text and 'GL Driver' not in m.text) else None); pg.on('pageerror', lambda e: logs.append('PAGEERROR ' + str(e)))
        pg.goto('http://localhost:4199/?uji'); pg.wait_for_function('window.studio')
        for a in sys.argv[2:]:
            d, ub, pose, sudut, fokus = (a.split('|') + ['', '', '', ''])[:5]
            url = pg.evaluate('''([d, ub, pose, sudut, fokus, W, H]) => { const s = studio, r = JSON.parse(JSON.stringify(s.ambilTokoh(d))); for (const x of ub.split(',').filter(Boolean)) { const [j, v] = x.split('='), k = j.split('.'), z = k.pop(); let o = r; for (const q of k) o = (o[q] ??= {}); o[z] = v === 'true' ? true : v === 'false' ? false : v !== '' && !isNaN(+v) ? +v : v; }
              s.rakitSaja(r); s.pemutar.waktu = .4; s.pilihEkspresi('senang', true); s.pilihPose(pose || 'santai', true); const P = s.panggung, k = P.kamera; P.r.setPixelRatio(1); P.r.setSize(W, H, false); k.aspect = W / H; k.updateProjectionMatrix(); P.bidik(+(sudut || -22), fokus || 'badan', 4); s.gambar(0);
              const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); x.fillStyle = '#6b4a35'; x.fillRect(0, 0, W, H); x.drawImage(P.r.domElement, 0, 0); return c.toDataURL('image/jpeg', .92); }''', [d, ub, pose, sudut, fokus, W, H])
            im = Image.open(io.BytesIO(base64.b64decode(url.split(',')[1]))); D = ImageDraw.Draw(im); [D.text((6, 6 + 12 * i), t, fill='white') for i, t in enumerate([d] + ub.replace('kostum.', '').replace('wajah.', '').split(','))]; ims.append(im)
        b.close()
finally: srv.terminate(); srv.wait()
n = min(6, len(ims)); s = Image.new('RGB', (W * n, H * -(-len(ims) // n))); [s.paste(im, ((i % n) * W, (i // n) * H)) for i, im in enumerate(ims)]; s.save(sys.argv[1], quality=90); print('galat', logs); sys.exit(bool(logs))
