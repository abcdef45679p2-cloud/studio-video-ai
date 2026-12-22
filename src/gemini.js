// Google Gemini as the AI provider (instead of fal.ai).
// The rest of the app speaks the fal.ai queue format. When "Google Gemini" is chosen in
// Pengaturan, this module answers those fal.ai calls itself and runs them on the Gemini
// Interactions API: video with Gemini Omni Flash, images with Nano Banana.
// Docs: https://ai.google.dev/gemini-api/docs/video and /docs/image-generation

const $ = (s) => document.querySelector(s);
const API = 'https://generativelanguage.googleapis.com/v1beta/interactions';
const realFetch = window.fetch.bind(window);
const jobs = new Map();
let jobSeq = 0;

/* ---------- Settings UI ---------- */
const settings = document.querySelector('#settings .card');
const box = document.createElement('div');
box.className = 'gemini-settings';
box.innerHTML = `
  <label class="field"><span>Penyedia AI</span>
    <select id="aiProvider">
      <option value="fal">fal.ai</option>
      <option value="gemini">Google Gemini</option>
    </select>
  </label>
  <div id="geminiFields">
    <label class="field"><span>Gemini API key</span>
      <input id="geminiKey" type="password" placeholder="AIza..." />
      <small class="hint">Ambil di aistudio.google.com, menu Get API key. Video butuh akun berbayar (billing aktif).</small>
    </label>
    <label class="field"><span>Model video Gemini</span><input id="geminiVideoModel" value="gemini-omni-1.2-flash" /></label>
    <label class="field"><span>Model gambar Gemini</span><input id="geminiImageModel" value="gemini-nano-banana-3" /></label>
    <small class="hint">Saat Gemini dipakai, kolom model fal.ai di bawah diabaikan. Gemini Omni sudah membuat suara sendiri, jadi SFX otomatis dilewati.</small>
  </div>
  <hr style="border:none;border-top:1px solid rgba(127,127,127,.25);margin:14px 0" />`;
settings?.prepend(box);

['aiProvider', 'geminiKey', 'geminiVideoModel', 'geminiImageModel'].forEach((id) => {
  const el = $('#' + id);
  const saved = localStorage.getItem(id);
  if (saved) el.value = saved;
  el.addEventListener('change', () => { localStorage.setItem(id, el.value.trim()); sync(); });
});

const useGemini = () => $('#aiProvider')?.value === 'gemini';

// The other screens check that the fal key box isn't empty: with Gemini, fill it with a
// marker that is never saved, so those checks pass.
const MARK = 'gemini';
function sync() {
  const fal = $('#falKey');
  $('#geminiFields').hidden = !useGemini();
  if (!fal) return;
  if (useGemini() && !fal.value.trim()) fal.value = MARK;
  if (!useGemini() && fal.value === MARK) fal.value = localStorage.getItem('falKey') || '';
}
sync();

/* ---------- Helpers ---------- */
const json = (obj, status = 200) =>
  new Response(JSON.stringify(obj), { status, headers: { 'Content-Type': 'application/json' } });

const isImageModel = (model) => !/video/i.test(model) && /(flux|kontext|image|imagen|banana|sdxl|recraft|ideogram)/i.test(model);
const isAudioModel = (model) => /(mmaudio|audio|sfx|foley)/i.test(model) && !/text-to-video|image-to-video/i.test(model);

async function toInline(url) {
  if (!url) return null;
  const m = /^data:([^;]+);base64,(.*)$/.exec(url);
  if (m) return { type: 'image', mime_type: m[1], data: m[2] };
  const blob = await (await realFetch(url)).blob();
  const data = await new Promise((ok, bad) => {
    const r = new FileReader();
    r.onload = () => ok(String(r.result).split(',')[1]);
    r.onerror = bad;
    r.readAsDataURL(blob);
  });
  return { type: 'image', mime_type: blob.type || 'image/png', data };
}

function b64ToURL(data, mime) {
  const bin = atob(data);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return URL.createObjectURL(new Blob([bytes], { type: mime }));
}

