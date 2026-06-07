// ============================================================
//  app.js — UI Logic + 3D Canvas Engine
// ============================================================

// ---------- Tab switching ----------
function switchTab(tab) {
  const loginForm    = document.getElementById('login-form');
  const registerForm = document.getElementById('register-form');
  const tabLogin     = document.getElementById('tab-login');
  const tabRegister  = document.getElementById('tab-register');
  hideMessage();
  document.getElementById('register-success').classList.add('hidden');

  if (tab === 'login') {
    loginForm.classList.remove('hidden');
    registerForm.classList.add('hidden');
    tabLogin.classList.add('active');
    tabRegister.classList.remove('active');
  } else {
    loginForm.classList.add('hidden');
    registerForm.classList.remove('hidden');
    tabRegister.classList.add('active');
    tabLogin.classList.remove('active');
  }
}

// ---------- Message helpers ----------
function showMessage(text, type = 'error') {
  const box = document.getElementById('auth-message');
  box.textContent = text;
  box.className = 'message-box ' + type;
  box.classList.remove('hidden');
  box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}
function hideMessage() {
  document.getElementById('auth-message').classList.add('hidden');
}
function setLoading(btnId, isLoading) {
  const btn = document.getElementById(btnId);
  btn.querySelector('.btn-text').classList.toggle('hidden', isLoading);
  btn.querySelector('.btn-loader').classList.toggle('hidden', !isLoading);
  btn.disabled = isLoading;
}

// ---------- Register ----------
async function handleRegister(event) {
  event.preventDefault();
  hideMessage();
  const name  = document.getElementById('reg-name').value.trim();
  const email = document.getElementById('reg-email').value.trim();

  setLoading('register-btn', true);
  try {
    const result = await ZenAuth.register(name, email);
    if (result.success) {
      document.getElementById('register-form').classList.add('hidden');
      document.getElementById('new-player-email').textContent = email;
      document.getElementById('register-success').classList.remove('hidden');
      showMessage('✓ Akun berhasil dibuat!', 'success');
    } else {
      showMessage(result.message);
    }
  } catch (err) {
    showMessage('Gagal terhubung. Periksa koneksi internet kamu.');
    console.error(err);
  }
  setLoading('register-btn', false);
}

// ---------- Login ----------
async function handleLogin(event) {
  event.preventDefault();
  hideMessage();
  const email = document.getElementById('login-email').value.trim();

  setLoading('login-btn', true);
  try {
    const result = await ZenAuth.loginWithEmail(email);
    if (result.success) {
      enterGame();
    } else {
      showMessage(result.message);
    }
  } catch (err) {
    showMessage('Gagal terhubung. Periksa koneksi internet kamu.');
    console.error(err);
  }
  setLoading('login-btn', false);
}

// ---------- Enter game ----------
function enterGame() {
  const session = ZenAuth.getSession();
  if (!session) { showMessage('Sesi tidak ditemukan. Silakan login ulang.'); return; }

  document.getElementById('player-greeting').textContent = 'Hello, ' + session.display_name;
  updateGardenBadge(session.gardens_saved);
  document.getElementById('auth-screen').classList.remove('active');
  document.getElementById('game-screen').classList.add('active');
  initCanvas();
}

function updateGardenBadge(count) {
  const badge = document.getElementById('garden-count-badge');
  badge.textContent = count + (count === 1 ? ' garden' : ' gardens');
}

// ---------- Save garden ----------
async function handleSaveGarden() {
  const session = ZenAuth.getSession();
  if (!session) return;
  try {
    const result = await ZenAuth.saveGarden();
    if (result.success) {
      updateGardenBadge(result.data.gardens_saved);
      showToast('Garden tersimpan 🌿');
      if (result.data.gardens_saved % 5 === 0) {
        showToast('🪷 Golden Lotus! Terima kasih atas ketenangan kamu.');
      }
    }
  } catch (err) {
    showToast('Gagal menyimpan — cek koneksi.');
  }
}

// ---------- Share ----------
function handleShare() {
  const waText = encodeURIComponent(
    'Aku baru selesai meditasi lewat Zen Garden 🌿 '
    + 'Temukan ketenanganmu juga! #ZenGardenRake #GoldenFlow\n@gochandra11'
  );
  document.getElementById('share-wa-btn').href = 'https://wa.me/?text=' + waText;
  document.getElementById('share-modal').classList.remove('hidden');
}

