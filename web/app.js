import * as THREE from './vendor/three.module.min.js';
const $ = id => document.getElementById(id);
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* 3D hero: a vortex of letters that parts around the pointer and unwinds on scroll */
function sky() {
  const canvas = $('sky');
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true }); } catch { return; }
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(55, 1, .1, 100);
  cam.position.z = 14;
  const chars = 'abcdefghijklmnopqrstuvwxyzAEMORTJ?!;,';
  const atlas = document.createElement('canvas'); atlas.width = atlas.height = 512;
  const g = atlas.getContext('2d');
  g.fillStyle = '#fff'; g.font = '60px Fell, serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  for (let i = 0; i < 36; i++) g.fillText(chars[i], (i % 6 + .5) * 512 / 6, (Math.floor(i / 6) + .5) * 512 / 6);
  const N = innerWidth < 700 ? 1200 : 3200, pos = new Float32Array(N * 3), glyph = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const t = i / N, a = t * Math.PI * 22 + Math.random() * .8, r = 2.5 + t * 9 + Math.random() * 1.5;
    pos.set([Math.cos(a) * r, (Math.random() - .5) * 2 + Math.sin(a * .5) * 1.2, Math.sin(a) * r], i * 3);
    glyph[i] = Math.floor(Math.random() * 36);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('glyph', new THREE.BufferAttribute(glyph, 1));
  const uni = { map: { value: new THREE.CanvasTexture(atlas) }, time: { value: 0 }, mouse: { value: new THREE.Vector2(9, 9) }, dpr: { value: Math.min(devicePixelRatio, 1.25) } };
  uni.map.value.flipY = false;
  const mat = new THREE.ShaderMaterial({
    uniforms: uni, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute float glyph;uniform float time,dpr;uniform vec2 mouse;varying float vG,vA;
      void main(){vG=glyph;float r=length(position.xz);float a=time*(1.2/r);
      vec3 p=vec3(position.x*cos(a)-position.z*sin(a),position.y+sin(time+r)*.25,position.x*sin(a)+position.z*cos(a));
      vec4 mv=modelViewMatrix*vec4(p,1.);vec4 c=projectionMatrix*mv;
      vec2 d=c.xy/c.w-mouse;c.xy+=normalize(d+1e-4)*max(0.,.25-length(d))*c.w*.8;
      gl_Position=c;gl_PointSize=220./-mv.z*dpr;vA=clamp(1.4-(-mv.z)/20.,.12,1.);}`,
    fragmentShader: `uniform sampler2D map;varying float vG,vA;
      void main(){vec2 cell=vec2(mod(vG,6.),floor(vG/6.));float a=texture2D(map,(cell+gl_PointCoord)/6.).a;
      vec3 col=mod(vG,9.)<1.?vec3(.82,.67,.33):vec3(.93,.9,.83);gl_FragColor=vec4(col,a*vA);}`
  });
  const pts = new THREE.Points(geo, mat); pts.rotation.set(.5, 0, -.18); pts.position.set(3, 1.5, 0); scene.add(pts);
  const resize = () => { const w = canvas.clientWidth, h = canvas.clientHeight; renderer.setPixelRatio(uni.dpr.value); renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); };
  addEventListener('resize', resize); resize();
  addEventListener('pointermove', e => uni.mouse.value.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2));
  let visible = true;
  new IntersectionObserver(([e]) => visible = e.isIntersecting).observe(canvas);
  renderer.setAnimationLoop(t => {
    if (!visible || window.busy) return;
    uni.time.value = still ? 0 : t / 1000;
    pts.rotation.x = .5 + scrollY / innerHeight * .9;
    renderer.render(scene, cam);
  });
}
document.fonts.load('60px Fell').finally(sky);

/* Model */
let ort, session, vocab, running = false, stop = false;
async function load() {
  try {
    ort = await import('./vendor/ort.wasm.min.mjs');
    ort.env.wasm.wasmPaths = new URL('./vendor/', import.meta.url).href;
    ort.env.wasm.proxy=true;ort.env.wasm.numThreads=crossOriginIsolated?Math.max(1,Math.min(4,(navigator.hardwareConcurrency||2)-1)):1;
    vocab = await (await fetch('model/vocab.json')).json();
    session = await ort.InferenceSession.create('model/gpt.onnx');
    $('go').disabled = false; $('go').textContent = 'Write'; $('status').textContent = 'Model ready. Nothing you type leaves this device.';
  } catch (e) {
    console.error(e);
    $('status').textContent = 'The model did not load. Reload the page, or try a recent Chrome, Edge, Firefox or Safari.';
    $('go').textContent = 'Model unavailable';
  }
}

const rows = Array.from({ length: 8 }, () => { const li = document.createElement('li'); li.append(document.createElement('span'), document.createElement('i')); $('bars').append(li); li.lastChild.style.transform = 'scaleX(0)'; return li; });
const show = c => c === ' ' ? '␣' : c === '\n' ? '↵' : c;

async function write() {
  if (running) { stop = true; return; }
  const raw = $('prompt').value, ids = [...raw].map(c => vocab.indexOf(c)).filter(i => i >= 0);
  if (!ids.length) ids.push(vocab.indexOf('\n'));
  running = true; window.busy = true; stop = false; $('go').textContent = 'Stop';
  const out = $('out'); out.textContent = raw;
  const temp = +$('temp').value, n = +$('len').value, start = performance.now();
  let made = 0;
  try {
    for (; made < n && !stop; made++) {
      const ctx = ids.slice(-256);
      const { logits } = await session.run({ ids: new ort.Tensor('int64', BigInt64Array.from(ctx, BigInt), [1, ctx.length]) });
      const l = logits.data, max = Math.max(...l), p = Array.from(l, v => Math.exp((v - max) / temp)), sum = p.reduce((a, b) => a + b);
      let r = Math.random() * sum, next = 0;
      while (next < p.length - 1 && (r -= p[next]) > 0) next++;
      p.map((v, i) => [v / sum, i]).sort((a, b) => b[0] - a[0]).slice(0, 8).forEach(([v, i], k) => { rows[k].firstChild.textContent = show(vocab[i]); rows[k].lastChild.style.transform = `scaleX(${v})`; });
      ids.push(next);
      const el = document.createElement('i'); el.textContent = vocab[next]; out.append(el);
      if (made % 4 === 0) out.parentElement.scrollTop = out.parentElement.scrollHeight;
      $('status').textContent = `${((made + 1) / ((performance.now() - start) / 1000)).toFixed(1)} characters a second on your device.`;
      await new Promise(requestAnimationFrame);
    }
  } catch (e) { console.error(e); $('status').textContent = 'Writing stopped on an error. Press Write to try again.'; }
  running = false; window.busy = false; $('go').textContent = 'Write';
}
$('go').onclick = write;
$('temp').oninput = e => $('tv').value = e.target.value;
$('len').oninput = e => $('lv').value = e.target.value;
document.querySelectorAll('.chips button').forEach(b => b.onclick = () => $('prompt').value = b.dataset.p);
load();
