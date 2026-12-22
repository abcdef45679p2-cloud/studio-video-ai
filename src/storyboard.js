// Storyboard frame by frame for Studio Produksi.
// Every scene first gets a keyframe image you can check, edit, regenerate or replace.
// "Produksi semua adegan" then animates each approved frame (image-to-video), adds SFX,
// and loads the clips, in order and with their subtitles, into the Editor.
// Works for every Studio flow: Animasi / cerita, UGC dengan produk, UGC tanpa produk.
import { STYLES, CAMERAS, AUTO_CAMERAS } from './styles.js';

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let frames = loadFrames(); // [{ line, cam, img, busy, stale }]
let producing = false;

function loadFrames() {
  try { return JSON.parse(localStorage.getItem('storyboard') || '[]').map((f) => ({ ...f, busy: false })); } catch { return []; }
}
function saveFrames() {
  try { localStorage.setItem('storyboard', JSON.stringify(frames.map(({ line, cam, img, stale }) => ({ line, cam, img, stale })))); } catch { /* storage full: keep in memory */ }
}

/* ---------- UI ---------- */
document.head.insertAdjacentHTML('beforeend', `<style>
.sb-top { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; margin-bottom: 12px; }
.sb-top .btn { margin: 0; }
.sb-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(170px, 1fr)); gap: 12px; }
.sb-frame { border: 1px solid var(--line); border-radius: 14px; overflow: hidden; background: rgba(0,0,0,.25); display: flex; flex-direction: column; }
.sb-img { position: relative; background: rgba(255,255,255,.04); display: grid; place-items: center; font-size: 28px; color: var(--muted); }
.sb-img img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
.sb-img .sb-no { position: absolute; top: 6px; left: 6px; background: rgba(0,0,0,.65); color: #fff; font-size: 12px; font-weight: 700; padding: 2px 8px; border-radius: 99px; z-index: 1; }
.sb-img .sb-flag { position: absolute; top: 6px; right: 6px; background: #f59e0b; color: #000; font-size: 11px; font-weight: 700; padding: 2px 7px; border-radius: 99px; z-index: 1; }
.sb-img.busy::after { content: 'Menggambar...'; position: absolute; inset: 0; display: grid; place-items: center; font-size: 13px; background: rgba(0,0,0,.55); color: #fff; z-index: 2; }
.sb-body { padding: 8px; display: flex; flex-direction: column; gap: 6px; }
.sb-body textarea { font-size: 12px; min-height: 56px; resize: vertical; }
.sb-body select { font-size: 12px; padding: 4px 6px; }
.sb-acts { display: flex; gap: 4px; flex-wrap: wrap; }
.sb-acts button, .sb-acts label { font-size: 12px; padding: 4px 7px; border-radius: 8px; cursor: pointer; }
.sb-acts input[type=file] { display: none; }
.sb-empty { color: var(--muted); font-size: 13px; padding: 14px 0; }
</style>`);

const goCard = $('#stGo').closest('.card');
goCard.insertAdjacentHTML('beforebegin', `
<div class="card" id="sbCard">
  <h3 class="card-title"><span class="step">5</span> Storyboard frame by frame</h3>
  <p class="hint">Tiap baris naskah jadi satu frame kunci dulu. Cek, ubah aksi atau kamera, gambar ulang, atau upload frame sendiri. Frame yang kamu setujui jadi gambar awal videonya, jadi hasilnya persis seperti storyboard.</p>
  <div class="sb-top">
    <button class="btn" id="sbMake">🖼️ Buat storyboard</button>
    <button class="btn" id="sbRedoStale" hidden>🔄 Gambar ulang yang diubah</button>
    <label class="check"><input type="checkbox" id="sbOn" /> <span>Wajib storyboard sebelum produksi</span></label>
  </div>
  <label class="field"><span>Model frame dengan referensi (karakter/produk)</span><input id="sbModelRef" /></label>
  <p class="status" id="sbStatus"></p>
  <div class="sb-grid" id="sbGrid"></div>
</div>`);

