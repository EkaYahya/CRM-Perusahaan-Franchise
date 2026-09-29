# Instalasi manual CloudLinux cPanel

Gunakan hanya `crm-smi-cpanel.tar.gz`. Paket ini sengaja tidak membawa `node_modules`; CloudLinux akan membuat symlink virtual environment sendiri.

## Konfigurasi Node.js App

- Node.js version: 22
- Application mode: Production
- Application root: `crm.suksesmakmurintertama.co.id`
- Application URL: `crm.suksesmakmurintertama.co.id`
- Application startup file: `app.js`

Upload arsip ke application root dan extract. Pastikan `app.js`, `server.js`, `package.json`, dan folder `.next` langsung berada di application root.

Klik **Run NPM Install**. Paket hosting hanya memiliki runtime dependencies sehingga instalasi biasa tidak memuat Vitest atau dependency development.

## Environment

Salin `.env.example` menjadi `.env`, lalu isi hanya satu baris untuk setiap variabel. Jangan menduplikasi key dan jangan mengisi `PORT`.

```env
DEMO_MODE=false
APP_URL=https://crm.suksesmakmurintertama.co.id
DATABASE_URL=mysql://USER:PASSWORD_URL_ENCODED@localhost:3306/DATABASE
SESSION_SECRET=RANDOM_MINIMAL_32_KARAKTER
INITIAL_ADMIN_NAME=Admin CRM
INITIAL_ADMIN_EMAIL=EMAIL_ADMIN_VALID
INITIAL_ADMIN_PASSWORD=PASSWORD_ADMIN_MINIMAL_12_KARAKTER
UPLOAD_DIR=/home/USERNAME_CPANEL/crm-smi-uploads
```

Di Terminal cPanel, aktifkan environment Node yang ditampilkan oleh cPanel, masuk ke application root, lalu jalankan:

```bash
npm run db:init
```

Skrip versi ini otomatis membaca `.env`. Setelah database siap, klik **Restart** dan buka `/api/health`. Setelah login admin berhasil, hapus tiga variabel `INITIAL_ADMIN_*` dari `.env` lalu restart sekali lagi.

## Update berikutnya

Backup database melalui phpMyAdmin, stop aplikasi, extract paket baru menimpa application root, klik **Run NPM Install**, jalankan `npm run db:init`, lalu restart. Folder upload berada di luar application root sehingga logo tidak hilang.
