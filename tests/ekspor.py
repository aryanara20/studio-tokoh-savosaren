"""Ekspor GLB dan pemeriksaan otomatis. Pakai: python3 tests/ekspor.py folder id[:mode[:bind[:nama]]] ...  (contoh rara:game:T:godot)"""
import base64, json, os, subprocess, sys, time
from playwright.sync_api import sync_playwright
os.makedirs(sys.argv[1], exist_ok=True); gagal = 0; srv = subprocess.Popen(['node', 'node_modules/vite/bin/vite.js', 'preview', '--port', '4199', '--strictPort'], stdout=subprocess.DEVNULL); time.sleep(2)
try:
    with sync_playwright() as p:
        b = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        for a in sys.argv[2:]:
            i, mode, bind, nama = (a.split(':') + ['detail', 'A', 'indonesia'][len(a.split(':')) - 1:])[:4]; logs = []; pg = b.new_page(); pg.set_default_timeout(280000)
            pg.on('console', lambda m: logs.append(m.text) if m.type == 'error' or (m.type == 'warning' and 'GPU stall' not in m.text and 'GL Driver' not in m.text) else None); pg.on('pageerror', lambda e: logs.append('PAGEERROR ' + str(e)))
            pg.goto('http://localhost:4199/?uji'); pg.wait_for_function('window.studio'); t = time.time(); pg.evaluate('([id, d]) => { const r = structuredClone(studio.ambilTokoh(id)); if (d) r.dialog = [{ id: "uji", nama: "uji", teks: d, kecepatan: 1, kuat: 1, raut: true, ekspresi: "", frasa: null }]; studio.rakitSaja(r); }', [i, os.environ.get('DIALOG', '')])
            d = pg.evaluate('''async (o) => { const b = await studio.buatGLB(o); let s = ''; for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode(...b.subarray(i, i + 32768)); return [btoa(s), studio.laporan]; }''', {'mode': mode, 'bind': bind, 'nama': nama})
            f = f"{sys.argv[1]}/{i}{'' if mode == 'detail' else '-game'}{'' if bind == 'A' else '-t'}{'' if nama == 'indonesia' else '-' + nama}.glb"; open(f, 'wb').write(base64.b64decode(d[0])); L = d[1]
            print(f"{'LULUS' if L['lulus'] else 'GAGAL'} {f} {L['byte'] / 1048576:.1f} MB, {L['segitiga']} segitiga, {L['mesh']} mesh, {L['tulang']} tulang, {L['klip']} klip, {time.time() - t:.0f} dtk", [f"{x['nama']}: {x['ket']}" for x in L['daftar'] if not x['ok']], logs, flush=True); gagal += (not L['lulus']) + len(logs); pg.close()
        b.close()
finally: srv.terminate(); srv.wait()
sys.exit(1 if gagal else 0)