$('#sbOn').checked = localStorage.getItem('sbOn') !== '0';
$('#sbOn').onchange = () => localStorage.setItem('sbOn', $('#sbOn').checked ? '1' : '0');
$('#sbModelRef').value = localStorage.getItem('sbModelRef') || 'fal-ai/flux-pro/kontext';
$('#sbModelRef').onchange = () => localStorage.setItem('sbModelRef', $('#sbModelRef').value.trim());

/* ---------- Reading the Studio form ---------- */
const scriptLines = () => $('#stScript').value.split('\n').map((l) => l.trim()).filter(Boolean);
const styleNow = () => STYLES.find((s) => s.id === $('#stStyle').value) || STYLES[0];
const refSrc = (box) => $(box)?.querySelector('img')?.src || '';
function refImage() {
  const kind = $('#stKind').value;
  return kind === 'ugc-product' ? refSrc('#stProdImg') || refSrc('#stCharImg') : refSrc('#stCharImg');
}
function defaultCam(i) {
  return $('#stCam').value === 'auto' ? AUTO_CAMERAS[i % AUTO_CAMERAS.length] : $('#stCam').value;
}
const camPrompt = (id) => (CAMERAS.find((c) => c.id === id) || {}).prompt || '';

function scenePrompt(f) {
  const s = styleNow();
  const kind = $('#stKind').value;
  const who = $('#stCharDesc').value.trim();
  const prod = $('#stProdDesc').value.trim();
  const parts = [s.prompt.replace('{topic}', f.line)];
  if (kind === 'anim' && who) parts.push(`Main character: ${who}.`);
  if (kind === 'ugc-product') parts.push(`Authentic UGC creator video: ${who || 'a young Indonesian creator'} talks to the camera and shows the product: ${prod || 'the product'}. Keep the product's exact shape, colors, label and logo.`);
  if (kind === 'ugc-talk') parts.push(`Authentic UGC creator video without any product: ${who || 'a young Indonesian creator'} talks naturally to the camera, expressive and relatable.`);
  parts.push(`Camera: ${camPrompt(f.cam)}.`);
  parts.push('Keep the same character face, hairstyle, outfit, color palette and lighting in every shot. No on-screen text.');
  return parts.join(' ');
}

/* ---------- fal.ai ---------- */
async function fal(model, input, onStatus) {
  const key = $('#falKey').value.trim();
  if (!key) throw new Error('Isi FAL API key dulu di tab Pengaturan.');
  const headers = { Authorization: `Key ${key}`, 'Content-Type': 'application/json' };
  const res = await fetch(`https://queue.fal.run/${model}`, { method: 'POST', headers, body: JSON.stringify(input) });
  if (!res.ok) throw new Error(`Gagal mengirim (${res.status}): ${(await res.text()).slice(0, 200)}`);
  const { status_url, response_url } = await res.json();
  for (;;) {
    await sleep(4000);
    const s = await (await fetch(status_url, { headers })).json();
    onStatus?.(s.status, s.queue_position);
    if (s.status === 'COMPLETED') break;
    if (s.status === 'FAILED' || s.status === 'ERROR') throw new Error('Gagal di fal.ai');
  }
  return (await fetch(response_url, { headers })).json();
}
const statusText = (s, pos) => (s === 'IN_QUEUE' ? `antre${pos != null ? ' #' + pos : ''}` : s === 'IN_PROGRESS' ? 'sedang dibuat' : s);

async function drawFrame(i) {
  const f = frames[i];
  const ratio = $('#stRatio').value;
  const ref = refImage();
  const prompt = `Storyboard keyframe, one single still frame from the video. ${scenePrompt(f)}`;
  f.busy = true; render();
  try {
    let out;
    if (ref) {
      out = await fal($('#sbModelRef').value.trim(), { prompt: `${prompt} Use the same person and product as in the reference image.`, image_url: ref, aspect_ratio: ratio });
    } else {
      out = await fal($('#modelImg').value.trim(), {
        prompt, image_size: ratio === '16:9' ? 'landscape_16_9' : ratio === '1:1' ? 'square_hd' : 'portrait_16_9',
      });
    }
    const url = out?.images?.[0]?.url || out?.image?.url;
    if (!url) throw new Error('Tidak ada gambar di hasil');
    f.img = url; f.stale = false;
  } finally {
    f.busy = false; saveFrames(); render();
  }
}

