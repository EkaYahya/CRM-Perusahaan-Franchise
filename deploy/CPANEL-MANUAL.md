# Deploy manual lewat cPanel

Gunakan arsip bernama `crm-smi-cpanel-20260929.zip`. Jangan upload folder source lokal atau file dump database.

## 1. Buat database kosong

Masuk ke **Database Wizard** atau **MySQL Database Wizard**:

1. Buat database, misalnya `crm_prod`.
2. Buat user database dengan password kuat.
3. Berikan **ALL PRIVILEGES** ke user tersebut.
4. Catat nama lengkap database dan user. cPanel biasanya menambahkan prefix username, misalnya `akun_crm_prod`.

Jangan impor `miegoodc_crm-smi.sql` bila produksi memang ingin dimulai kosong.

## 2. Upload aplikasi

Jika tersedia menu **Websites / Web Apps**:

1. Pilih deploy aplikasi Node.js dari file ZIP.
2. Upload dan extract `crm-smi-cpanel-20260929.zip`.
3. Pilih domain `crm.suksesmakmurintertama.co.id`.
4. Pilih Node.js 22, mode **Production**, startup command `node server.js`, dan output/application directory `.`.

Jika panel memakai **Setup Node.js App** versi lama:

1. Buat application root, misalnya `crm-smi` di luar `public_html`.
2. Pilih Node.js 22, mode **Production**, dan URL `crm.suksesmakmurintertama.co.id`.
3. Isi startup file dengan `server.js`.
4. Upload ZIP melalui File Manager ke application root dan extract. Pastikan `server.js` langsung berada di application root, bukan di subfolder tambahan.
5. Klik **Run NPM Install** atau jalankan `npm ci --omit=dev` melalui Terminal cPanel.

## 3. Isi environment variables

Salin variabel dari `.env.cpanel.example` ke **App Env / Environment Variables**. Jangan membuat variabel `PORT`; cPanel mengaturnya otomatis. Ganti `CPANELUSER`, nama database, user database, password, email admin, dan seluruh nilai `GANTI_*`.

Gunakan folder upload persisten seperti `/home/USERNAME_CPANEL/crm-smi-uploads`. Folder ini tidak berada di dalam application root.

## 4. Inisialisasi database

Di Terminal cPanel, masuk ke application root dan aktifkan virtual environment Node sesuai perintah yang ditampilkan cPanel. Bila App Env membuat file `.env`, jalankan:

```bash
npm run db:init
```

Jika environment panel tidak tersedia di Terminal, salin `.env.cpanel.example` menjadi `.env.production`, isi nilainya, batasi permission menjadi `600`, lalu jalankan kembali `npm run db:init`.

Setelah muncul pesan database siap:

1. Hapus `INITIAL_ADMIN_PASSWORD` dari App Env dan `.env.production` bila file itu dibuat.
2. `INITIAL_ADMIN_NAME` dan `INITIAL_ADMIN_EMAIL` juga boleh dihapus.
3. Restart aplikasi dari cPanel.

## 5. SSL dan pemeriksaan

1. Aktifkan **AutoSSL / SSL-TLS Status** untuk subdomain.
2. Aktifkan **Force HTTPS Redirect** pada menu Domains bila tersedia.
3. Buka `https://crm.suksesmakmurintertama.co.id/api/health`.
4. Hasil yang benar: `{"status":"ok","database":"connected"}`.
5. Login memakai admin awal, lalu buat akun AE, Lead AE, dan Manajemen dari Pengaturan.

## Update berikutnya

1. Perbaiki dan uji di lokal dengan `npm run dev:local` serta `npm run verify`.
2. Export database produksi dari phpMyAdmin sebagai backup.
3. Buat paket baru menggunakan `npm run build:deploy`.
4. Stop aplikasi di cPanel, backup application root lama, lalu extract paket baru ke application root.
5. Pertahankan App Env, database, dan folder `UPLOAD_DIR`.
6. Jalankan `npm ci --omit=dev`, `npm run db:init`, lalu restart aplikasi.
7. Periksa `/api/health` dan login. Jika gagal, pulihkan backup application root sebelumnya.
