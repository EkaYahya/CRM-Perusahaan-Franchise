# Deployment `crm.suksesmakmurintertama.co.id`

Proyek memakai satu source code dengan dua environment terpisah. Versi lokal menggunakan `.env.development.local` dan data demo di memori. Versi produksi menggunakan `/var/www/crm-smi/shared/.env.production`, database MySQL produksi, serta folder upload persisten. Jangan pernah menyalin file environment lokal atau database produksi ke repository.

## Isi awal produksi

Database produksi baru tidak berisi lead, aktivitas, biaya iklan, kampanye, atau sesi demo. `npm run db:init` hanya memasang pengaturan dasar, empat brand, status pipeline, dan satu akun admin dari `INITIAL_ADMIN_*`.

## Persiapan server

Kebutuhan: Node.js 22+, MySQL 8+/MariaDB 10.6+, Nginx, dan systemd. Arahkan DNS record `A` domain ke IP server terlebih dahulu.

Struktur yang disarankan:

```text
/var/www/crm-smi/
├── releases/2026xxxx-xxxx/  # hasil .next/standalone
├── current -> releases/...  # release aktif
└── shared/
    ├── .env.production
    └── uploads/
```

1. Buat database dan user MySQL khusus produksi.
2. Salin `.env.production.example` ke `/var/www/crm-smi/shared/.env.production`, isi seluruh nilai `GANTI_*`, lalu batasi akses file dengan `chmod 600`.
3. Di komputer lokal jalankan `npm run verify` dan `npm run build:deploy`, lalu salin seluruh isi `.next/standalone/` ke folder release baru di server. Arsip siap upload juga tersedia di folder lokal `release/`.
4. Di folder release server jalankan `npm ci --omit=dev`, kemudian muat environment dan inisialisasi database:

```bash
set -a
. /var/www/crm-smi/shared/.env.production
set +a
npm run db:init
```

5. Setelah admin berhasil dibuat, hapus `INITIAL_ADMIN_PASSWORD` dari environment. Pemanggilan `db:init` berikutnya tetap menjalankan migrasi selama sudah ada admin aktif; data tidak dikosongkan.
6. Arahkan symlink `current` ke release baru.
7. Pasang `deploy/crm-smi.service.example` sebagai `/etc/systemd/system/crm-smi.service`, lalu jalankan `systemctl daemon-reload && systemctl enable --now crm-smi`.
8. Pasang konfigurasi Nginx, uji dengan `nginx -t`, reload Nginx, lalu aktifkan TLS memakai Certbot.
9. Periksa `https://crm.suksesmakmurintertama.co.id/api/health`. Hasil produksi yang benar adalah `{"status":"ok","database":"connected"}`.

## Alur perbaikan lokal ke produksi

1. Salin `.env.local.example` menjadi `.env.development.local`, lalu kerjakan dan cek melalui `npm run dev:local`.
2. Jalankan `npm run verify`.
3. Simpan perubahan di Git dengan commit yang jelas.
4. Buat release baru melalui `npm run build:deploy`; jangan menimpa folder release yang sedang aktif.
5. Backup database, salin hasil standalone ke release baru, jalankan `db:init` untuk migrasi non-destruktif, lalu pindahkan symlink `current`.
6. Restart service dan cek endpoint health serta login.
7. Bila bermasalah, arahkan `current` kembali ke folder release sebelumnya dan restart service. Database harus dipulihkan dari backup hanya jika perubahan database memang menyebabkan masalah.

## Hosting selain VPS

Pada cPanel/Plesk/layanan Node.js, gunakan Node.js 22+, entry point `server.js` dari hasil `.next/standalone`, environment produksi yang sama, dan document proxy ke port aplikasi. Folder `UPLOAD_DIR` wajib persisten. Detail tombol/menu berbeda menurut provider hosting.
