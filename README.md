# CRM Lead Kemitraan

Aplikasi CRM multi-pengguna untuk Digital Marketing, Account Executive, Lead AE, dan Manajemen. Dibangun dengan Next.js, React, dan MySQL; antarmuka berbahasa Indonesia dan mobile-first.

## Versi lokal

Versi lokal memakai data demo di memori dan tidak pernah menyentuh database produksi. Salin `.env.local.example` menjadi `.env.development.local`, lalu jalankan:

```bash
npm install
npm run dev:local
```

Buka `http://localhost:3000`.

| Peran | Email | Kata sandi |
|---|---|---|
| Admin Digital Marketing | `admin@demo.id` | `Demo123!` |
| Account Executive | `ae@demo.id` | `Demo123!` |
| Lead AE | `lead@demo.id` | `Demo123!` |
| Manajemen | `management@demo.id` | `Demo123!` |

Mode demo ditandai pada header, datanya reset ketika server dimulai ulang, dan hanya tersedia saat development. Build produksi tidak akan jatuh kembali ke mode demo bila database salah konfigurasi.

## Versi produksi

Target domain: `https://crm.suksesmakmurintertama.co.id`. Gunakan MySQL 8+/MariaDB 10.6+ dan Node.js 22+.

1. Buat database dan user khusus produksi:

```sql
CREATE DATABASE crm_kemitraan_prod CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'crm_prod'@'localhost' IDENTIFIED BY 'password-yang-kuat';
GRANT ALL PRIVILEGES ON crm_kemitraan_prod.* TO 'crm_prod'@'localhost';
FLUSH PRIVILEGES;
```

2. Salin `.env.production.example` ke environment server, isi seluruh nilai `GANTI_*`, dan pastikan `DEMO_MODE=false`.
3. Muat environment tersebut lalu jalankan `npm run db:init`.
4. Jalankan `npm run verify` dan `npm run build:cpanel`.

Database produksi baru tidak berisi lead, aktivitas, kampanye, biaya, sesi, atau akun demo. Hanya pengaturan dasar, empat brand, status pipeline, dan satu admin awal dari environment yang dibuat. Setelah admin terbentuk, hapus `INITIAL_ADMIN_PASSWORD` dari environment.

Paket siap upload berada di `DEPLOY-CPANEL-BARU/crm-smi-cpanel.tar.gz`. Untuk deployment manual cPanel gunakan panduan [`deploy/CPANEL-MANUAL.md`](deploy/CPANEL-MANUAL.md).

## Fitur yang berfungsi

- Login berbasis sesi server, password bcrypt, cookie `httpOnly`, dan pembatasan role.
- Admin mengelola seluruh lead, brand, status, pengguna, kampanye, biaya iklan harian, impor, pembagian lead, dan identitas aplikasi.
- Admin dapat membagikan lead kosong kepada AE, memindahkan penanggung jawab, dan mengoreksi informasi lead tanpa menghapus riwayat.
- AE dan Lead AE dapat memasukkan lead pribadi. Lead AE dapat memantau progres seluruh AE di bawah koordinasinya.
- Manajemen memiliki akses baca dashboard dan laporan.
- Deteksi duplikat berdasarkan WhatsApp dan brand.
- Pipeline sembilan tahap dengan audit pengguna dan waktu pada setiap perubahan status.
- Aktivitas WhatsApp, telepon, meeting, penawaran, catatan, dan jadwal follow-up.
- Dashboard, funnel, laporan performa AE, jumlah update follow-up, ekspor CSV, serta laporan per brand.
- Biaya iklan harian, CPL, dan biaya per deal hanya untuk role yang berhak.
- Impor CSV/XLSX dengan pratinjau, pemetaan kolom, validasi, dan ringkasan hasil.
- Logo website dan logo tiap brand dapat diunggah admin.
- UI desktop dan mobile dengan navbar bawah pada HP.

## Verifikasi

```bash
npm run verify
npm run build:cpanel
```

Pengujian otomatis mencakup normalisasi WhatsApp, duplikat, aktivitas, perubahan Deal, audit, akses tim, koreksi admin, biaya harian, dan migrasi state demo. Endpoint health tersedia di `/api/health`.

## Integrasi Meta Lead Ads

Struktur atribusi sudah tersedia, tetapi integrasi tetap ditandai belum aktif. Penyambungan membutuhkan Meta App ID dan App Secret, Page/Form ID, access token dengan izin yang sesuai, akses Business Manager/Page, URL HTTPS callback, dan verify token.

## Struktur penting

- `database/schema.sql` — skema MySQL dan master data awal.
- `scripts/init-db.mjs` — migrasi non-destruktif dan pembuatan admin awal.
- `lib/data.ts` — aturan akses, query, duplikat, audit, dashboard, dan laporan.
- `app/api` — endpoint server tervalidasi.
- `app/(crm)` — halaman aplikasi.
- `deploy` — konfigurasi dan panduan deployment.
