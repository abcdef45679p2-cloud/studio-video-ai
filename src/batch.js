// Batch: generate a 5-second cover clip for every style shown in the Style Gallery.
// Self-contained: reads the same settings and stylePreviews storage as main.js.
import { STYLES } from './styles.js';

const $ = (s) => document.querySelector(s);
const SAMPLE_TOPICS = {
  motion: 'why coffee wakes you up',
  '3d': 'a tiny island village waking up at sunrise',
  cine: 'an old lighthouse keeper on his last night',
  ads: 'a new pair of wireless earbuds',
};
let stop = false;

// The bar under the category chips, and its look.
document.head.insertAdjacentHTML('beforeend', `<style>
.batch-bar { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; margin: 4px 0 18px; }
.batch-bar .btn { margin: 0; }
.batch-opt { display: inline-flex; align-items: center; gap: 6px; font-size: 13px; opacity: .85; }
.batch-opt select { width: auto; padding: 4px 8px; }
.batch-bar .hint { margin: 0; }
</style>`);
$('#styleGrid').insertAdjacentHTML('beforebegin', `
<div class="batch-bar">
  <button id="batchGo" class="btn primary">⚡ Generate semua cuplikan</button>
  <button id="batchStop" class="btn" hidden>⏹ Berhenti</button>
  <label class="batch-opt"><input type="checkbox" id="batchMissing" checked /> Hanya yang belum punya</label>
  <label class="batch-opt">Sekaligus <select id="batchPar"><option>1</option><option selected>2</option><option>3</option><option>4</option></select></label>
  <span id="batchStatus" class="hint"></span>
</div>`);

async function falVideo(prompt) {
  const key = $('#falKey').value.trim();
  const model = $('#modelT2V').value.trim();
  const headers = { Authorization: `Key ${key}`, 'Content-Type': 'application/json' };
  const res = await fetch(`https://queue.fal.run/${model}`, {
    method: 'POST', headers, body: JSON.stringify({ prompt, aspect_ratio: '9:16', duration: '5' }),
  });
  if (!res.ok) throw new Error(`Gagal mengirim (${res.status}): ${await res.text()}`);
  const { status_url, response_url } = await res.json();
  for (;;) {
    await new Promise((r) => setTimeout(r, 5000));
    const s = await (await fetch(status_url, { headers })).json();
    if (s.status === 'COMPLETED') break;
    if (s.status === 'FAILED' || s.status === 'ERROR') throw new Error('Gagal di fal.ai');
  }
  const out = await (await fetch(response_url, { headers })).json();
  const url = out?.video?.url || out?.videos?.[0]?.url;
  if (!url) throw new Error('Tidak ada video di hasil');
  return url;
}

// Which styles are shown now: the active category chip and the search box.
function shownStyles() {
  const names = new Set([...document.querySelectorAll('#styleGrid .style-card strong')].map((e) => e.textContent));
  return STYLES.filter((s) => names.has(s.name));
}

// Put the new clip on its card right away (main.js picks it up from storage on reload).
function setCardVideo(s, url) {
  for (const card of document.querySelectorAll('#styleGrid .style-card')) {
    if (card.querySelector('strong')?.textContent !== s.name) continue;
    const thumb = card.querySelector('.sc-thumb');
    thumb.querySelector('.sc-emoji')?.remove();
    thumb.querySelector('video')?.remove();
    const v = document.createElement('video');
    Object.assign(v, { src: url, muted: true, loop: true, playsInline: true, autoplay: true });
    thumb.prepend(v);
  }
}

$('#batchGo').addEventListener('click', async () => {
  const st = $('#batchStatus');
  if (!$('#falKey').value.trim()) return (st.textContent = '❌ Isi FAL API key dulu di tab Pengaturan.');
  const previews = JSON.parse(localStorage.getItem('stylePreviews') || '{}');
  const todo = shownStyles().filter((s) => !$('#batchMissing').checked || !previews[s.id]);
  if (!todo.length) return (st.textContent = '✅ Semua gaya yang tampil sudah punya cuplikan.');
  if (!confirm(`Buat cuplikan 5 detik untuk ${todo.length} gaya? Tiap video memakai kredit fal.ai kamu.`)) return;

  stop = false;
  $('#batchGo').disabled = true;
  $('#batchStop').hidden = false;
  const par = Math.max(1, Math.min(4, +$('#batchPar').value || 2));
  let done = 0, failed = 0, next = 0;
  const show = () => (st.textContent = `⏳ ${done + failed}/${todo.length} selesai${failed ? ` · ${failed} gagal` : ''}${stop ? ' · berhenti setelah yang sedang jalan' : ''}`);
  show();

  const worker = async () => {
    while (!stop && next < todo.length) {
      const s = todo[next++];
      try {
        const url = await falVideo(s.prompt.replace('{topic}', SAMPLE_TOPICS[s.cat] || 'a short story'));
        const saved = JSON.parse(localStorage.getItem('stylePreviews') || '{}');
        saved[s.id] = url;
        localStorage.setItem('stylePreviews', JSON.stringify(saved));
        setCardVideo(s, url);
        done++;
      } catch (err) {
        failed++;
        console.warn('Cuplikan gagal untuk', s.name, err);
      }
      show();
    }
  };
  await Promise.all(Array.from({ length: par }, worker));

  $('#batchGo').disabled = false;
  $('#batchStop').hidden = true;
  st.textContent = `✅ Selesai: ${done} cuplikan baru${failed ? `, ${failed} gagal (klik lagi, yang sudah jadi dilewati)` : ''}.`;
  if (done) setTimeout(() => location.reload(), 2500); // refresh so every view uses the new covers
});

$('#batchStop').addEventListener('click', () => {
  stop = true;
  $('#batchStatus').textContent += ' · berhenti setelah yang sedang jalan';
});
