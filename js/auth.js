// ============================================================
//  auth.js — Login via Email, Register, Session
// ============================================================

const ZenAuth = (() => {
  const SESSION_KEY = 'zen_player_session_v2';

  // ---------- Session ----------
  function saveSession(playerData) {
    localStorage.setItem(SESSION_KEY, JSON.stringify(playerData));
  }

  function getSession() {
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch { return null; }
  }

  function clearSession() {
    localStorage.removeItem(SESSION_KEY);
  }

  function isLoggedIn() {
    return !!getSession();
  }

  // ---------- API Call ----------
  async function callAPI(payload) {
    const url = ZEN_CONFIG.APPS_SCRIPT_URL;
    if (!url || url === 'YOUR_APPS_SCRIPT_WEB_APP_URL_HERE') {
      // Demo mode — simulasi offline untuk testing
      return demoMode(payload);
    }
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error('Network error: ' + res.status);
    return await res.json();
  }

  // ---------- Demo Mode (saat config belum diisi) ----------
  function demoMode(payload) {
    if (payload.action === 'register') {
      const fakeId = 'ZGR-DEMO01';
      const data = {
        player_id: fakeId,
        display_name: payload.display_name || 'Demo Player',
        email: payload.email,
        gardens_saved: 0,
      };
      saveSession(data);
      return { success: true, message: 'Demo mode: akun dibuat!', data };
    }
    if (payload.action === 'login_email') {
      const data = {
        player_id: 'ZGR-DEMO01',
        display_name: 'Demo Player',
        email: payload.email,
        gardens_saved: 3,
      };
      saveSession(data);
      return { success: true, message: 'Demo mode login!', data };
    }
    if (payload.action === 'update_gardens') {
      const session = getSession();
      const count = (session.gardens_saved || 0) + 1;
      session.gardens_saved = count;
      saveSession(session);
      return { success: true, data: { gardens_saved: count } };
    }
    return { success: false, message: 'Unknown action' };
  }

  // ---------- Register ----------
  async function register(displayName, email) {
    if (!displayName || displayName.trim().length < 2)
      return { success: false, message: 'Nama minimal 2 karakter.' };
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
      return { success: false, message: 'Format email tidak valid.' };

    const result = await callAPI({
      action: 'register',
      display_name: displayName.trim(),
      email: email.trim().toLowerCase(),
    });

    if (result.success) saveSession(result.data);
    return result;
  }

  // ---------- Login via Email ----------
  async function loginWithEmail(email) {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
      return { success: false, message: 'Format email tidak valid.' };

    const result = await callAPI({
      action: 'login_email',
      email: email.trim().toLowerCase(),
    });

    if (result.success) saveSession(result.data);
    return result;
  }

  // ---------- Save Garden ----------
  async function saveGarden() {
    const session = getSession();
    if (!session) return { success: false, message: 'Not logged in.' };

    const result = await callAPI({
      action: 'update_gardens',
      player_id: session.player_id,
    });

    if (result.success) {
      session.gardens_saved = result.data.gardens_saved;
      saveSession(session);
    }
    return result;
  }

  function logout() { clearSession(); }

  return { register, loginWithEmail, logout, saveGarden, getSession, isLoggedIn, clearSession };
})();
