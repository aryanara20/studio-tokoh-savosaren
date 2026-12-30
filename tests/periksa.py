"""Pemeriksaan otomatis di browser sungguhan: tapak, sendi, transisi, determinisme, GLB, dan tampilan."""
import subprocess, time, json
from playwright.sync_api import sync_playwright
srv = subprocess.Popen(['node','node_modules/vite/bin/vite.js','preview','--port','4199','--strictPort'],stdout=subprocess.DEVNULL); time.sleep(2)
JS = '''async()=>{const s=studio,T=s.tokoh.rig.tulang,V=()=>new s.THREE.Vector3(),o={};
 const mini=()=>{const p=V();let m=1e9;for(const k of['kiri','kanan'])for(const j of['sol_'+k]){const M=s.tokoh.jala[j],a=M.geometry.attributes.position;for(let i=0;i<a.count;i++){M.getVertexPosition(i,p);p.applyMatrix4(M.matrixWorld);m=Math.min(m,p.y)}}return m*1000};
 o.tapak_mm={};for(const id of ['santai','melambai','duduk','menunjuk','berpikir','kaget','tpose','jalan','lari']){let a=1e9,b=-1e9;for(let t=0;t<2.4;t+=.08){s.pemutar.waktu=t;s.pilihPose(id,true);s.tokoh.akar.updateMatrixWorld(true);const m=mini();a=Math.min(a,m);b=Math.max(b,m)}o.tapak_mm[id]=[+a.toFixed(1),+b.toFixed(1)]}
 // panjang ruas tidak pernah berubah = tidak ada sendi putus; lompatan terbesar saat transisi
 let lompat=0;const ids=['santai','duduk','lari','tpose','kaget','berpikir','melambai','santai'];s.pilihPose('santai',true);let q0=s.pemutar.potret();
 for(const id of ids){s.pilihPose(id);for(let i=0;i<45;i++){s.pemutar.perbarui(1/60);const q=s.pemutar.potret();s.tokoh.rig.daftar.forEach((b,k)=>{lompat=Math.max(lompat,q[k].angleTo(q0[k])*57.3)});q0=q}}
 o.lompatan_maks_derajat_per_frame=+lompat.toFixed(1);
 o.bobot_buruk=Object.entries(s.tokoh.jala).filter(([n,m])=>{const w=m.geometry.attributes.skinWeight;for(let i=0;i<w.count;i++){const t=w.getX(i)+w.getY(i)+w.getZ(i)+w.getW(i);if(!(Math.abs(t-1)<.01))return true}return false}).map(e=>e[0]);
 // kain: jalankan langsung 60 fps lewat semua pose + transisi, ukur tembus, regangan, dan biaya
 o.kain={};let ms=0,nf=0;for(const id of ['santai','melambai','jalan','lari','duduk','menunjuk','berpikir','kaget','tpose','santai']){s.pilihPose(id);let b={tembus_mm:0,regang_rata:0,regang_maks:0};for(let i=0;i<110;i++){const t0=performance.now();s.tokoh.kain.maju(0);s.pemutar.perbarui(1/60);ms+=performance.now()-t0;nf++;if(i%10===9){const r=s.tokoh.kain.periksa();for(const k in b)b[k]=Math.max(b[k],r[k])}}o.kain[id]=Object.values(b).join(' / ')}o.kain.ms_per_frame=+(ms/nf).toFixed(1);
 const sidik=async k=>{const b=[];for(const m of Object.values(k.jala))b.push(new Uint8Array(m.geometry.attributes.position.array.buffer),new Uint8Array(m.geometry.attributes.color.array.buffer));const n=await crypto.subtle.digest('SHA-256',await new Blob(b).arrayBuffer());return [...new Uint8Array(n)].slice(0,6).map(x=>x.toString(16).padStart(2,'0')).join('')};
 const k2=s.buatTokoh(s.tokoh.resep);o.sidik=[await sidik(s.tokoh),await sidik(k2)];k2.buang();
 s.pilihPose('santai',true);const g=await new Promise((r,j)=>new s.GLTFExporter().parse(s.tokoh.akar,r,j,{binary:true,onlyVisible:false}));
 const n=new DataView(g).getUint32(12,true),J=JSON.parse(new TextDecoder().decode(new Uint8Array(g,20,n)));o.glb={kb:g.byteLength>>10,node:J.nodes.length,skin:J.skins.length,sendi:J.skins[0].joints.length,mesh:J.meshes.length,morph:J.meshes.filter(m=>m.primitives[0].targets).length};
 return o}'''
try:
    with sync_playwright() as p:
        b = p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
        logs=[]
        def halaman(w,h,uji,skala=1,sentuh=False):
            pg=b.new_context(viewport={'width':w,'height':h},device_scale_factor=skala,has_touch=sentuh).new_page()
            pg.on('console',lambda m:logs.append(m.type+': '+m.text) if m.type=='error' or (m.type=='warning' and 'GPU stall' not in m.text) else None); pg.on('pageerror',lambda e:logs.append('PAGEERROR '+str(e)))
            pg.goto('http://localhost:4199/'+('?uji' if uji else '')); return pg
        pg=halaman(700,600,True); pg.wait_for_function('window.studio',timeout=120000); print(json.dumps(pg.evaluate(JS),indent=1)); pg.close()
        # tampilan nyata, tanpa kait uji: klik tombol sungguhan
        pg=halaman(1366,820,False); pg.wait_for_selector('#muat.usai',state='attached',timeout=120000)
        pg.click('#strip-pose [data-id=melambai]'); pg.click('#strip-ekspresi [data-id=tertawa]'); pg.fill('#laju','0.5'); pg.wait_for_timeout(2500)
        print('laju',pg.inner_text('#laju-nilai'),'| pose',pg.get_attribute('#strip-pose [data-id=melambai]','aria-pressed')); pg.screenshot(path='tests/keluaran/desktop.png')
        pg.click('#main'); pg.wait_for_timeout(500); print('tombol',pg.inner_text('#main')); pg.close()
        pg=halaman(390,760,False,2,True); pg.wait_for_selector('#muat.usai',state='attached',timeout=120000); pg.click('button[title="Tampilkan rangka"]'); pg.click('button[title="Latar studio terang"]'); pg.click('#strip-pose [data-id=jalan]'); pg.wait_for_timeout(6000)
        print('lebar gulir',pg.evaluate('document.documentElement.scrollWidth')); pg.screenshot(path='tests/keluaran/hp.png')
        print('galat konsol:',logs); b.close()
finally: srv.terminate(); srv.wait()
