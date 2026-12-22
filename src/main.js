import { FFmpeg } from '@ffmpeg/ffmpeg';
import { fetchFile, toBlobURL } from '@ffmpeg/util';
import './style.css';
import { CATEGORIES, STYLES, CAMERAS, AUTO_CAMERAS, SUB_STYLES } from './styles.js';

const $ = (s) => document.querySelector(s);

/* ---------- Tabs ---------- */
function switchTab(panel) {
  document.querySelectorAll('.tab').forEach((b) => b.classList.toggle('active', b.dataset.panel === panel));
  document.querySelectorAll('.panel').forEach((p) => (p.hidden = p.id !== panel));
  window.scrollTo({ top: 0, behavior: 'smooth' });
}
document.querySelectorAll('.tab').forEach((btn) =>
  btn.addEventListener('click', () => switchTab(btn.dataset.panel))
);

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* ---------- Settings (saved in localStorage) ---------- */
['falKey', 'modelT2V', 'modelI2V', 'modelImg', 'modelSfx'].forEach((id) => {
  const el = $('#' + id);
  const saved = localStorage.getItem(id);
  if (saved) el.value = saved;
  el.addEventListener('change', () => localStorage.setItem(id, el.value.trim()));
});

/* ---------- fal.ai queue API ---------- */
async function falRun(model, input, onStatus) {
  const out = await falRaw(model, input, onStatus);
  const url = out?.video?.url || out?.videos?.[0]?.url;
  if (!url) throw new Error('Tidak ada video di hasil: ' + JSON.stringify(out).slice(0, 300));
  return url;
}

async function falImage(model, input, onStatus) {
  const out = await falRaw(model, input, onStatus);
  const url = out?.images?.[0]?.url || out?.image?.url;
  if (!url) throw new Error('Tidak ada gambar di hasil: ' + JSON.stringify(out).slice(0, 300));
  return url;
}

async function falRaw(model, input, onStatus) {
  const key = $('#falKey').value.trim();
  if (!key) throw new Error('Isi FAL API key dulu di tab Pengaturan.');
  const headers = { Authorization: `Key ${key}`, 'Content-Type': 'application/json' };

  const res = await fetch(`https://queue.fal.run/${model}`, {
    method: 'POST',
    headers,
    body: JSON.stringify(input),
  });
  if (!res.ok) throw new Error(`Gagal mengirim (${res.status}): ${await res.text()}`);
  const { status_url, response_url } = await res.json();

  for (;;) {
    await new Promise((r) => setTimeout(r, 4000));
    const s = await (await fetch(status_url, { headers })).json();
    onStatus?.(s.status, s.queue_position);
    if (s.status === 'COMPLETED') break;
    if (s.status === 'FAILED' || s.error) throw new Error(s.error || 'Generate gagal.');
  }

  const out = await (await fetch(response_url, { headers })).json();
  if (out?.detail) throw new Error(typeof out.detail === 'string' ? out.detail : JSON.stringify(out.detail).slice(0, 300));
  return out;
}

const statusText = (s, pos) =>
  s === 'IN_QUEUE' ? `Antre${pos != null ? ' (posisi ' + pos + ')' : ''}...` :
  s === 'IN_PROGRESS' ? 'Sedang dibuat... (biasanya 1-5 menit)' : s;

/* ---------- Results gallery ---------- */
function addResult(url, label) {
  const card = document.createElement('div');
  card.className = 'card';
  card.innerHTML = `
    <video src="${url}" controls playsinline></video>
    <p>${label}</p>
    <div class="row">
      <a href="${url}" target="_blank" download>⬇️ Download</a>
      <button class="toEditor">✂️ Ke Editor</button>
    </div>`;
  card.querySelector('.toEditor').onclick = async (e) => {
    e.target.disabled = true;
    e.target.textContent = 'Mengambil...';
    try {
      const blob = await (await fetch(url)).blob();
      addClip(blob, label);
      e.target.textContent = '✅ Masuk editor';
    } catch (err) {
      e.target.textContent = 'Gagal, download manual';
    }
  };
  $('#results').prepend(card);
}

/* ---------- Animation ---------- */
const ANIM_STYLES = {
  anime: 'anime style, vibrant colors, clean line art, smooth 2D animation',
  pixar: '3D animated movie style, soft cinematic lighting, expressive cute characters',
  clay: 'claymation stop-motion style, handcrafted clay textures',
  motion: 'flat motion graphics, bold shapes, smooth transitions, clean background',
};

$('#animGo').onclick = async () => {
  const prompt = $('#animPrompt').value.trim();
  const st = $('#animStatus');
  if (!prompt) return (st.textContent = 'Tulis adegannya dulu.');
  const btn = $('#animGo');
  btn.disabled = true;
  try {
    st.textContent = 'Mengirim...';
    const url = await falRun(
      $('#modelT2V').value.trim(),
      {
        prompt: `${prompt}. ${ANIM_STYLES[$("#animStyle").value]}`,
        aspect_ratio: $('#animRatio').value,
        duration: $('#animDur').value,
      },
      (s, p) => (st.textContent = statusText(s, p))
    );
    st.textContent = '✅ Selesai!';
    addResult(url, 'Animasi: ' + prompt.slice(0, 40));
  } catch (err) {
    st.textContent = '❌ ' + err.message;
  } finally {
    btn.disabled = false;
  }
};