// Run jobs with at most n at a time.
async function pool(items, n, job) {
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(n, items.length) }, async () => {
    while (next < items.length) { const it = items[next++]; await job(it); }
  }));
}

/* ---------- Grid ---------- */
function render() {
  const grid = $('#sbGrid');
  const ar = ($('#stRatio').value || '9:16').replace(':', ' / ');
  if (!frames.length) {
    grid.innerHTML = '<p class="sb-empty">Belum ada storyboard. Tulis naskah di langkah 3, lalu tekan Buat storyboard.</p>';
  } else {
    grid.innerHTML = frames.map((f, i) => `
      <div class="sb-frame" data-i="${i}">
        <div class="sb-img${f.busy ? ' busy' : ''}" style="aspect-ratio:${ar}">
          <span class="sb-no">${i + 1}</span>${f.stale && f.img ? '<span class="sb-flag">diubah</span>' : ''}
          ${f.img ? `<img src="${esc(f.img)}" alt="" />` : '🖼️'}
        </div>
        <div class="sb-body">
          <textarea class="sb-line">${esc(f.line)}</textarea>
          <select class="sb-cam">${CAMERAS.filter((c) => c.id !== 'auto').map((c) => `<option value="${c.id}"${c.id === f.cam ? ' selected' : ''}>${esc(c.name)}</option>`).join('')}</select>
          <div class="sb-acts">
            <button class="sb-redo" title="Gambar ulang">🔄</button>
            <label title="Upload frame sendiri">📁<input type="file" accept="image/*" class="sb-up" /></label>
            <button class="sb-left" title="Geser kiri">⬅️</button>
            <button class="sb-right" title="Geser kanan">➡️</button>
            <button class="sb-add" title="Sisipkan frame setelah ini">➕</button>
            <button class="sb-del" title="Hapus">🗑️</button>
          </div>
        </div>
      </div>`).join('');
  }
  $('#sbRedoStale').hidden = !frames.some((f) => f.stale || !f.img);
}

$('#sbGrid').addEventListener('input', (e) => {
  const el = e.target.closest('.sb-frame'); if (!el) return;
  const f = frames[+el.dataset.i];
  if (e.target.classList.contains('sb-line')) { f.line = e.target.value; f.stale = true; saveFrames(); syncScript(); $('#sbRedoStale').hidden = false; }
});
$('#sbGrid').addEventListener('change', async (e) => {
  const el = e.target.closest('.sb-frame'); if (!el) return;
  const i = +el.dataset.i; const f = frames[i];
  if (e.target.classList.contains('sb-cam')) { f.cam = e.target.value; f.stale = true; saveFrames(); render(); }
  if (e.target.classList.contains('sb-line')) render();
  if (e.target.classList.contains('sb-up') && e.target.files[0]) {
    f.img = await fileToDataURL(e.target.files[0]); f.stale = false; saveFrames(); render();
  }
});
$('#sbGrid').addEventListener('click', async (e) => {
  const btn = e.target.closest('button'); const el = e.target.closest('.sb-frame');
  if (!btn || !el) return;
  const i = +el.dataset.i;
  if (btn.classList.contains('sb-redo')) {
    try { await drawFrame(i); } catch (err) { $('#sbStatus').textContent = `❌ Frame ${i + 1}: ${err.message}`; }
  }
  if (btn.classList.contains('sb-left') && i > 0) { [frames[i - 1], frames[i]] = [frames[i], frames[i - 1]]; saveFrames(); render(); }
  if (btn.classList.contains('sb-right') && i < frames.length - 1) { [frames[i + 1], frames[i]] = [frames[i], frames[i + 1]]; saveFrames(); render(); }
  if (btn.classList.contains('sb-add')) { frames.splice(i + 1, 0, { line: '', cam: defaultCam(i + 1), img: '', stale: true }); saveFrames(); render(); }
  if (btn.classList.contains('sb-del')) { frames.splice(i, 1); saveFrames(); render(); syncScript(); }
});

// Keep the script box in step with the storyboard (1 line = 1 frame).
function syncScript() {
  $('#stScript').value = frames.map((f) => f.line.replace(/\n+/g, ' ')).join('\n');
  $('#stScript').dispatchEvent(new Event('input'));
}