async function gemini(path, body, method = 'POST') {
  const key = $('#geminiKey').value.trim();
  if (!key) throw new Error('Isi Gemini API key dulu di tab Pengaturan.');
  const res = await realFetch(API + path, {
    method,
    headers: { 'x-goog-api-key': key, 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  if (!res.ok) {
    const err = new Error(`Gemini menolak (${res.status}): ${text.slice(0, 400)}`);
    err.status = res.status;
    throw err;
  }
  return JSON.parse(text);
}

// Finds the last image or video the model returned in an interaction.
function findMedia(it, kind) {
  let found = null;
  const look = (c) => { if (c && c.type === kind && (c.data || c.uri)) found = c; };
  (it.steps || []).forEach((s) => (s.content || []).forEach(look));
  (it.outputs || []).forEach(look);
  look(it[`output_${kind}`] && { type: kind, ...it[`output_${kind}`] });
  return found;
}

async function mediaURL(block, kind) {
  const mime = block.mime_type || (kind === 'video' ? 'video/mp4' : 'image/png');
  if (block.data) return b64ToURL(block.data, mime);
  const key = $('#geminiKey').value.trim();
  const res = await realFetch(block.uri, { headers: { 'x-goog-api-key': key } });
  if (!res.ok) throw new Error(`Gagal mengunduh hasil Gemini (${res.status}).`);
  return URL.createObjectURL(await res.blob());
}

/* ---------- Jobs ---------- */
async function runImage(input) {
  const parts = [{ type: 'text', text: input.prompt || '' }];
  for (const u of [input.image_url, ...(input.image_urls || [])].filter(Boolean)) parts.push(await toInline(u));
  const fmt = { type: 'image' };
  const ar = input.aspect_ratio || ({ portrait_16_9: '9:16', landscape_16_9: '16:9', square_hd: '1:1', square: '1:1' }[input.image_size]);
  if (ar) fmt.aspect_ratio = ar;
  const it = await gemini('', { model: $('#geminiImageModel').value.trim(), input: parts, response_format: fmt });
  const img = findMedia(it, 'image');
  if (!img) throw new Error('Gemini tidak mengembalikan gambar: ' + JSON.stringify(it).slice(0, 300));
  return { images: [{ url: await mediaURL(img, 'image') }] };
}

async function runVideo(input, job) {
  const dur = input.duration ? `${parseInt(input.duration, 10)} seconds long` : '';
  const ar = input.aspect_ratio || '9:16';
  const text = [input.prompt, dur && `The video is ${dur}.`, `Aspect ratio ${ar}.`].filter(Boolean).join(' ');
  const parts = [{ type: 'text', text }];
  const img = input.image_url || input.start_image_url;
  if (img) parts.push(await toInline(img));
  const model = $('#geminiVideoModel').value.trim();

  // Try the fullest request first, then simpler ones if Gemini rejects a field.
  const tries = [
    { model, input: parts, response_format: { type: 'video', aspect_ratio: ar }, background: true },
    { model, input: parts, response_format: { type: 'video' }, background: true },
    { model, input: parts, response_format: { type: 'video' } },
  ];
  let it, lastErr;
  for (const body of tries) {
    try { it = await gemini('', body); break; } catch (e) { lastErr = e; if (e.status !== 400) throw e; }
  }
  if (!it) throw lastErr;

  job.state = 'IN_PROGRESS';
  for (let n = 0; !findMedia(it, 'video'); n++) {
    const st = String(it.status || '').toLowerCase();
    if (/fail|cancel|error/.test(st) || (it.errors && it.errors.length))
      throw new Error('Gemini gagal: ' + JSON.stringify(it.errors || it.status).slice(0, 300));
    if (st === 'completed') throw new Error('Gemini selesai tanpa video: ' + JSON.stringify(it).slice(0, 300));
    if (n > 150) throw new Error('Gemini terlalu lama (lebih dari 10 menit).');
    await new Promise((r) => setTimeout(r, 4000));
    it = await gemini('/' + encodeURIComponent(it.id), null, 'GET');
  }
  return { video: { url: await mediaURL(findMedia(it, 'video'), 'video') } };
}

function startJob(model, input) {
  const id = String(++jobSeq);
  const job = { state: 'IN_QUEUE', out: null, error: null };
  jobs.set(id, job);
  const work = isAudioModel(model)
    ? Promise.resolve({ video: { url: input.video_url } }) // Omni already makes sound: keep the clip as it is
    : isImageModel(model) ? runImage(input) : runVideo(input, job);
  work.then((out) => { job.out = out; job.state = 'COMPLETED'; })
      .catch((e) => { job.error = e.message || String(e); job.state = 'FAILED'; });
  return id;
}

/* ---------- Answer the app's fal.ai calls ---------- */
window.fetch = async (resource, init = {}) => {
  const url = typeof resource === 'string' ? resource : resource?.url || '';
  if (useGemini() && url.startsWith('https://queue.fal.run/') && (init.method || 'GET').toUpperCase() === 'POST') {
    const model = url.slice('https://queue.fal.run/'.length);
    let input = {};
    try { input = JSON.parse(init.body || '{}'); } catch {}
    const id = startJob(model, input);
    return json({ request_id: id, status_url: `gemini-job:${id}:status`, response_url: `gemini-job:${id}:result` });
  }
  const m = /^gemini-job:(\d+):(status|result)$/.exec(url);
  if (m) {
    const job = jobs.get(m[1]);
    if (!job) return json({ status: 'FAILED', error: 'Pekerjaan tidak ditemukan.' });
    if (m[2] === 'status') return json({ status: job.state, error: job.error || undefined });
    return json(job.out || { detail: job.error || 'Belum selesai.' });
  }
  return realFetch(resource, init);
};
