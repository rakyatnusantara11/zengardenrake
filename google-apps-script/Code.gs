// ============================================================
//  ZEN GARDEN RAKE — Google Apps Script Backend v2
//  Login via EMAIL (tidak perlu kode ZGR lagi)
//  Paste ke: script.google.com → New Project
//  Deploy sebagai Web App (lihat README)
// ============================================================

const SHEET_ID   = '1AduAJL-LEynYJUSJq_QmnHQ6P70jCyOlrsrfCqOk7Co'; // ← ganti dengan ID sheet kamu
const SHEET_NAME = 'Players';

// ---------- UTILITY ----------

function getSheet() {
  return SpreadsheetApp.openById(SHEET_ID).getSheetByName(SHEET_NAME);
}

function generatePlayerId() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let id = 'ZGR-';
  for (let i = 0; i < 6; i++) id += chars.charAt(Math.floor(Math.random() * chars.length));
  return id;
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function findPlayerByField(field, value) {
  const sheet   = getSheet();
  const data    = sheet.getDataRange().getValues();
  const headers = data[0];
  const colIdx  = headers.indexOf(field);
  if (colIdx === -1) return null;
  for (let i = 1; i < data.length; i++) {
    if (String(data[i][colIdx]).toLowerCase() === String(value).toLowerCase()) {
      return {
        rowIndex:      i + 1,
        player_id:     data[i][headers.indexOf('player_id')],
        display_name:  data[i][headers.indexOf('display_name')],
        email:         data[i][headers.indexOf('email')],
        registered_at: data[i][headers.indexOf('registered_at')],
        gardens_saved: data[i][headers.indexOf('gardens_saved')],
        last_active:   data[i][headers.indexOf('last_active')],
      };
    }
  }
  return null;
}

function touchLastActive(rowIndex) {
  const sheet   = getSheet();
  const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
  const col     = headers.indexOf('last_active') + 1;
  if (col > 0) sheet.getRange(rowIndex, col).setValue(new Date().toISOString());
}

// ---------- INIT SHEET ----------

function initSheet() {
  const ss = SpreadsheetApp.openById(SHEET_ID);
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) sheet = ss.insertSheet(SHEET_NAME);

  const headers = sheet.getRange(1, 1, 1, 7).getValues()[0];
  if (headers[0] !== 'player_id') {
    sheet.getRange(1, 1, 1, 7).setValues([[
      'player_id', 'display_name', 'email',
      'registered_at', 'gardens_saved', 'last_active', 'notes'
    ]]);
    sheet.getRange(1, 1, 1, 7).setFontWeight('bold');
    sheet.setFrozenRows(1);
  }
}

// ---------- MAIN HANDLER ----------

function doPost(e) {
  try {
    const params = JSON.parse(e.postData.contents);
    const action = params.action;

    if (action === 'register')       return handleRegister(params);
    if (action === 'login_email')    return handleLoginEmail(params);
    if (action === 'update_gardens') return handleUpdateGardens(params);

    return respond(false, 'Unknown action');
  } catch (err) {
    return respond(false, 'Server error: ' + err.message);
  }
}

function doGet(e) {
  return ContentService.createTextOutput(
    JSON.stringify({ status: 'ok', message: 'Zen Garden API v2 running ✓' })
  ).setMimeType(ContentService.MimeType.JSON);
}

// ---------- REGISTER ----------

function handleRegister(params) {
  const name  = String(params.display_name || '').trim();
  const email = String(params.email || '').trim().toLowerCase();

  if (!name || name.length < 2)  return respond(false, 'Nama minimal 2 karakter.');
  if (!isValidEmail(email))      return respond(false, 'Format email tidak valid.');
  if (findPlayerByField('email', email)) {
    return respond(false, 'Email ini sudah terdaftar. Silakan login langsung.');
  }

  // Generate unique player ID (kept for internal tracking)
  let playerId, attempts = 0;
  do {
    playerId = generatePlayerId();
    if (++attempts > 20) return respond(false, 'Gagal generate ID. Coba lagi.');
  } while (findPlayerByField('player_id', playerId));

  const now = new Date().toISOString();
  getSheet().appendRow([playerId, name, email, now, 0, now, '']);

  return respond(true, 'Registrasi berhasil!', {
    player_id:     playerId,
    display_name:  name,
    email:         email,
    gardens_saved: 0,
  });
}

// ---------- LOGIN VIA EMAIL ----------

function handleLoginEmail(params) {
  const email = String(params.email || '').trim().toLowerCase();

  if (!isValidEmail(email)) return respond(false, 'Format email tidak valid.');

  const player = findPlayerByField('email', email);
  if (!player) return respond(false, 'Email tidak ditemukan. Belum punya akun? Silakan daftar dulu.');

  touchLastActive(player.rowIndex);

  return respond(true, 'Login berhasil!', {
    player_id:     player.player_id,
    display_name:  player.display_name,
    email:         player.email,
    gardens_saved: Number(player.gardens_saved) || 0,
  });
}

// ---------- UPDATE GARDEN COUNT ----------

function handleUpdateGardens(params) {
  const playerId = String(params.player_id || '').trim().toUpperCase();
  if (!playerId) return respond(false, 'Player ID diperlukan.');

  const sheet   = getSheet();
  const data    = sheet.getDataRange().getValues();
  const headers = data[0];
  const idCol      = headers.indexOf('player_id');
  const gardensCol = headers.indexOf('gardens_saved');
  const activeCol  = headers.indexOf('last_active');

  for (let i = 1; i < data.length; i++) {
    if (data[i][idCol] === playerId) {
      const newCount = (Number(data[i][gardensCol]) || 0) + 1;
      sheet.getRange(i + 1, gardensCol + 1).setValue(newCount);
      sheet.getRange(i + 1, activeCol  + 1).setValue(new Date().toISOString());
      return respond(true, 'Garden disimpan.', { gardens_saved: newCount });
    }
  }
  return respond(false, 'Player tidak ditemukan.');
}

// ---------- HELPER ----------

function respond(success, message, data) {
  const payload = { success, message };
  if (data) payload.data = data;
  return ContentService.createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON);
}