/* ---------- UGC ---------- */
const HOOKS = {
  excited: (p, b) => `Guys, aku nemu ${p} dan sumpah ini ngubah segalanya!`,
  honest: (p, b) => `Oke, review jujur ${p} setelah aku pakai sendiri.`,
  funny: (p, b) => `POV: kamu akhirnya nyobain ${p} dan nyesel kenapa nggak dari dulu 😂`,
};

$('#ugcScriptBtn').onclick = () => {
  const p = $('#ugcProduct').value.trim() || 'produk ini';
  const a = $('#ugcAudience').value.trim() || 'kamu';
  const b = $('#ugcBenefit').value.trim() || 'hasilnya kelihatan';
  const tone = $('#ugcTone').value;
  $('#ugcScript').value = [
    `[HOOK 0-3 dtk] ${HOOKS[tone](p, b)}`,
    `[MASALAH 3-7 dtk] Buat ${a}, aku tahu banget rasanya nyari solusi yang beneran works.`,
    `[SOLUSI 7-15 dtk] Nah, ${p} ini bikin ${b}. Cara pakainya gampang banget, lihat nih.`,
    `[BUKTI 15-22 dtk] Aku udah pakai sendiri dan bedanya kerasa.`,
    `[CTA 22-25 dtk] Cek link di bio sebelum promonya habis!`,
  ].join('\n');
};

const fileToDataURL = (file) =>
  new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(r.result);
    r.onerror = rej;
    r.readAsDataURL(file);
  });

$('#ugcGo').onclick = async () => {
  const st = $('#ugcStatus');
  const product = $('#ugcProduct').value.trim();
  if (!product) return (st.textContent = 'Isi nama produk dulu.');
  const btn = $('#ugcGo');
  btn.disabled = true;
  try {
    const prompt =
      `Authentic UGC-style vertical smartphone video, handheld selfie camera with slight shake, ` +
      `${$('#ugcPersona').value} in ${$('#ugcSetting').value}, talking to the camera ` +
      `${$('#ugcTone').value === 'funny' ? 'playfully' : 'enthusiastically'} while holding and showing ${product}, ` +
      `natural lighting, casual, realistic skin, social media ad, TikTok style`;
    const img = $('#ugcImage').files[0];
    const model = img ? $('#modelI2V').value.trim() : $('#modelT2V').value.trim();
    const input = { prompt, aspect_ratio: '9:16', duration: '5' };
    if (img) input.image_url = await fileToDataURL(img);

    st.textContent = 'Mengirim...';
    const url = await falRun(model, input, (s, p) => (st.textContent = statusText(s, p)));
    st.textContent = '✅ Selesai! Tambahkan voice over dari naskah di editor atau CapCut.';
    addResult(url, 'UGC: ' + product);
  } catch (err) {
    st.textContent = '❌ ' + err.message;
  } finally {
    btn.disabled = false;
  }
};

/* ---------- Templates (preset video settings) ---------- */
const FIELDS = {
  anim: ['animPrompt', 'animStyle', 'animRatio', 'animDur'],
  ugc: ['ugcProduct', 'ugcAudience', 'ugcBenefit', 'ugcTone', 'ugcPersona', 'ugcSetting', 'ugcScript'],
};

const BUILTIN_TEMPLATES = [
  {
    id: 'b-anime-intro', type: 'anim', emoji: '🌸', name: 'Intro anime channel',
    desc: 'Opening anime 5 detik untuk YouTube/TikTok',
    fields: { animPrompt: 'A cheerful anime girl with a headset waves at the camera in a neon-lit studio, sparkles and light trails swirl around, camera slowly zooms in', animStyle: 'anime', animRatio: '9:16', animDur: '5' },
  },
  {
    id: 'b-product-3d', type: 'anim', emoji: '🧴', name: 'Showcase produk 3D',
    desc: 'Produk berputar di panggung, gaya iklan premium',
    fields: { animPrompt: 'A sleek product bottle rotating slowly on a glossy pedestal, soft studio lights, floating particles, premium commercial look', animStyle: 'pixar', animRatio: '9:16', animDur: '5' },
  },
  {
    id: 'b-kids-story', type: 'anim', emoji: '📚', name: 'Cerita anak',
    desc: 'Adegan dongeng lucu bergaya claymation',
    fields: { animPrompt: 'A small clay rabbit and a turtle racing through a colorful forest, the turtle smiles and waves, gentle sunny morning', animStyle: 'clay', animRatio: '16:9', animDur: '10' },
  },
  {
    id: 'b-promo-motion', type: 'anim', emoji: '🏷️', name: 'Promo diskon',
    desc: 'Motion graphics untuk pengumuman sale',
    fields: { animPrompt: 'Bold shapes burst open to reveal a big sale badge, confetti and shopping bags pop in, energetic smooth transitions', animStyle: 'motion', animRatio: '1:1', animDur: '5' },
  },
  {
    id: 'b-ugc-skincare', type: 'ugc', emoji: '✨', name: 'UGC skincare',
    desc: 'Review jujur produk perawatan wajah',
    fields: { ugcProduct: 'Serum Vitamin C', ugcAudience: 'wanita 20-30 tahun dengan kulit kusam', ugcBenefit: 'wajah lebih cerah dalam 7 hari', ugcTone: 'honest', ugcPersona: 'young Indonesian woman in her 20s with natural makeup', ugcSetting: 'a bright bathroom with a mirror and soft daylight' },
  },
  {
    id: 'b-ugc-food', type: 'ugc', emoji: '🍜', name: 'UGC makanan',
    desc: 'Kreator heboh nyobain makanan/minuman',
    fields: { ugcProduct: 'Mie pedas level 5', ugcAudience: 'anak muda pecinta pedas', ugcBenefit: 'pedasnya nagih dan porsinya besar', ugcTone: 'excited', ugcPersona: 'young Indonesian man in his 20s wearing a casual t-shirt', ugcSetting: 'a cozy small eatery with warm lighting' },
  },
  {
    id: 'b-ugc-gadget', type: 'ugc', emoji: '🎧', name: 'UGC gadget',
    desc: 'Unboxing cepat dengan gaya lucu',
    fields: { ugcProduct: 'Earbuds wireless', ugcAudience: 'pekerja dan mahasiswa', ugcBenefit: 'baterai tahan 30 jam dan suara jernih', ugcTone: 'funny', ugcPersona: 'young Indonesian woman in her 20s with a hoodie', ugcSetting: 'a minimalist desk setup with LED lights' },
  },
];