function closeModal(event) {
  if (event.target === event.currentTarget) event.currentTarget.classList.add('hidden');
}

// ---------- Logout ----------
function handleLogout() {
  if (confirm('Keluar dari Zen Garden?')) {
    ZenAuth.logout();
    document.getElementById('game-screen').classList.remove('active');
    document.getElementById('auth-screen').classList.add('active');
    document.getElementById('login-email').value = '';
    switchTab('login');
  }
}

// ---------- Toast ----------
let toastTimeout;
function showToast(msg) {
  let toast = document.getElementById('zen-toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'zen-toast';
    toast.style.cssText = `
      position:fixed; bottom:90px; left:50%; transform:translateX(-50%);
      background:rgba(26,18,8,0.92); border:1px solid rgba(201,168,76,0.4);
      border-radius:24px; padding:10px 22px; font-size:13px;
      color:rgba(240,208,128,0.95); z-index:300; backdrop-filter:blur(12px);
      transition:opacity 0.4s; white-space:nowrap; box-shadow:0 4px 20px rgba(0,0,0,0.4);
    `;
    document.body.appendChild(toast);
  }
  clearTimeout(toastTimeout);
  toast.textContent = msg;
  toast.style.opacity = '1';
  toastTimeout = setTimeout(() => { toast.style.opacity = '0'; }, 3000);
}

// ============================================================
//  CANVAS ENGINE — 3D Zen Garden
// ============================================================

let canvasState = {
  drawing: false,
  lastX: 0, lastY: 0,
  pressure: 0,
  strokes: [],       // history untuk undo
  currentTool: 'rake',
  currentSeason: 'spring',
  lightAngle: 45,    // sudut cahaya untuk efek 3D
};

// Semua tool yang tersedia
const TOOLS = {
  rake:     { icon: '🎋', label: 'Bambu Rake',    cursor: 'crosshair' },
  brush:    { icon: '🪶', label: 'Kuas Halus',    cursor: 'cell' },
  chisel:   { icon: '🗿', label: 'Pahat Dalam',   cursor: 'crosshair' },
  spiral:   { icon: '🌀', label: 'Spiral',        cursor: 'crosshair' },
  wave:     { icon: '〰️', label: 'Ombak',         cursor: 'crosshair' },
  zigzag:   { icon: '⚡', label: 'Zigzag',        cursor: 'crosshair' },
  stone:    { icon: '🪨', label: 'Batu',          cursor: 'copy' },
  water:    { icon: '💧', label: 'Air',           cursor: 'cell' },
  leaf:     { icon: '🍂', label: 'Daun',          cursor: 'copy' },
  eraser:   { icon: '⬜', label: 'Hapus Area',    cursor: 'cell' },
  pebble:   { icon: '⚪', label: 'Kerikil',       cursor: 'copy' },
  moss:     { icon: '🌿', label: 'Lumut',         cursor: 'copy' },
};

const SEASONS = {
  spring: { sand1: '#D4B896', sand2: '#B8976A', groove: 'rgba(80,50,15,0.38)', shadow: 'rgba(40,20,5,0.55)', highlight: 'rgba(255,240,200,0.35)' },
  summer: { sand1: '#E8CC88', sand2: '#C8A450', groove: 'rgba(90,55,10,0.4)',  shadow: 'rgba(50,25,5,0.6)',  highlight: 'rgba(255,248,180,0.4)' },
  autumn: { sand1: '#C8986A', sand2: '#A87040', groove: 'rgba(70,35,10,0.4)',  shadow: 'rgba(40,15,5,0.6)',  highlight: 'rgba(240,200,140,0.3)' },
  winter: { sand1: '#D0D0CC', sand2: '#A8A8A4', groove: 'rgba(60,60,70,0.35)', shadow: 'rgba(30,30,40,0.5)', highlight: 'rgba(255,255,255,0.45)' },
};

