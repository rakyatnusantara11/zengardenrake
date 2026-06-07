# 🪨 Zen Garden Rake v2 — Golden Flow Game Studio

> **Play. Grow. Give.**  
> Instagram: @gochandra11 | WhatsApp: +62895322412300

---

## 📁 Struktur File

```
zen-garden/
├── index.html                        ← Halaman utama game
├── css/
│   └── style.css                     ← Tampilan / design
├── js/
│   ├── config.js                     ← ⚠ ISI INI DULU sebelum upload
│   ├── auth.js                       ← Sistem login/register via email
│   └── app.js                        ← Logic game + 3D canvas engine
├── google-apps-script/
│   └── Code.gs                       ← Script untuk Google Sheets
└── README.md
```

---

## ✨ Fitur Baru v2

- 🔑 **Login via Email** — tidak perlu kode ZGR lagi
- 🎨 **12 Alat Menggambar** — Rake, Kuas, Pahat, Spiral, Ombak, Zigzag, Batu, Air, Daun, Penghapus, Kerikil, Lumut
- 🏔 **Efek 3D** — setiap goresan punya shadow + highlight realistis
- 🔄 **Undo** — batalkan goresan terakhir (hingga 15 langkah)
- 🗑 **Reset / Clear** — hapus semua dan mulai lagi
- 🌸 **4 Musim** — warna pasir berubah sesuai musim yang dipilih
- 📱 **Mobile-friendly** — tool bar bisa di-scroll horizontal

---

# 🛠 PANDUAN SETUP LENGKAP

---

## BAGIAN A — Google Sheets & Apps Script

### ✅ LANGKAH 1 — Buat Google Sheet baru

1. Buka [sheets.google.com](https://sheets.google.com)
2. Klik **"+"** → Blank spreadsheet
3. Ganti nama menjadi: **Zen Garden Players**
4. Salin **Sheet ID** dari URL:  
   `https://docs.google.com/spreadsheets/d/`**`INI_SHEET_ID_KAMU`**`/edit`

---

### ✅ LANGKAH 2 — Buka Google Apps Script

1. Buka [script.google.com](https://script.google.com)
2. Klik **"New project"**
3. Ganti nama project menjadi: **Zen Garden API**

---

### ✅ LANGKAH 3 — Paste kode backend

1. Di editor, **hapus semua** teks yang ada (Ctrl+A lalu Delete)
2. Buka file `google-apps-script/Code.gs`
3. Salin semua isinya → paste di editor Apps Script
4. Cari baris:
   ```javascript
   const SHEET_ID = 'YOUR_GOOGLE_SHEET_ID_HERE';
   ```
5. Ganti dengan Sheet ID kamu:
   ```javascript
   const SHEET_ID = '1BxiMVs0XRA5nFMd...';
   ```
6. Klik **💾 Save** (Ctrl+S)

---

### ✅ LANGKAH 4 — Jalankan initSheet (1x saja)

1. Dropdown function → pilih **`initSheet`**
2. Klik **▶ Run**
3. Ikuti proses **Authorization** → Allow
4. Run sekali lagi → cek Google Sheet, kolom sudah otomatis terbuat

---

### ✅ LANGKAH 5 — Deploy sebagai Web App

1. Klik **"Deploy"** → **"New deployment"**
2. Klik ⚙ → pilih **"Web app"**
3. Isi:
   - **Execute as**: `Me`
   - **Who has access**: **`Anyone`** ← WAJIB!
4. Klik **"Deploy"** → salin **Web App URL**

---

### ✅ LANGKAH 6 — Tempel URL ke config.js

Buka `js/config.js`, ganti:
```javascript
APPS_SCRIPT_URL: 'YOUR_APPS_SCRIPT_WEB_APP_URL_HERE',
```
Menjadi URL Web App kamu:
```javascript
APPS_SCRIPT_URL: 'https://script.google.com/macros/s/AKfycb.../exec',
```

---

## BAGIAN B — Upload ke GitHub

### ✅ LANGKAH 7 — Daftar / Login GitHub

Buka [github.com](https://github.com) → Sign up atau Sign in

---

### ✅ LANGKAH 8 — Buat Repository

1. Klik **"+"** → **"New repository"**
2. Nama: `zen-garden-rake`
3. Pilih **Public**
4. Klik **"Create repository"**

---

### ✅ LANGKAH 9 — Upload File

Di halaman repository kosong → klik **"uploading an existing file"**

Upload semua file dengan struktur folder yang benar:
- `index.html`
- `css/style.css`
- `js/config.js`, `js/auth.js`, `js/app.js`
- `google-apps-script/Code.gs`
- `README.md`

Klik **"Commit changes"**

---

### ✅ LANGKAH 10 — Aktifkan GitHub Pages

1. **Settings** → **Pages**
2. Source: pilih **"main"** → **"/ (root)"**
3. Klik **Save**
4. Tunggu 1-2 menit → URL live muncul:  
   `https://USERNAME.github.io/zen-garden-rake/`

---

## 🔄 Update File

Setiap kali ada perubahan:
- **GitHub**: buka file → klik ✏ Edit → Commit changes
- **Apps Script**: edit → Save → Deploy → Manage → Edit → New version → Deploy

---

## 📲 Kontak

- **WhatsApp**: +62895322412300  
- **Instagram**: @gochandra11

---

*Golden Flow Game Studio © 2025*