const loadCustom = () => JSON.parse(localStorage.getItem('templates') || '[]');
const saveCustom = (list) => localStorage.setItem('templates', JSON.stringify(list));
const allTemplates = () => [...loadCustom(), ...BUILTIN_TEMPLATES];

function readFields(type) {
  return Object.fromEntries(FIELDS[type].map((id) => [id, $('#' + id).value]));
}

function applyTemplate(t) {
  FIELDS[t.type].forEach((id) => {
    if (t.fields[id] !== undefined) $('#' + id).value = t.fields[id];
    else if (id === 'ugcScript') $('#' + id).value = '';
  });
  if (t.type === 'ugc' && !$('#ugcScript').value.trim()) $('#ugcScriptBtn').click();
  switchTab(t.type);
}

function generateFromTemplate(t) {
  applyTemplate(t);
  (t.type === 'anim' ? $('#animGo') : $('#ugcGo')).click();
}

function saveAsTemplate(type) {
  const fields = readFields(type);
  const main = type === 'anim' ? fields.animPrompt : fields.ugcProduct;
  if (!main.trim()) {
    alert(type === 'anim' ? 'Tulis adegannya dulu.' : 'Isi nama produk dulu.');
    return;
  }
  const name = prompt('Nama template:', main.slice(0, 40));
  if (!name) return;
  const list = loadCustom();
  list.unshift({
    id: 'c-' + Date.now(), type, emoji: type === 'anim' ? '⭐' : '💾', name: name.trim(),
    desc: type === 'anim' ? 'Animasi buatanmu' : 'UGC buatanmu', fields, custom: true,
  });
  saveCustom(list);
  renderTemplates();
  const st = type === 'anim' ? $('#animStatus') : $('#ugcStatus');
  st.textContent = '💾 Tersimpan sebagai template "' + name.trim() + '"';
}

let tplFilter = 'all';
function renderTemplates() {
  const wrap = $('#tplList');
  const list = allTemplates().filter((t) => tplFilter === 'all' || t.type === tplFilter || (tplFilter === 'custom' && t.custom));
  wrap.innerHTML = '';
  list.forEach((t) => {
    const el = document.createElement('div');
    el.className = 'tpl';
    el.innerHTML = `
      <div class="tpl-top">
        <span class="tpl-emoji">${esc(t.emoji)}</span>
        <span class="tpl-badge">${t.type === 'anim' ? 'Animasi' : 'UGC'}${t.custom ? ' · Milikku' : ''}</span>
      </div>
      <h3>${esc(t.name)}</h3>
      <p>${esc(t.desc)}</p>
      <div class="tpl-actions">
        <button class="btn primary go">⚡ Generate</button>
        <button class="btn use">✏️ Atur dulu</button>
        ${t.custom ? '<button class="btn del" title="Hapus">🗑️</button>' : ''}
      </div>`;
    el.querySelector('.go').onclick = () => generateFromTemplate(t);
    el.querySelector('.use').onclick = () => applyTemplate(t);
    const del = el.querySelector('.del');
    if (del) del.onclick = () => {
      if (!confirm('Hapus template "' + t.name + '"?')) return;
      saveCustom(loadCustom().filter((x) => x.id !== t.id));
      renderTemplates();
    };
    wrap.appendChild(el);
  });
  if (!list.length) wrap.innerHTML = '<p class="hint">Belum ada template di sini. Simpan pengaturan dari tab Animasi atau UGC.</p>';
}

document.querySelectorAll('.chip').forEach((c) =>
  c.addEventListener('click', () => {
    tplFilter = c.dataset.filter;
    document.querySelectorAll('.chip').forEach((x) => x.classList.toggle('active', x === c));
    renderTemplates();
  })
);
$('#animSave').onclick = () => saveAsTemplate('anim');
$('#ugcSave').onclick = () => saveAsTemplate('ugc');
renderTemplates();

/* ---------- Style gallery ---------- */
const previews = JSON.parse(localStorage.getItem('stylePreviews') || '{}');
let styleCat = 'all';
let currentStyle = null;

const catOf = (id) => CATEGORIES.find((c) => c.id === id) || {};
const styleById = (id) => STYLES.find((s) => s.id === id) || STYLES[0];
const sfxOf = (s) => s.sfx || catOf(s.cat).sfx || '';
const fillPrompt = (s, topic) => s.prompt.replace('{topic}', topic.trim() || '[topik kamu]');