function initCanvas() {
  const canvas  = document.getElementById('zen-canvas');
  const overlay = document.getElementById('canvas-overlay');
  const ctx     = canvas.getContext('2d');

  // Build tool buttons dynamically
  buildToolButtons();

  function resize() {
    const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    canvas.width  = canvas.offsetWidth;
    canvas.height = canvas.offsetHeight;
    drawSandBase(ctx, canvas.width, canvas.height);
    // Try restore drawing
    try { ctx.putImageData(imgData, 0, 0); } catch(e) {}
  }

  drawSandBase(ctx, canvas.width || canvas.offsetWidth, canvas.height || canvas.offsetHeight);
  window.addEventListener('resize', () => { setTimeout(resize, 100); });

  // ---------- Draw event handlers ----------
  function getPos(e) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    if (e.touches && e.touches[0]) {
      return {
        x: (e.touches[0].clientX - rect.left) * scaleX,
        y: (e.touches[0].clientY - rect.top) * scaleY,
      };
    }
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  }

  function getActiveTool() { return canvasState.currentTool; }

  function startDraw(e) {
    e.preventDefault();
    overlay.classList.add('hidden');
    canvasState.drawing = true;
    canvasState.spiralAngle = 0;
    canvasState.zigzagPhase = 0;
    const pos = getPos(e);
    canvasState.lastX = pos.x;
    canvasState.lastY = pos.y;
    canvasState.startX = pos.x;
    canvasState.startY = pos.y;
    canvasState.strokeLength = 0;
  }

  function doDraw(e) {
    if (!canvasState.drawing) return;
    e.preventDefault();
    const pos = getPos(e);
    const tool = getActiveTool();
    const season = SEASONS[canvasState.currentSeason] || SEASONS.spring;
    const dx = pos.x - canvasState.lastX;
    const dy = pos.y - canvasState.lastY;
    canvasState.strokeLength += Math.sqrt(dx*dx + dy*dy);

    ctx.save();

    switch (tool) {
      case 'rake':
        draw3DRake(ctx, canvasState.lastX, canvasState.lastY, pos.x, pos.y, season);
        break;
      case 'brush':
        draw3DBrush(ctx, canvasState.lastX, canvasState.lastY, pos.x, pos.y, season);
        break;
      case 'chisel':
        draw3DChisel(ctx, canvasState.lastX, canvasState.lastY, pos.x, pos.y, season);
        break;
      case 'wave':
        draw3DWave(ctx, canvasState.lastX, canvasState.lastY, pos.x, pos.y, season, canvasState.strokeLength);
        break;
      case 'zigzag':
        draw3DZigzag(ctx, canvasState.lastX, canvasState.lastY, pos.x, pos.y, season, canvasState.strokeLength);
        break;
      case 'water':
        drawWaterDrop(ctx, pos.x, pos.y);
        break;
      case 'eraser':
        drawEraser(ctx, pos.x, pos.y, canvas.width, canvas.height, season);
        break;
    }

    ctx.restore();
    canvasState.lastX = pos.x;
    canvasState.lastY = pos.y;
  }

  function endDraw(e) {
    canvasState.drawing = false;
    // Spiral tool — handle on click/touch end
    if (canvasState.currentTool === 'spiral') {
      const pos = { x: canvasState.lastX, y: canvasState.lastY };
      const season = SEASONS[canvasState.currentSeason] || SEASONS.spring;
      ctx.save();
      drawSpiral(ctx, canvasState.startX, canvasState.startY, season);
      ctx.restore();
    }
  }

  // Click tools (place objects)
  canvas.addEventListener('click', (e) => {
    const tool = getActiveTool();
    const pos = getPos(e);
    const season = SEASONS[canvasState.currentSeason] || SEASONS.spring;
    ctx.save();
    if (tool === 'stone')  draw3DStone(ctx, pos.x, pos.y, 18 + Math.random()*10);
    if (tool === 'pebble') draw3DStone(ctx, pos.x, pos.y, 6 + Math.random()*5);
    if (tool === 'leaf')   drawLeaf(ctx, pos.x, pos.y, canvasState.currentSeason);
    if (tool === 'moss')   drawMoss(ctx, pos.x, pos.y, season);
    if (tool === 'spiral') { /* handled in endDraw */ }
    ctx.restore();
  });

  canvas.addEventListener('mousedown', startDraw);
  canvas.addEventListener('mousemove', doDraw);
  canvas.addEventListener('mouseup', endDraw);
  canvas.addEventListener('mouseleave', () => { canvasState.drawing = false; });
  canvas.addEventListener('touchstart', startDraw, { passive: false });
  canvas.addEventListener('touchmove', doDraw, { passive: false });
  canvas.addEventListener('touchend', endDraw);

  // Season change
  document.getElementById('season-select').addEventListener('change', (e) => {
    canvasState.currentSeason = e.target.value;
    // Gentle re-tint
    showToast('Musim berganti: ' + e.target.options[e.target.selectedIndex].text);
  });

  // Clear / Reset button
  document.getElementById('btn-clear').addEventListener('click', () => {
    if (confirm('Hapus semua goresan dan mulai lagi? 🌅')) {
      const season = SEASONS[canvasState.currentSeason] || SEASONS.spring;
      drawSandBase(ctx, canvas.width, canvas.height);
      overlay.classList.remove('hidden');
      showToast('Garden dibersihkan ✨ Mulai lagi dengan tenang.');
    }
  });

  // Undo button
  document.getElementById('btn-undo').addEventListener('click', () => {
    // Simple undo: redraw sand + restore snapshot
    if (canvasState.undoStack && canvasState.undoStack.length > 0) {
      const prev = canvasState.undoStack.pop();
      ctx.putImageData(prev, 0, 0);
      showToast('Undo ↩');
    } else {
      showToast('Tidak ada yang bisa di-undo.');
    }
  });

  // Save snapshot for undo every mousedown
  canvas.addEventListener('mousedown', () => saveSnapshot(ctx, canvas));
  canvas.addEventListener('touchstart', () => saveSnapshot(ctx, canvas));
}