function fileToDataURL(file, max = 1280) {
  return new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(img.src);
      res(c.toDataURL('image/jpeg', 0.88));
    };
    img.onerror = rej;
    img.src = URL.createObjectURL(file);
  });
}

/* ---------- Make the storyboard ---------- */
async function drawMany(idx) {
  const st = $('#sbStatus');
  let ok = 0, bad = 0;
  st.textContent = `⏳ Menggambar ${idx.length} frame...`;
  await pool(idx, 3, async (i) => {
    try { await drawFrame(i); ok++; } catch (err) { bad++; console.warn('Frame gagal', i + 1, err); }
    st.textContent = `⏳ ${ok + bad}/${idx.length} frame${bad ? ` · ${bad} gagal` : ''}`;
  });
  st.textContent = bad
    ? `⚠️ ${ok} frame jadi, ${bad} gagal. Tekan 🔄 di frame yang kosong, atau cek model di atas dan di Pengaturan.`
    : `✅ Storyboard siap (${frames.length} frame). Cek tiap frame, lalu tekan 🎬 Produksi semua adegan.`;
}

async function makeStoryboard() {
  const lines = scriptLines();
  if (!lines.length) { $('#sbStatus').textContent = 'Tulis naskahnya dulu di langkah 3 (1 baris = 1 frame).'; return false; }
  if (frames.some((f) => f.img) && !confirm(`Buat ulang storyboard dari naskah (${lines.length} frame)? Frame yang sekarang diganti.`)) return false;
  frames = lines.map((line, i) => ({ line, cam: defaultCam(i), img: '', stale: true }));
  saveFrames(); render();
  $('#sbCard').scrollIntoView({ behavior: 'smooth', block: 'start' });
  await drawMany(frames.map((_, i) => i));
  return true;
}

$('#sbMake').onclick = async () => {
  if (!$('#falKey').value.trim()) return ($('#sbStatus').textContent = '❌ Isi FAL API key dulu di tab Pengaturan.');
  $('#sbMake').disabled = true;
  try { await makeStoryboard(); } finally { $('#sbMake').disabled = false; }
};
$('#sbRedoStale').onclick = async () => {
  $('#sbRedoStale').disabled = true;
  syncScript();
  try { await drawMany(frames.map((f, i) => (f.stale || !f.img ? i : -1)).filter((i) => i >= 0)); } finally { $('#sbRedoStale').disabled = false; }
};
$('#stRatio').addEventListener('change', render);

/* ---------- Production from the storyboard ---------- */
function log(text, cls = '') {
  const li = document.createElement('li');
  li.className = cls; li.textContent = text;
  $('#stLog').appendChild(li);
  return li;
}

// Put clips into the Editor one by one, so their order and subtitles stay as in the storyboard.
async function loadIntoEditor(items) {
  const list = $('#clipList');
  let guard = 200;
  while (list.querySelector('.del') && guard--) list.querySelector('.del').click();
  for (const it of items) {
    const before = list.querySelectorAll('.clip').length;
    const dt = new DataTransfer();
    dt.items.add(new File([it.blob], `Adegan ${it.n}.mp4`, { type: it.blob.type || 'video/mp4' }));
    const input = $('#clipInput');
    input.files = dt.files;
    input.dispatchEvent(new Event('change'));
    for (let t = 0; t < 150 && list.querySelectorAll('.clip').length <= before; t++) await sleep(200);
    const cap = list.querySelectorAll('.clip')[before]?.querySelector('.cap');
    if (cap) { cap.value = it.caption; cap.dispatchEvent(new Event('input')); }
  }
}