function renderStyleCats() {
  const wrap = $('#styleCats');
  const items = [{ id: 'all', name: 'Semua', n: STYLES.length }, ...CATEGORIES.map((c) => ({ ...c, n: STYLES.filter((s) => s.cat === c.id).length }))];
  wrap.innerHTML = items.map((c) => `<button class="chip${c.id === styleCat ? ' active' : ''}" data-cat="${c.id}">${esc(c.name)} <b>${c.n}</b></button>`).join('');
  wrap.querySelectorAll('.chip').forEach((b) => b.addEventListener('click', () => { styleCat = b.dataset.cat; renderStyleCats(); renderStyles(); }));
  $('#styleCatDesc').textContent = catOf(styleCat).desc || '';
}

function renderStyles() {
  const q = $('#styleSearch').value.trim().toLowerCase();
  const list = STYLES.filter((s) => (styleCat === 'all' || s.cat === styleCat) &&
    (!q || [s.name, s.desc, catOf(s.cat).name, s.prompt].join(' ').toLowerCase().includes(q)));
  const grid = $('#styleGrid');
  grid.innerHTML = '';
  list.forEach((s) => {
    const card = document.createElement('button');
    card.className = 'style-card';
    const pv = previews[s.id];
    card.innerHTML = `
      <div class="sc-thumb" style="background: linear-gradient(160deg, ${s.colors[0]}, ${s.colors[1]})">
        ${pv ? `<video src="${esc(pv)}" muted loop playsinline preload="metadata"></video>` : `<span class="sc-emoji">${s.emoji}</span>`}
        <span class="sc-play">▶</span>
      </div>
      <div class="sc-text"><strong>${esc(s.name)}</strong><span>${esc(s.desc)}</span></div>`;
    const v = card.querySelector('video');
    if (v) {
      card.addEventListener('mouseenter', () => v.play().catch(() => {}));
      card.addEventListener('mouseleave', () => { v.pause(); v.currentTime = 0; });
    }
    card.addEventListener('click', () => openStyle(s));
    grid.appendChild(card);
  });
  $('#styleEmpty').hidden = list.length > 0;
}

function openStyle(s) {
  currentStyle = s;
  $('#smName').textContent = s.name;
  $('#smDesc').textContent = s.desc;
  $('#smCat').textContent = catOf(s.cat).name;
  $('#smPrompt').value = fillPrompt(s, $('#smTopic').value);
  $('#smStatus').textContent = '';
  const pv = previews[s.id];
  $('#smPreview').style.background = `linear-gradient(160deg, ${s.colors[0]}, ${s.colors[1]})`;
  $('#smPreview').innerHTML = pv
    ? `<video src="${esc(pv)}" autoplay muted loop playsinline controls></video>`
    : `<div class="sm-empty"><span>${s.emoji}</span><small>Belum ada cuplikan. Generate sekali dan videonya jadi sampul gaya ini.</small></div>`;
  $('#styleModal').hidden = false;
  document.body.style.overflow = 'hidden';
}

function closeStyle() {
  $('#styleModal').hidden = true;
  document.body.style.overflow = '';
  $('#smPreview').innerHTML = '';
}

$('#styleSearch').addEventListener('input', renderStyles);
$('#smClose').onclick = closeStyle;
$('#styleModal').addEventListener('click', (e) => { if (e.target.id === 'styleModal') closeStyle(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('#styleModal').hidden) closeStyle(); });
$('#smTopic').addEventListener('input', () => { if (currentStyle) $('#smPrompt').value = fillPrompt(currentStyle, $('#smTopic').value); });

$('#smCopy').onclick = async () => {
  try { await navigator.clipboard.writeText($('#smPrompt').value); $('#smStatus').textContent = '📋 Prompt disalin'; }
  catch { $('#smPrompt').select(); $('#smStatus').textContent = 'Tekan Ctrl+C untuk menyalin'; }
};

$('#smSave').onclick = () => {
  const s = currentStyle;
  const name = prompt('Nama template:', s.name + ($('#smTopic').value ? ' · ' + $('#smTopic').value.slice(0, 30) : ''));
  if (!name) return;
  const list = loadCustom();
  list.unshift({ id: 'c-' + Date.now(), type: 'anim', emoji: s.emoji, name: name.trim(), desc: 'Gaya ' + s.name, custom: true,
    fields: { animPrompt: $('#smPrompt').value, animStyle: 'motion', animRatio: $('#smRatio').value, animDur: $('#smDur').value } });
  saveCustom(list);
  renderTemplates();
  $('#smStatus').textContent = '💾 Tersimpan di menu Template';
};

$('#smStudio').onclick = () => {
  setStudioStyle(currentStyle.id);
  if ($('#smTopic').value.trim()) $('#stTopic').value = $('#smTopic').value.trim();
  closeStyle();
  switchTab('studio');
};