function saveSnapshot(ctx, canvas) {
  if (!canvasState.undoStack) canvasState.undoStack = [];
  if (canvasState.undoStack.length > 15) canvasState.undoStack.shift();
  canvasState.undoStack.push(ctx.getImageData(0, 0, canvas.width, canvas.height));
}

// ============================================================
//  DRAWING FUNCTIONS — 3D sand effect
// ============================================================

function drawSandBase(ctx, w, h) {
  // Multi-layer sand base
  const season = SEASONS[canvasState.currentSeason] || SEASONS.spring;
  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0,   season.sand1);
  grad.addColorStop(0.5, season.sand2);
  grad.addColorStop(1,   season.sand1);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Fine grain noise
  for (let i = 0; i < 6000; i++) {
    const x = Math.random() * w;
    const y = Math.random() * h;
    const alpha = Math.random() * 0.07;
    const size = Math.random() < 0.8 ? 1 : 2;
    ctx.fillStyle = `rgba(255,240,180,${alpha})`;
    ctx.fillRect(x, y, size, size);
  }

  // Dark grain
  for (let i = 0; i < 2000; i++) {
    const x = Math.random() * w;
    const y = Math.random() * h;
    ctx.fillStyle = `rgba(80,50,10,${Math.random() * 0.04})`;
    ctx.fillRect(x, y, 1, 1);
  }

  // Subtle radial vignette untuk kedalaman
  const vignette = ctx.createRadialGradient(w/2, h/2, h*0.2, w/2, h/2, h*0.9);
  vignette.addColorStop(0, 'rgba(255,240,180,0.08)');
  vignette.addColorStop(1, 'rgba(30,15,0,0.25)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, w, h);
}

// 3D Rake — tiga garis dengan shadow + highlight
function draw3DRake(ctx, x1, y1, x2, y2, season) {
  const count = 5;
  const spacing = 7;
  const angle = Math.atan2(y2 - y1, x2 - x1);
  const perp = angle + Math.PI / 2;

  for (let i = 0; i < count; i++) {
    const offset = (i - (count - 1) / 2) * spacing;
    const ox = Math.cos(perp) * offset;
    const oy = Math.sin(perp) * offset;

    // Shadow (bawah-kanan goresan)
    ctx.beginPath();
    ctx.moveTo(x1 + ox + 1.5, y1 + oy + 1.5);
    ctx.lineTo(x2 + ox + 1.5, y2 + oy + 1.5);
    ctx.strokeStyle = season.shadow;
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    ctx.stroke();

    // Groove utama (dalam)
    ctx.beginPath();
    ctx.moveTo(x1 + ox, y1 + oy);
    ctx.lineTo(x2 + ox, y2 + oy);
    ctx.strokeStyle = season.groove;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Highlight (atas-kiri goresan, efek cahaya)
    ctx.beginPath();
    ctx.moveTo(x1 + ox - 0.8, y1 + oy - 0.8);
    ctx.lineTo(x2 + ox - 0.8, y2 + oy - 0.8);
    ctx.strokeStyle = season.highlight;
    ctx.lineWidth = 0.8;
    ctx.stroke();
  }
}