async function produce() {
  const st = $('#sbStatus');
  if (frames.some((f) => f.busy)) { st.textContent = 'Tunggu, masih ada frame yang sedang digambar.'; return; }
  const missing = frames.map((f, i) => (!f.img ? i + 1 : 0)).filter(Boolean);
  if (missing.length) { st.textContent = `Frame ${missing.join(', ')} belum punya gambar. Tekan 🔄 atau upload dulu.`; return; }
  const stale = frames.map((f, i) => (f.stale ? i + 1 : 0)).filter(Boolean);
  if (stale.length && !confirm(`Frame ${stale.join(', ')} sudah diubah tapi belum digambar ulang. Lanjut pakai gambar yang lama?`)) return;

  producing = true;
  const btn = $('#stGo'); btn.disabled = true;
  $('#stLog').innerHTML = '';
  const ratio = $('#stRatio').value, dur = $('#stDur').value;
  const results = new Array(frames.length).fill(null);
  log(`🎞️ Menganimasikan ${frames.length} frame storyboard...`);

  await pool(frames.map((f, i) => i), 4, async (i) => {
    const f = frames[i];
    const li = log(`Adegan ${i + 1}: mengirim...`);
    try {
      const out = await fal($('#modelI2V').value.trim(), {
        prompt: `${scenePrompt(f)} Start exactly from the given storyboard frame and animate it naturally.`,
        image_url: f.img, start_image_url: f.img, aspect_ratio: ratio, duration: dur,
      }, (s, p) => (li.textContent = `Adegan ${i + 1}: ${statusText(s, p)}`));
      let url = out?.video?.url || out?.videos?.[0]?.url;
      if (!url) throw new Error('Tidak ada video di hasil');
      if ($('#stSfx').checked) {
        li.textContent = `Adegan ${i + 1}: menambahkan SFX...`;
        try {
          const o2 = await fal($('#modelSfx').value.trim(), { video_url: url, prompt: `${$('#stSfxPrompt').value}. Scene: ${f.line}`, duration: +dur });
          url = o2?.video?.url || url;
        } catch (err) { li.textContent = `Adegan ${i + 1}: SFX gagal, video dipakai tanpa SFX`; }
      }
      li.innerHTML = `✅ Adegan ${i + 1} selesai · <a href="${esc(url)}" target="_blank" download>unduh</a>`;
      li.className = 'ok';
      results[i] = { url, caption: f.line, n: i + 1 };
    } catch (err) {
      li.textContent = `❌ Adegan ${i + 1}: ${err.message}`; li.className = 'err';
    }
  });

  const done = results.filter(Boolean);
  if (!done.length) { log('Tidak ada adegan yang berhasil. Cek API key dan nama model di Pengaturan.', 'err'); btn.disabled = false; producing = false; return; }
  log('Mengambil video dan memasukkan ke Editor...');
  for (const r of done) r.blob = await (await fetch(r.url)).blob();
  await loadIntoEditor(done);

  $('#ratio').value = ratio; $('#ratio').dispatchEvent(new Event('change'));
  $('#subStyle').value = $('#stSub').value; $('#subStyle').dispatchEvent(new Event('change'));
  log(`🎬 ${done.length} adegan masuk Editor sesuai urutan storyboard. Menggabungkan dengan subtitle...`, 'ok');
  btn.disabled = false; producing = false;
  document.querySelector('.tab[data-panel="edit"]').click();
  $('#renderBtn').click();
}

// "Produksi semua adegan" goes through the storyboard while the switch is on.
// Listening on the card in the capture phase runs before the button's own handler.
goCard.addEventListener('click', async (e) => {
  if (!e.target.closest('#stGo') || $('#stGo').disabled) return;
  if (!$('#sbOn').checked) return; // the original direct production runs
  e.stopPropagation();
  e.preventDefault();
  if (producing) return;
  if (!$('#falKey').value.trim()) return alert('Isi FAL API key dulu di Pengaturan.');
  const lines = scriptLines();
  const same = frames.length === lines.length && frames.every((f, i) => f.line.replace(/\n+/g, ' ').trim() === lines[i]);
  if (!frames.length || !same) {
    if (!lines.length) return alert('Tulis naskahnya dulu (1 baris = 1 adegan).');
    if (frames.length && !same && !confirm('Naskah berubah sejak storyboard dibuat. Buat storyboard baru dari naskah sekarang?')) return produce();
    frames = [];
    const ok = await makeStoryboard();
    if (ok) $('#sbStatus').textContent += ' Setelah dicek, tekan 🎬 Produksi lagi.';
    return;
  }
  produce();
}, true);

render();
