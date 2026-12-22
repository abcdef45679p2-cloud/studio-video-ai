// Gallery of video styles. Each prompt uses {topic} as the placeholder.
// sfx: default sound-effect prompt for the SFX step (falls back to the category's).
export const CATEGORIES = [
  { id: 'motion', name: 'Motion 2D', desc: 'Video penjelasan 2D: sejarah, sains, uang, cerita.', sfx: 'whooshes, soft pops, paper rustle and UI clicks, subtle risers' },
  { id: '3d', name: 'Animasi 3D', desc: 'Dunia 3D stylized: voxel, kertas, plastisin, miniatur.', sfx: 'playful foley, soft impacts, light ambience, whoosh transitions' },
  { id: 'cine', name: 'Sinematik', desc: 'Nuansa film: dokumenter, horor, noir, nostalgia.', sfx: 'cinematic ambience, deep booms, atmospheric tension' },
  { id: 'ads', name: 'Iklan & UGC', desc: 'Konten jualan dan kreator: produk, unboxing, testimoni, storytime.', sfx: 'natural room ambience, satisfying clicks, upbeat pops and swooshes' },
];

const s = (id, cat, name, emoji, colors, desc, prompt, sfx) => ({ id, cat, name, emoji, colors, desc, prompt, sfx });

export const STYLES = [
  // ---------- Motion 2D ----------
  s('dosir', 'motion', 'DOSIR', '🗂️', ['#7c5a3a', '#2b1d12'], 'Sejarah dibongkar seperti map rahasia di meja detektif',
    '2D motion graphics styled as an old case file on a detective desk: manila folders, polaroid photos, red string linking clues, typewriter labels, warm desk lamp light. Story: {topic}', 'paper shuffling, typewriter clacks, camera shutter, low suspense drone'),
  s('cetak-biru', 'motion', 'CETAK BIRU', '📐', ['#1e3a8a', '#0b1640'], 'Cara kerja mesin digambar sendiri di kertas biru teknik',
    'Technical blueprint animation: white line drawings on deep blue paper draw themselves, labeled parts, measurement arrows, smooth moves across the sheet. Subject: {topic}', 'pencil scratching, mechanical clicks, soft machine hum'),
  s('coretan', 'motion', 'CORETAN', '✏️', ['#f5f0e6', '#c9bfa8'], 'Perasaan dan kebiasaan dicoret hidup di buku catatan',
    'Hand-drawn ink doodle animation on lined notebook paper, wobbly lines that come alive, simple cute characters, handwritten notes and arrows. Theme: {topic}', 'pen scribbles, page flips, cute boings'),
  s('swiss', 'motion', 'SWISS', '🔢', ['#ef4444', '#111111'], 'Angka raksasa dan blok warna tegas ala poster Swiss',
    'Swiss poster style motion graphics: huge bold numbers, strict grid, flat red black and white color blocks, crisp kinetic typography, snappy transitions. Data story: {topic}'),
  s('wayang', 'motion', 'WAYANG', '🪔', ['#f59e0b', '#3b1d06'], 'Legenda Nusantara dimainkan di layar wayang yang menyala',
    'Indonesian shadow puppet (wayang kulit) style: intricate leather puppets cast shadows on a glowing cloth screen, flickering oil lamp, traditional ornaments. Legend: {topic}', 'gamelan accents, flickering flame, wooden knocks'),
  s('vhs', 'motion', 'VHS 90-AN', '📼', ['#6d28d9', '#0f172a'], 'Siaran TV lawas lengkap dengan noise, PLAY dan REW',
    '1990s VHS TV broadcast look: scan lines, color bleeding, tracking noise, on-screen PLAY and REW text, retro news graphics. Segment about: {topic}', 'tape hiss, VCR mechanical clicks, static bursts'),
  s('rpg', 'motion', 'RPG 16-BIT', '🎮', ['#16a34a', '#052e16'], 'Kebiasaan hidup jadi quest game piksel, naik level tiap langkah',
    '16-bit pixel art RPG game style: a small hero walks a tile map, dialogue boxes, health and XP bars, level-up effects. Quest: {topic}', '8-bit blips, coin pickups, level-up jingle'),
  s('titik', 'motion', 'TITIK', '⚪', ['#0ea5e9', '#082f49'], 'Ribuan titik, satu titik satu unit. Statistik jadi terasa',
    'Data visualization with thousands of small dots on a dark background, each dot one unit, dots split, flow and regroup to show proportions, clean labels. Statistic: {topic}'),

  // ---------- Animasi 3D ----------
  s('balok', '3d', 'BALOK', '🧊', ['#22c55e', '#14532d'], 'Dunia miniatur dari balok voxel yang hidup seperti film',
    '3D voxel art world made of tiny cubes, cinematic lighting, depth of field, little voxel characters moving, smooth camera dolly. Scene: {topic}'),
  s('kertas', '3d', 'KERTAS', '📜', ['#fbbf24', '#78350f'], 'Diorama kertas buatan tangan yang bergerak seperti film pendek',
    'Handcrafted paper diorama in 3D, layered cut paper with visible texture and soft shadows, pop-up elements unfold, warm stop-motion feel. Story: {topic}', 'paper folding, crinkles, soft pops'),
  s('mini-kota', '3d', 'MINI KOTA', '🏙️', ['#38bdf8', '#1e3a8a'], 'Kota isometrik mungil yang berubah karena satu "bagaimana kalau"',
    'Isometric miniature city in tilt-shift 3D, tiny cars and people, the city transforms over time, soft daylight, toy-like materials. What if: {topic}', 'tiny city ambience, toy car horns, construction clinks'),
  s('lidi-3d', '3d', 'LIDI 3D', '🕴️', ['#a3a3a3', '#262626'], 'Tokoh lidi memerankan cerita di dunia 3D, kamera tak pernah diam',
    'Minimal stick figure characters acting in a stylized 3D world, expressive poses, continuous moving camera, soft global illumination. Short story: {topic}'),
  s('plastisin', '3d', 'PLASTISIN', '🏺', ['#fb923c', '#7c2d12'], 'Dunia plastisin buatan tangan, hangat seperti film clay',
    'Claymation stop-motion style, handmade plasticine characters with fingerprints visible, cozy set, slight frame jitter, warm lighting. Scene: {topic}', 'squishy clay sounds, cartoon footsteps, gentle ambience'),
  s('kapsul-waktu', '3d', 'KAPSUL WAKTU', '⏳', ['#c084fc', '#3b0764'], 'Satu benda berevolusi dari zaman ke zaman di depan kamera',
    'A single object evolves through history in one continuous 3D shot, era labels appear, materials morph from ancient to futuristic, museum lighting. Object: {topic}', 'time-warp whooshes, clock ticks, morphing shimmer'),
  s('belah', '3d', 'BELAH', '🔪', ['#f43f5e', '#4c0519'], 'Benda dibelah dua, terlihat cara kerja di dalamnya',
    '3D cutaway cross-section animation: the object splits open to reveal labeled internal parts working, clean studio background, smooth orbit camera. Object: {topic}', 'mechanical splitting, gears turning, servo whirs'),
  s('antariksa', '3d', 'ANTARIKSA', '🪐', ['#6366f1', '#020617'], 'Langit dan antariksa seindah buku sains bergambar',
    'Illustrated science-book style space scene in 3D, glowing planets, nebula colors, gentle camera drift, educational labels. Topic: {topic}', 'deep space hum, shimmering tones, soft whooshes'),

  // ---------- Sinematik ----------
  s('senja-doku', 'cine', 'SENJA DOKU', '🌇', ['#f97316', '#431407'], 'Dokumenter bercahaya senja tentang naik turunnya sesuatu',
    'Cinematic documentary look at golden hour, slow push-in shots, warm haze, film grain, archival-style inserts, serious mood. Documentary about: {topic}'),
  s('horor-kampung', 'cine', 'HOROR KAMPUNG', '🕯️', ['#78350f', '#0c0a09'], 'Horor desa dalam cahaya pelita, bayangan raksasa di dinding',
    'Indonesian village horror at night, lit only by an oil lamp, huge shadows on bamboo walls, fog outside, slow creeping camera, unsettling silence. Story: {topic}', 'eerie wind, creaking bamboo, crickets stopping, distant whispers, low drone'),
  s('noir', 'cine', 'NOIR', '🎩', ['#525252', '#0a0a0a'], 'Hitam putih kontras tinggi, hujan, dan rahasia',
    'Black and white film noir, high contrast light through blinds, rain on windows, smoke, dramatic silhouettes, slow tracking shot. Mystery: {topic}', 'rain on glass, distant jazz, footsteps on wet pavement'),
  s('drone-epik', 'cine', 'DRONE EPIK', '🚁', ['#0d9488', '#042f2e'], 'Kamera terbang tinggi di atas tempat yang megah',
    'Epic aerial drone cinematography, sweeping flyover, volumetric clouds, sunrise light, ultra wide lens, majestic scale. Location: {topic}', 'wind rush, epic swells, birds in the distance'),
  s('film-35', 'cine', 'FILM 35MM', '🎞️', ['#d97706', '#451a03'], 'Kenangan dalam warna amber dan grain film',
    'Nostalgic 35mm film look, amber tones, heavy grain, light leaks, handheld intimate shots, soft focus memories. Memory: {topic}', 'film projector whir, soft room tone'),
  s('neon', 'cine', 'NEON MALAM', '🌃', ['#ec4899', '#1e1b4b'], 'Kota malam basah hujan dengan lampu neon menyala',
    'Neon-lit city at night after rain, pink and cyan reflections on wet streets, cyberpunk signs, slow motion, moody atmosphere. Scene: {topic}', 'neon buzz, light rain, distant traffic, synth pad'),
  s('mimpi', 'cine', 'MIMPI', '☁️', ['#f9a8d4', '#a5b4fc'], 'Lembut dan dreamy, gambar muncul pelan dari kabut',
    'Dreamy soft-focus visuals in pastel colors, slow motion, glowing haze, floating particles, images fade in from blur, calm and tender. Feeling: {topic}', 'soft chimes, airy pads, gentle wind'),
  s('majalah', 'cine', 'MAJALAH', '📰', ['#e5e5e5', '#404040'], 'Sinematik ala majalah: letterbox, grading film, judul serif',
    'Editorial magazine cinematic style, letterbox framing, refined film color grading, elegant serif titles, composed still-like shots. Feature: {topic}'),

  // ---------- Iklan & UGC ----------
  s('produk-premium', 'ads', 'PRODUK PREMIUM', '💎', ['#a78bfa', '#1e1b4b'], 'Iklan produk 3D mewah dengan close-up dan exploded view',
    'Premium product commercial: macro close-ups, exploded view of parts floating apart and snapping back, glossy reflections, dark studio, rim lights. Product: {topic}', 'deep whooshes, metallic snaps, premium hits'),
  s('unboxing', 'ads', 'UNBOXING', '📦', ['#facc15', '#713f12'], 'Buka paket dengan tangan, gaya kreator TikTok',
    'Authentic UGC unboxing video, vertical smartphone footage, hands opening a package on a desk, excited reactions, natural light, quick cuts. Product: {topic}', 'cardboard tearing, tape ripping, plastic crinkle'),
  s('testimoni', 'ads', 'TESTIMONI', '🤳', ['#fb7185', '#4c0519'], 'Review jujur selfie, seperti teman yang merekomendasikan',
    'UGC selfie testimonial, a creator talks to the front camera, cozy room, handheld, honest friendly tone. Topic: {topic}', 'cozy room tone, soft movement foley'),
  s('storytime', 'ads', 'STORYTIME', '🗣️', ['#f472b6', '#500724'], 'Kreator cerita pengalaman tanpa jualan, bikin penonton nonton sampai habis',
    'UGC storytime video, a creator sits close to the camera telling a personal story with expressive gestures, bedroom or car setting, natural light, jump cuts. Story: {topic}', 'room tone, subtle dramatic stings'),
  s('kuliner', 'ads', 'KULINER', '🍜', ['#ef4444', '#450a0a'], 'Close-up makanan mengepul yang bikin lapar',
    'Mouth-watering food commercial, extreme close-ups, steam rising, sauce drizzling in slow motion, sizzling pan, warm restaurant lighting. Dish: {topic}', 'sizzling pan, crunchy bites, pouring sauce, steam'),
  s('stiker-pop', 'ads', 'STIKER POP', '🌈', ['#22d3ee', '#a21caf'], 'Energi stiker: warna cerah, teks tebal, bikin berhenti scroll',
    'High-energy pop style video, bright saturated colors, die-cut sticker graphics popping in, bold outlined text, fast punchy edits. Message: {topic}', 'cartoon pops, record scratch, swooshes'),
  s('chat-hp', 'ads', 'CHAT HP', '💬', ['#10b981', '#022c22'], 'Ceritanya terjadi di layar HP, pesan demi pesan',
    'Story told on a smartphone screen, chat bubbles appear one by one, typing indicators, notifications, emoji reactions, clean UI animation. Conversation: {topic}', 'message sent swoosh, notification dings, keyboard taps'),
  s('sebelum-sesudah', 'ads', 'SEBELUM-SESUDAH', '🔁', ['#60a5fa', '#172554'], 'Perbandingan sebelum dan sesudah yang langsung kelihatan',
    'Before and after transformation video, split screen with a wipe transition, clear visible difference, bright clean lighting, satisfying reveal. Transformation: {topic}', 'sparkle shimmer, reveal whoosh'),
];