$('#smGo').onclick = async () => {
  const s = currentStyle;
  const st = $('#smStatus');
  if (!$('#smTopic').value.trim()) return (st.textContent = 'Isi topiknya dulu.');
  const btn = $('#smGo');
  btn.disabled = true;
  try {
    st.textContent = 'Mengirim...';
    const url = await falRun($('#modelT2V').value.trim(),
      { prompt: $('#smPrompt').value, aspect_ratio: $('#smRatio').value, duration: $('#smDur').value },
      (x, p) => (st.textContent = statusText(x, p)));
    previews[s.id] = url;
    localStorage.setItem('stylePreviews', JSON.stringify(previews));
    addResult(url, s.name + ': ' + $('#smTopic').value.slice(0, 40));
    st.textContent = '✅ Selesai! Videonya ada di Hasil kamu dan jadi sampul gaya ini.';
    if (currentStyle === s && !$('#styleModal').hidden) openStyle(s);
    renderStyles();
  } catch (err) {
    st.textContent = '❌ ' + err.message;
  } finally {
    btn.disabled = false;
  }
};

$('#styleCount').textContent = STYLES.length;
renderStyleCats();
renderStyles();

/* ---------- Studio (consistent multi-scene production) ---------- */
const studio = { charImg: '', prodImg: '' };

$('#stStyle').innerHTML = CATEGORIES.map((c) =>
  `<optgroup label="${esc(c.name)}">${STYLES.filter((s) => s.cat === c.id).map((s) => `<option value="${s.id}">${s.emoji} ${esc(s.name)}</option>`).join('')}</optgroup>`).join('');
$('#stCam').innerHTML = CAMERAS.map((c) => `<option value="${c.id}">${esc(c.name)}</option>`).join('');
const subOptions = Object.entries(SUB_STYLES).map(([k, v]) => `<option value="${k}">${esc(v.name)}</option>`).join('');
$('#stSub').innerHTML = subOptions;
$('#subStyle').innerHTML = subOptions;
$('#stSub').value = 'tiktok';

function setStudioStyle(id) {
  $('#stStyle').value = id;
  $('#stSfxPrompt').value = sfxOf(styleById(id));
  if (styleById(id).cat === 'ads' && $('#stKind').value === 'anim') $('#stKind').value = id === 'storytime' || id === 'chat-hp' ? 'ugc-talk' : 'ugc-product';
  updateKind();
}

function updateKind() {
  $('#stProdBox').hidden = $('#stKind').value !== 'ugc-product';
}

function updateSubPreview() {
  const k = $('#stSub').value;
  const el = $('#stSubPreview');
  el.className = 'sub-preview sub-' + k;
  el.hidden = k === 'none';
}

function showRef(box, url, icon) {
  box.innerHTML = url ? `<img src="${esc(url)}" alt="" />` : `<span>${icon}</span>`;
}

const countScenes = () => $('#stScript').value.split('\n').map((l) => l.trim()).filter(Boolean);
$('#stScript').addEventListener('input', () => ($('#stSceneCount').textContent = countScenes().length + ' adegan'));
$('#stStyle').onchange = () => setStudioStyle($('#stStyle').value);
$('#stKind').onchange = updateKind;
$('#stSub').onchange = updateSubPreview;
$('#stOpenGallery').onclick = () => switchTab('styles');

// Shrink uploaded images so they fit in localStorage kits and upload fast.
function imageToDataURL(file, max = 1024) {
  return new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * k);
      c.height = Math.round(img.height * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(img.src);
      res(c.toDataURL('image/jpeg', 0.88));
    };
    img.onerror = rej;
    img.src = URL.createObjectURL(file);
  });
}

$('#stCharFile').onchange = async (e) => {
  if (!e.target.files[0]) return;
  studio.charImg = await imageToDataURL(e.target.files[0]);
  showRef($('#stCharImg'), studio.charImg, '👤');
};
$('#stProdFile').onchange = async (e) => {
  if (!e.target.files[0]) return;
  studio.prodImg = await imageToDataURL(e.target.files[0]);
  showRef($('#stProdImg'), studio.prodImg, '📦');
};

$('#stCharGen').onclick = async () => {
  const desc = $('#stCharDesc').value.trim();
  if (!desc) return alert('Tulis dulu deskripsi karakternya.');
  const s = styleById($('#stStyle').value);
  const btn = $('#stCharGen');
  btn.disabled = true;
  btn.textContent = 'Membuat...';
  try {
    const ratio = $('#stRatio').value;
    studio.charImg = await falImage($('#modelImg').value.trim(), {
      prompt: `Character reference, ${desc}, full upper body, facing camera, neutral friendly expression, clear face, ${s.prompt.split('.')[0]}`,
      image_size: ratio === '16:9' ? 'landscape_16_9' : ratio === '1:1' ? 'square_hd' : 'portrait_16_9',
    });
    showRef($('#stCharImg'), studio.charImg, '👤');
  } catch (err) {
    alert('Gagal membuat karakter: ' + err.message);
  } finally {
    btn.disabled = false;
    btn.textContent = '✨ Buat gambar karakter';
  }
};

$('#stScriptGen').onclick = () => {
  const t = $('#stTopic').value.trim() || 'topik ini';
  const p = $('#stProdDesc').value.trim() || 'produk ini';
  const kind = $('#stKind').value;
  const lines = kind === 'ugc-product' ? [
    `Jujur, aku skeptis banget sama ${p} awalnya.`,
    `Masalahku: ${t}.`,
    `Terus aku coba ${p}, cara pakainya gampang banget.`,
    `Seminggu kemudian bedanya kerasa, serius.`,
    `Kalau kamu ngalamin hal yang sama, cek link di bio.`,
  ] : kind === 'ugc-talk' ? [
    `Oke aku mau cerita soal ${t}, dan ini bikin aku kaget.`,
    `Jadi awalnya semuanya kelihatan biasa aja.`,
    `Sampai akhirnya aku sadar satu hal penting.`,
    `Ternyata kuncinya sederhana banget.`,
    `Kamu pernah ngalamin juga? Tulis di komentar ya.`,
  ] : [
    `Pernah kepikiran, ${t}?`,
    `Semuanya berawal dari satu hal kecil.`,
    `Lalu sesuatu yang tak terduga terjadi.`,
    `Dan inilah alasan sebenarnya.`,
    `Sekarang kamu tahu, bagikan ke temanmu.`,
  ];
  $('#stScript').value = lines.join('\n');
  $('#stSceneCount').textContent = lines.length + ' adegan';
};