// 3D Brush — sapuan lembut dengan gradien
function draw3DBrush(ctx, x1, y1, x2, y2, season) {
  // Outer glow
  const grad = ctx.createLinearGradient(x1, y1, x2, y2);
  grad.addColorStop(0, 'rgba(80,50,15,0)');
  grad.addColorStop(0.5, season.groove.replace('0.38', '0.18').replace('0.4', '0.2'));
  grad.addColorStop(1, 'rgba(80,50,15,0)');

  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.strokeStyle = season.groove.replace('0.38', '0.08');
  ctx.lineWidth = 32;
  ctx.lineCap = 'round';
  ctx.stroke();

  // Main brush
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.strokeStyle = season.groove.replace('0.38', '0.14');
  ctx.lineWidth = 18;
  ctx.stroke();

  // Fine center
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.strokeStyle = season.groove.replace('0.38', '0.22');
  ctx.lineWidth = 3;
  ctx.stroke();

  // Highlight
  ctx.beginPath();
  ctx.moveTo(x1 - 1, y1 - 1);
  ctx.lineTo(x2 - 1, y2 - 1);
  ctx.strokeStyle = season.highlight.replace('0.35', '0.2');
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

// 3D Chisel — goresan dalam tajam
function draw3DChisel(ctx, x1, y1, x2, y2, season) {
  // Deep shadow
  ctx.beginPath();
  ctx.moveTo(x1 + 2, y1 + 2);
  ctx.lineTo(x2 + 2, y2 + 2);
  ctx.strokeStyle = 'rgba(20,10,0,0.7)';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.stroke();

  // Main cut
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.strokeStyle = season.groove.replace('0.38', '0.65').replace('0.4', '0.65');
  ctx.lineWidth = 4;
  ctx.stroke();

  // Bright highlight (sharp edge catch light)
  ctx.beginPath();
  ctx.moveTo(x1 - 1.5, y1 - 1.5);
  ctx.lineTo(x2 - 1.5, y2 - 1.5);
  ctx.strokeStyle = 'rgba(255,248,200,0.65)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Side displaced sand mound
  const angle = Math.atan2(y2 - y1, x2 - x1);
  const perp = angle + Math.PI / 2;
  ctx.beginPath();
  ctx.moveTo(x1 + Math.cos(perp) * 5, y1 + Math.sin(perp) * 5);
  ctx.lineTo(x2 + Math.cos(perp) * 5, y2 + Math.sin(perp) * 5);
  ctx.strokeStyle = 'rgba(220,190,120,0.22)';
  ctx.lineWidth = 3;
  ctx.stroke();
}

// Wave pattern — sinusoidal
function draw3DWave(ctx, x1, y1, x2, y2, season, strokeLen) {
  const angle = Math.atan2(y2 - y1, x2 - x1);
  const dist = Math.sqrt((x2-x1)**2 + (y2-y1)**2);
  const waveAmp = 10;
  const waveFreq = 0.08;
  const phase = strokeLen * waveFreq;

  for (let t = 0; t <= dist; t += 2) {
    const x = x1 + Math.cos(angle) * t;
    const y = y1 + Math.sin(angle) * t;
    const perpOff = Math.sin(t * 0.25 + phase) * waveAmp;
    const px = x + Math.cos(angle + Math.PI/2) * perpOff;
    const py = y + Math.sin(angle + Math.PI/2) * perpOff;

    // Shadow
    ctx.beginPath();
    ctx.arc(px + 1.2, py + 1.2, 1.8, 0, Math.PI * 2);
    ctx.fillStyle = season.shadow;
    ctx.fill();

    // Groove
    ctx.beginPath();
    ctx.arc(px, py, 1.6, 0, Math.PI * 2);
    ctx.fillStyle = season.groove;
    ctx.fill();

    // Highlight
    ctx.beginPath();
    ctx.arc(px - 0.7, py - 0.7, 0.7, 0, Math.PI * 2);
    ctx.fillStyle = season.highlight;
    ctx.fill();
  }
}

// Zigzag pattern
function draw3DZigzag(ctx, x1, y1, x2, y2, season, strokeLen) {
  const angle = Math.atan2(y2 - y1, x2 - x1);
  const dist = Math.sqrt((x2-x1)**2 + (y2-y1)**2);
  const zigAmp = 14;
  const zigPeriod = 30;

  for (let t = 0; t <= dist; t += 2) {
    const x = x1 + Math.cos(angle) * t;
    const y = y1 + Math.sin(angle) * t;
    const phase = ((strokeLen + t) % zigPeriod) / zigPeriod;
    const zigOff = (phase < 0.5 ? phase * 2 : 2 - phase * 2) * zigAmp - zigAmp / 2;
    const px = x + Math.cos(angle + Math.PI/2) * zigOff;
    const py = y + Math.sin(angle + Math.PI/2) * zigOff;

    ctx.beginPath();
    ctx.arc(px + 1.2, py + 1.2, 1.8, 0, Math.PI * 2);
    ctx.fillStyle = season.shadow;
    ctx.fill();

    ctx.beginPath();
    ctx.arc(px, py, 1.6, 0, Math.PI * 2);
    ctx.fillStyle = season.groove;
    ctx.fill();

    ctx.beginPath();
    ctx.arc(px - 0.6, py - 0.6, 0.7, 0, Math.PI * 2);
    ctx.fillStyle = season.highlight;
    ctx.fill();
  }
}

// Spiral
function drawSpiral(ctx, cx, cy, season) {
  const turns = 4;
  const maxR = 55;
  const steps = 300;

  for (let i = 0; i < steps; i++) {
    const t = i / steps;
    const angle = t * turns * Math.PI * 2;
    const r = t * maxR;
    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r;

    ctx.beginPath();
    ctx.arc(x + 1.2, y + 1.2, 1.8, 0, Math.PI * 2);
    ctx.fillStyle = season.shadow;
    ctx.fill();

    ctx.beginPath();
    ctx.arc(x, y, 1.5 + t * 0.5, 0, Math.PI * 2);
    ctx.fillStyle = season.groove;
    ctx.fill();

    ctx.beginPath();
    ctx.arc(x - 0.7, y - 0.7, 0.6, 0, Math.PI * 2);
    ctx.fillStyle = season.highlight;
    ctx.fill();
  }
}

// 3D Stone
function draw3DStone(ctx, x, y, r) {
  r = r || 18;
  const rotAngle = Math.random() * Math.PI;

  // Outer shadow
  const shadowGrad = ctx.createRadialGradient(x + r*0.3, y + r*0.3, 0, x, y, r * 1.5);
  shadowGrad.addColorStop(0, 'rgba(0,0,0,0)');
  shadowGrad.addColorStop(1, 'rgba(0,0,0,0.35)');
  ctx.beginPath();
  ctx.ellipse(x + r*0.15, y + r*0.2, r * 1.1, r * 0.85, rotAngle, 0, Math.PI * 2);
  ctx.fillStyle = shadowGrad;
  ctx.fill();

  // Main stone body
  const stoneGrad = ctx.createRadialGradient(x - r*0.3, y - r*0.3, r*0.1, x, y, r);
  stoneGrad.addColorStop(0,   '#A09590');
  stoneGrad.addColorStop(0.4, '#787068');
  stoneGrad.addColorStop(0.8, '#5A5250');
  stoneGrad.addColorStop(1,   '#3A3230');
  ctx.beginPath();
  ctx.ellipse(x, y, r, r * 0.78, rotAngle, 0, Math.PI * 2);
  ctx.fillStyle = stoneGrad;
  ctx.fill();

  // Highlight
  ctx.beginPath();
  ctx.ellipse(x - r*0.3, y - r*0.35, r*0.35, r*0.22, rotAngle - 0.5, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  ctx.fill();

  // Texture flecks
  for (let i = 0; i < 5; i++) {
    const fx = x + (Math.random() - 0.5) * r * 1.2;
    const fy = y + (Math.random() - 0.5) * r * 0.8;
    ctx.beginPath();
    ctx.arc(fx, fy, 1 + Math.random() * 2, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(${Math.random()>0.5?'180,170,160':'90,80,75'},0.3)`;
    ctx.fill();
  }
}

// Water drop
function drawWaterDrop(ctx, x, y) {
  const r = 14;
  const waterGrad = ctx.createRadialGradient(x - r*0.3, y - r*0.3, 1, x, y, r);
  waterGrad.addColorStop(0, 'rgba(180,230,255,0.7)');
  waterGrad.addColorStop(0.5, 'rgba(44,95,160,0.45)');
  waterGrad.addColorStop(1, 'rgba(20,60,120,0.2)');

  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = waterGrad;
  ctx.fill();

  // Ripple rings
  for (let i = 1; i <= 3; i++) {
    ctx.beginPath();
    ctx.arc(x, y, r + i * 10, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(100,180,255,${0.15 / i})`;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  // Reflection
  ctx.beginPath();
  ctx.ellipse(x - 4, y - 5, 4, 2.5, -0.5, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.fill();
}

// Leaf
function drawLeaf(ctx, x, y, season) {
  const emojis = {
    spring: ['🌸', '🌺', '🌼', '🌱'],
    summer: ['🌿', '🍀', '🌾', '🌻'],
    autumn: ['🍂', '🍁', '🍃', '🌰'],
    winter: ['❄️', '🌨️', '☃️', '🌬️'],
  };
  const set = emojis[season] || emojis.autumn;
  const leaf = set[Math.floor(Math.random() * set.length)];

  ctx.font = (18 + Math.random() * 10) + 'px serif';
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate((Math.random() - 0.5) * 1.2);
  ctx.globalAlpha = 0.85;
  ctx.fillText(leaf, -10, 8);
  ctx.restore();
}

// Moss patch
function drawMoss(ctx, x, y, season) {
  const count = 8 + Math.floor(Math.random() * 8);
  for (let i = 0; i < count; i++) {
    const mx = x + (Math.random() - 0.5) * 40;
    const my = y + (Math.random() - 0.5) * 30;
    const r = 3 + Math.random() * 6;

    const g = ctx.createRadialGradient(mx, my, 0, mx, my, r);
    g.addColorStop(0, 'rgba(80,140,60,0.7)');
    g.addColorStop(1, 'rgba(40,90,30,0.2)');
    ctx.beginPath();
    ctx.arc(mx, my, r, 0, Math.PI * 2);
    ctx.fillStyle = g;
    ctx.fill();
  }
}

// Eraser — restore sand in area
function drawEraser(ctx, x, y, w, h, season) {
  const r = 28;
  // Save current state then redraw sand patch
  const tmpCanvas = document.createElement('canvas');
  tmpCanvas.width = r*2; tmpCanvas.height = r*2;
  const tmpCtx = tmpCanvas.getContext('2d');

  // Tiny sand redraw
  const grad = tmpCtx.createLinearGradient(0, 0, r*2, r*2);
  grad.addColorStop(0, season.sand1);
  grad.addColorStop(1, season.sand2);
  tmpCtx.fillStyle = grad;
  tmpCtx.fillRect(0, 0, r*2, r*2);
  for (let i = 0; i < 200; i++) {
    const nx = Math.random() * r*2, ny = Math.random() * r*2;
    tmpCtx.fillStyle = `rgba(255,240,180,${Math.random()*0.07})`;
    tmpCtx.fillRect(nx, ny, 1, 1);
  }

  // Clip circle and draw
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.clip();
  ctx.drawImage(tmpCanvas, x - r, y - r);
  ctx.restore();
}

// ============================================================
//  TOOL BUTTON BUILDER
// ============================================================

function buildToolButtons() {
  const container = document.getElementById('footer-tools');
  container.innerHTML = '';

  Object.entries(TOOLS).forEach(([key, tool]) => {
    const btn = document.createElement('button');
    btn.className = 'tool-btn' + (key === 'rake' ? ' active' : '');
    btn.dataset.tool = key;
    btn.title = tool.label;
    btn.innerHTML = `<span class="tool-icon">${tool.icon}</span><span class="tool-label">${tool.label}</span>`;
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tool-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      canvasState.currentTool = key;
      document.getElementById('zen-canvas').style.cursor = tool.cursor;
      showToast(tool.label + ' dipilih');
    });
    container.appendChild(btn);
  });
}

// ---------- Auto-login ----------
window.addEventListener('DOMContentLoaded', () => {
  if (ZenAuth.isLoggedIn()) {
    enterGame();
  }
});
