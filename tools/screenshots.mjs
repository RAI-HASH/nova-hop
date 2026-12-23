// Erzeugt Store-Screenshots (1080x1920) vom echten Spiel mit Chrome im Hintergrund.
// Aufruf: node tools/screenshots.mjs   (Spiel muss unter http://localhost:8765 laufen: python3 -m http.server 8765)
import { spawn } from 'node:child_process';
import { writeFileSync, mkdirSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'docs/store/screenshots');
mkdirSync(out, { recursive: true });
const BASE = 'http://localhost:8765/';
const sleep = ms => new Promise(r => setTimeout(r, ms));

const profile = mkdtempSync(join(tmpdir(), 'novahop-shot-'));
const chrome = spawn('google-chrome', ['--headless=new', '--remote-debugging-port=9333', '--remote-allow-origins=*',
  '--user-data-dir=' + profile, '--hide-scrollbars', '--mute-audio', 'about:blank'], { stdio: 'ignore' });

let ws, id = 0; const pending = new Map();
async function connect() {
  for (let i = 0; i < 50; i++) {
    try {
      const list = await (await fetch('http://127.0.0.1:9333/json')).json();
      const page = list.find(t => t.type === 'page');
      if (page) { ws = new WebSocket(page.webSocketDebuggerUrl); await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; }); break; }
    } catch (e) {}
    await sleep(200);
  }
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pending.has(d.id)) { pending.get(d.id)(d); pending.delete(d.id); } };
}
const send = (method, params = {}) => new Promise(res => { const i = ++id; pending.set(i, res); ws.send(JSON.stringify({ id: i, method, params })); });
const evalJs = async expr => { const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.result.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails)); return r.result.result.value; };
async function shot(name) {
  const r = await send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(join(out, name + '.png'), Buffer.from(r.result.data, 'base64'));
  console.log('gespeichert:', name);
}
async function open(path = '?debug') {
  await send('Emulation.setDeviceMetricsOverride', { width: 360, height: 640, deviceScaleFactor: 3, mobile: true });
  await send('Page.navigate', { url: BASE + path });
  await sleep(1500);
  await evalJs('localStorage.clear(); 1');
}

try {
  await connect();
  await send('Page.enable');

  // 1) Titelbild (im Hintergrund spielt der Demo-Bot)
  await open();
  await evalJs('location.reload(); 1'); await sleep(2500);
  await shot('1-title');

  // 2) Spielszene mit Combo
  await open();
  await evalJs(`(async()=>{ document.querySelector('[data-act=play]').click(); NH.auto=true;
    const t0=Date.now(); while(!(NH.G.score>=14 && NH.G.streak>=2) && Date.now()-t0<30000) await new Promise(r=>setTimeout(r,50));
    NH.auto=false; return NH.G.score; })()`);
  await shot('2-gameplay');

  // 3) Spätere Welt mit Meteoriten
  await open();
  const ok = await evalJs(`(async()=>{
    for (let tries=0; tries<40; tries++) {
      NH.startGame('free'); const G=NH.G; G.P.maxIdx=30; NH.step(0.016);
      const p=G.planets.find(q=>q.idx===28); if(!p) continue;
      const ahead=G.hazards.filter(h=>h.type==='meteor' && h.by<p.y && h.by>p.y-520).length;
      if (ahead<2) continue;
      const P=G.P; P.cur=p; P.a=2.2; P.r=p.ring; P.flying=false; P.x=p.x+Math.cos(P.a)*P.r; P.y=p.y+Math.sin(P.a)*P.r;
      G.cam.x=p.x*0.35; G.cam.y=P.y; G.score=34; G.world=2; G.wt=G.wt.map((_,k)=>k===2?1:0); G.streak=3; G.hint=0;
      G.banner={t:1.2,n:3,name:'Stratosphere',rule:'Meteors ahead - time your jump'};
      return ahead;
    } return -1; })()`);
  console.log('Meteoriten voraus:', ok);
  await sleep(250);
  await shot('3-meteors');

  // 4) Game Over mit neuem Rekord
  await open();
  await evalJs(`(async()=>{ document.querySelector('[data-act=play]').click(); NH.auto=true;
    const t0=Date.now(); while(NH.G.score<18 && Date.now()-t0<30000) await new Promise(r=>setTimeout(r,50));
    NH.auto=false; while(NH.G.state!=='dead' && Date.now()-t0<60000) await new Promise(r=>setTimeout(r,100));
    return NH.G.score; })()`);
  await sleep(600);
  await shot('4-gameover');
} finally {
  ws && ws.close(); chrome.kill();
}