// Kits: save everything that keeps a series consistent.
const loadKits = () => JSON.parse(localStorage.getItem('kits') || '[]');
function renderKits() {
  $('#stKits').innerHTML = '<option value="">📚 Kit tersimpan...</option>' + loadKits().map((k, i) => `<option value="${i}">${esc(k.name)}</option>`).join('');
}
$('#stKitSave').onclick = () => {
  const name = prompt('Nama kit (misalnya: Seri Horor Kampung, Brand Serum Glow):');
  if (!name) return;
  const kit = { name: name.trim(), style: $('#stStyle').value, kind: $('#stKind').value, charDesc: $('#stCharDesc').value,
    charImg: studio.charImg, prodDesc: $('#stProdDesc').value, prodImg: studio.prodImg, cam: $('#stCam').value,
    ratio: $('#stRatio').value, sub: $('#stSub').value, dur: $('#stDur').value, sfx: $('#stSfx').checked, sfxPrompt: $('#stSfxPrompt').value };
  const kits = loadKits().filter((k) => k.name !== kit.name);
  kits.unshift(kit);
  try { localStorage.setItem('kits', JSON.stringify(kits)); } catch { return alert('Penyimpanan browser penuh. Hapus beberapa kit atau pakai gambar lebih kecil.'); }
  renderKits();
};
$('#stKits').onchange = () => {
  const k = loadKits()[$('#stKits').value];
  if (!k) return;
  setStudioStyle(k.style);
  $('#stKind').value = k.kind; $('#stCharDesc').value = k.charDesc; $('#stProdDesc').value = k.prodDesc;
  $('#stCam').value = k.cam; $('#stRatio').value = k.ratio; $('#stSub').value = k.sub; $('#stDur').value = k.dur || '5';
  $('#stSfx').checked = k.sfx; $('#stSfxPrompt').value = k.sfxPrompt;
  studio.charImg = k.charImg || ''; studio.prodImg = k.prodImg || '';
  showRef($('#stCharImg'), studio.charImg, '👤'); showRef($('#stProdImg'), studio.prodImg, '📦');
  updateKind(); updateSubPreview();
};

function cameraFor(i) {
  const id = $('#stCam').value === 'auto' ? AUTO_CAMERAS[i % AUTO_CAMERAS.length] : $('#stCam').value;
  return CAMERAS.find((c) => c.id === id).prompt;
}

function buildScenePrompt(line, i) {
  const s = styleById($('#stStyle').value);
  const kind = $('#stKind').value;
  const who = $('#stCharDesc').value.trim();
  const prod = $('#stProdDesc').value.trim();
  const parts = [fillPrompt(s, line)];
  if (kind === 'anim' && who) parts.push(`Main character: ${who}.`);
  if (kind === 'ugc-product') parts.push(`Authentic UGC creator video: ${who || 'a young Indonesian creator'} talks to the camera and shows the product: ${prod || 'the product'}. Keep the product's exact shape, colors, label and logo.`);
  if (kind === 'ugc-talk') parts.push(`Authentic UGC creator video without any product: ${who || 'a young Indonesian creator'} talks naturally to the camera, expressive and relatable.`);
  parts.push(`Camera: ${cameraFor(i)}.`);
  parts.push('Keep the same character face, hairstyle, outfit, color palette and lighting in every shot, consistent with the reference image. No on-screen text.');
  return parts.join(' ');
}

function logLine(text, cls = '') {
  const li = document.createElement('li');
  li.className = cls;
  li.textContent = text;
  $('#stLog').appendChild(li);
  return li;
}