export const CAMERAS = [
  { id: 'auto', name: '🎲 Variasi otomatis (beda tiap adegan)' },
  { id: 'pov', name: 'POV orang pertama', prompt: 'first-person POV shot, as seen through the viewer\'s own eyes, hands visible in frame' },
  { id: 'selfie', name: 'Selfie handheld', prompt: 'handheld selfie camera at arm\'s length, slight natural shake' },
  { id: 'ots', name: 'Over the shoulder', prompt: 'over-the-shoulder shot from behind the character' },
  { id: 'closeup', name: 'Close-up detail', prompt: 'extreme close-up macro shot with shallow depth of field' },
  { id: 'low', name: 'Low angle hero', prompt: 'low angle hero shot looking up, powerful perspective' },
  { id: 'top', name: 'Top-down / drone', prompt: 'top-down overhead shot, slowly rotating' },
  { id: 'dolly', name: 'Dolly in pelan', prompt: 'slow dolly-in push toward the subject' },
  { id: 'tracking', name: 'Tracking mengikuti', prompt: 'smooth tracking shot following the subject\'s movement' },
  { id: 'orbit', name: 'Orbit 360', prompt: 'camera orbits around the subject in a smooth arc' },
  { id: 'whip', name: 'Whip pan energik', prompt: 'energetic whip pan transition into the shot' },
];
export const AUTO_CAMERAS = ['dolly', 'closeup', 'pov', 'tracking', 'low', 'orbit', 'ots', 'top'];

export const SUB_STYLES = {
  none: { name: 'Tanpa subtitle' },
  tiktok: { name: 'TikTok Bold (putih, outline hitam)', font: 'anton/Anton-Regular.ttf', size: 0.085, words: 3, upper: true, y: 'h*0.70', look: 'fontcolor=white:borderw=7:bordercolor=black' },
  kuning: { name: 'Highlight kuning (kotak)', font: 'poppins/Poppins-ExtraBold.ttf', size: 0.058, words: 4, y: 'h*0.72', look: 'fontcolor=black:box=1:boxcolor=0xFFD60A:boxborderw=20' },
  komik: { name: 'Komik pop (kuning, bayangan merah)', font: 'bangers/Bangers-Regular.ttf', size: 0.095, words: 3, upper: true, y: 'h*0.68', look: 'fontcolor=0xFFE600:borderw=8:bordercolor=black:shadowx=6:shadowy=6:shadowcolor=0xE11D48' },
  minimal: { name: 'Minimal (kotak gelap transparan)', font: 'poppins/Poppins-Bold.ttf', size: 0.045, words: 6, y: 'h*0.82', look: 'fontcolor=white:box=1:boxcolor=black@0.55:boxborderw=16' },
};