$('#stGo').onclick = async () => {
  const scenes = countScenes();
  if (!scenes.length) return alert('Tulis naskahnya dulu (1 baris = 1 adegan).');
  if (!$('#falKey').value.trim()) return alert('Isi FAL API key dulu di Pengaturan.');
  const kind = $('#stKind').value;
  const ref = kind === 'ugc-product' ? studio.prodImg || studio.charImg : studio.charImg;
  const model = ref ? $('#modelI2V').value.trim() : $('#modelT2V').value.trim();
  const ratio = $('#stRatio').value;
  const dur = $('#stDur').value;
  const btn = $('#stGo');
  btn.disabled = true;
  $('#stLog').innerHTML = '';
  if (!ref) logLine('ℹ️ Tanpa gambar referensi: konsistensi hanya dari prompt. Tambahkan karakter atau produk supaya lebih konsisten.', 'warn');

  // Scenes are generated in parallel; results keep the script order.
  const results = await Promise.all(scenes.map(async (line, i) => {
    const li = logLine(`Adegan ${i + 1}: mengirim...`);
    try {
      const input = { prompt: buildScenePrompt(line, i), aspect_ratio: ratio, duration: dur };
      if (ref) { input.image_url = ref; input.start_image_url = ref; }
      let url = await falRun(model, input, (x, p) => (li.textContent = `Adegan ${i + 1}: ${statusText(x, p)}`));
      if ($('#stSfx').checked) {
        li.textContent = `Adegan ${i + 1}: menambahkan SFX...`;
        try {
          url = await falRun($('#modelSfx').value.trim(), { video_url: url, prompt: `${$('#stSfxPrompt').value}. Scene: ${line}`, duration: +dur });
        } catch (err) {
          li.textContent = `Adegan ${i + 1}: SFX gagal (${err.message}), video tetap dipakai tanpa SFX`;
        }
      }
      addResult(url, `Adegan ${i + 1}: ${line.slice(0, 40)}`);
      li.textContent = `✅ Adegan ${i + 1} selesai`;
      li.className = 'ok';
      return { url, line, i };
    } catch (err) {
      li.textContent = `❌ Adegan ${i + 1}: ${err.message}`;
      li.className = 'err';
      return null;
    }
  }));

  const done = results.filter(Boolean);
  if (!done.length) { btn.disabled = false; return logLine('Tidak ada adegan yang berhasil. Cek API key dan nama model di Pengaturan.', 'err'); }

  logLine('Mengambil video untuk digabung...');
  clips.splice(0, clips.length);
  for (const r of done) {
    const blob = await (await fetch(r.url)).blob();
    await addClip(blob, `Adegan ${r.i + 1}`, r.line);
  }
  $('#ratio').value = ratio;
  $('#subStyle').value = $('#stSub').value;
  logLine(`🎞️ ${done.length} adegan masuk Editor. Menggabungkan dengan subtitle...`);
  btn.disabled = false;
  switchTab('edit');
  $('#renderBtn').click();
};

renderKits();
setStudioStyle(STYLES[0].id);
updateSubPreview();

/* ---------- Clip editor ---------- */
const clips = [];

function addClip(blob, name, caption = '') {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(blob);
    const v = document.createElement('video');
    v.preload = 'metadata';
    v.src = url;
    v.onloadedmetadata = () => {
      const d = Math.round(v.duration * 10) / 10;
      clips.push({ id: crypto.randomUUID(), name, blob, url, duration: d, start: 0, end: d, caption });
      renderClips();
      resolve();
    };
    v.onerror = () => resolve();
  });
}

$('#clipInput').onchange = (e) => {
  [...e.target.files].forEach((f) => addClip(f, f.name));
  e.target.value = '';
};

function renderClips() {
  const list = $('#clipList');
  list.innerHTML = '';
  clips.forEach((c, i) => {
    const el = document.createElement('div');
    el.className = 'clip';
    el.innerHTML = `
      <video src="${c.url}" muted playsinline></video>
      <div class="clip-info">
        <strong>${i + 1}. ${esc(c.name)}</strong> <small>(${c.duration} dtk)</small>
        <input class="cap" placeholder="Subtitle untuk klip ini (opsional)" value="${esc(c.caption || '')}" />
        <div class="row">
          <label>Mulai <input type="number" step="0.1" min="0" max="${c.duration}" value="${c.start}" class="s" /></label>
          <label>Selesai <input type="number" step="0.1" min="0" max="${c.duration}" value="${c.end}" class="e" /></label>
        </div>
        <div class="row">
          <button class="up">⬆️</button><button class="down">⬇️</button><button class="del">🗑️</button>
        </div>
      </div>`;
    const preview = el.querySelector('video');
    el.querySelector('.cap').oninput = (e) => (c.caption = e.target.value);
    el.querySelector('.s').onchange = (e) => {
      c.start = Math.max(0, Math.min(+e.target.value, c.end - 0.1));
      preview.currentTime = c.start;
    };
    el.querySelector('.e').onchange = (e) => {
      c.end = Math.min(c.duration, Math.max(+e.target.value, c.start + 0.1));
    };
    el.querySelector('.up').onclick = () => { if (i > 0) { [clips[i - 1], clips[i]] = [clips[i], clips[i - 1]]; renderClips(); } };
    el.querySelector('.down').onclick = () => { if (i < clips.length - 1) { [clips[i + 1], clips[i]] = [clips[i], clips[i + 1]]; renderClips(); } };
    el.querySelector('.del').onclick = () => { URL.revokeObjectURL(c.url); clips.splice(i, 1); renderClips(); };
    preview.onmouseenter = () => { preview.currentTime = c.start; preview.play(); };
    preview.onmouseleave = () => preview.pause();
    list.appendChild(el);
  });
}

/* ---------- ffmpeg.wasm ---------- */
let ffmpeg;
let logBuf = '';

async function getFFmpeg() {
  if (ffmpeg) return ffmpeg;
  const ff = new FFmpeg();
  ff.on('log', ({ message }) => { logBuf += message + '\n'; });
  ff.on('progress', ({ progress }) => { $('#renderProg').value = Math.max(0, Math.min(1, progress)); });
  const base = 'https://unpkg.com/@ffmpeg/core@0.12.6/dist/esm';
  await ff.load({
    coreURL: await toBlobURL(`${base}/ffmpeg-core.js`, 'text/javascript'),
    wasmURL: await toBlobURL(`${base}/ffmpeg-core.wasm`, 'application/wasm'),
  });
  ffmpeg = ff;
  return ff;
}

const SIZES = { '9:16': [720, 1280], '16:9': [1280, 720], '1:1': [1080, 1080] };

// Subtitles: the caption is split into short chunks shown one after another (TikTok style).
const loadedFonts = new Set();
async function ensureFont(ff, key) {
  if (loadedFonts.has(key)) return;
  const url = 'https://raw.githubusercontent.com/google/fonts/main/ofl/' + SUB_STYLES[key].font;
  await ff.writeFile(`font_${key}.ttf`, await fetchFile(url));
  loadedFonts.add(key);
}

async function subtitleFilters(ff, idx, caption, seconds, key, W, H) {
  const st = SUB_STYLES[key];
  if (!st || !st.font || !caption.trim()) return '';
  await ensureFont(ff, key);
  const words = caption.trim().split(/\s+/);
  const chunks = [];
  for (let i = 0; i < words.length; i += st.words) chunks.push(words.slice(i, i + st.words).join(' '));
  const per = seconds / chunks.length;
  const size = Math.round(Math.min(W, H) * st.size);
  let out = '';
  for (let j = 0; j < chunks.length; j++) {
    const file = `sub_${idx}_${j}.txt`;
    await ff.writeFile(file, st.upper ? chunks[j].toUpperCase() : chunks[j]);
    const a = (j * per).toFixed(3);
    const b = ((j + 1) * per).toFixed(3);
    out += `,drawtext=fontfile=font_${key}.ttf:textfile=${file}:fontsize=${size}:${st.look}:x=(w-text_w)/2:y=${st.y}-text_h/2:enable='between(t,${a},${b})'`;
  }
  return out;
}

$('#renderBtn').onclick = async () => {
  const st = $('#editStatus');
  if (!clips.length) return (st.textContent = 'Tambahkan klip dulu.');
  const btn = $('#renderBtn');
  const prog = $('#renderProg');
  btn.disabled = true;
  prog.hidden = false;
  try {
    st.textContent = 'Menyiapkan mesin edit (pertama kali agak lama)...';
    const ff = await getFFmpeg();
    const [W, H] = SIZES[$('#ratio').value];
    const vf = `scale=${W}:${H}:force_original_aspect_ratio=decrease,pad=${W}:${H}:(ow-iw)/2:(oh-ih)/2,setsar=1,fps=30`;
    const list = [];

    for (let i = 0; i < clips.length; i++) {
      const c = clips[i];
      st.textContent = `Memproses klip ${i + 1} dari ${clips.length}...`;
      const inName = `in${i}`;
      await ff.writeFile(inName, await fetchFile(c.blob));

      logBuf = '';
      await ff.exec(['-hide_banner', '-i', inName]); // just probes; "fails" without output, that's fine
      const hasAudio = /Stream .*Audio:/.test(logBuf);

      const subs = await subtitleFilters(ff, i, c.caption || '', c.end - c.start, $('#subStyle').value, W, H);
      const args = ['-ss', String(c.start), '-to', String(c.end), '-i', inName];
      if (!hasAudio) args.push('-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=stereo');
      args.push(
        '-vf', vf + subs,
        '-map', '0:v:0', '-map', hasAudio ? '0:a:0' : '1:a:0', '-shortest',
        '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p',
        '-c:a', 'aac', '-ar', '44100', '-ac', '2',
        `p${i}.mp4`
      );
      const code = await ff.exec(args);
      if (code !== 0) throw new Error(`Klip ${i + 1} gagal diproses. Cek formatnya.`);
      await ff.deleteFile(inName);
      list.push(`file 'p${i}.mp4'`);
    }

    st.textContent = 'Menggabungkan...';
    await ff.writeFile('list.txt', list.join('\n'));
    let code = await ff.exec(['-f', 'concat', '-safe', '0', '-i', 'list.txt', '-c', 'copy', 'joined.mp4']);
    if (code !== 0) throw new Error('Gagal menggabungkan klip.');
    let outName = 'joined.mp4';

    const music = $('#music').files[0];
    if (music) {
      st.textContent = 'Menambahkan musik...';
      await ff.writeFile('music', await fetchFile(music));
      const vol = $('#musicVol').value;
      code = await ff.exec([
        '-i', 'joined.mp4', '-i', 'music',
        '-filter_complex', `[1:a]volume=${vol}[m];[0:a][m]amix=inputs=2:duration=first:dropout_transition=0[a]`,
        '-map', '0:v', '-map', '[a]', '-c:v', 'copy', '-c:a', 'aac', 'final.mp4',
      ]);
      if (code !== 0) throw new Error('Gagal menambahkan musik.');
      outName = 'final.mp4';
    }

    const data = await ff.readFile(outName);
    const url = URL.createObjectURL(new Blob([data.buffer], { type: 'video/mp4' }));
    $('#finalOut').innerHTML = `
      <video src="${url}" controls playsinline></video>
      <a class="primary" href="${url}" download="video-final.mp4">⬇️ Download video-final.mp4</a>`;
    st.textContent = '✅ Selesai!';

    // clean up the virtual disk
    for (let i = 0; i < clips.length; i++) await ff.deleteFile(`p${i}.mp4`).catch(() => {});
    for (const f of ['list.txt', 'joined.mp4', 'final.mp4', 'music']) await ff.deleteFile(f).catch(() => {});
  } catch (err) {
    st.textContent = '❌ ' + err.message;
  } finally {
    btn.disabled = false;
    prog.hidden = true;
  }
};
