# CRM Lead Kemitraan

> CRM operasional berbahasa Indonesia untuk mengelola lead kemitraan dari akuisisi, distribusi ke Account Executive, follow-up, pipeline, hingga laporan performa dan biaya iklan.

![Next.js](https://img.shields.io/badge/Next.js-16.3.6-000000?logo=nextdotjs)
![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?logo=typescript&logoColor=white)
![MySQL](https://img.shields.io/badge/MySQL-8%2B-4479A1?logo=mysql&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-22%2B-5FA04E?logo=nodedotjs&logoColor=white)
![Tests](https://img.shields.io/badge/tests-18%20passed-0F766E)

![Dashboard CRM Lead Kemitraan](docs/screenshots/dashboard-desktop.png)

## Tentang proyek

CRM Lead Kemitraan dibangun untuk menyatukan pekerjaan Digital Marketing, Account Executive, Lead AE, dan Management dalam satu alur yang dapat diaudit. Aplikasi ini menangani pembagian lead, tindak lanjut harian, template WhatsApp, pipeline penjualan, daur ulang data lama, laporan kinerja, dan biaya iklan harian.

Antarmuka dirancang **mobile-first** karena AE melakukan sebagian besar update langsung dari ponsel setelah menghubungi calon mitra. Versi lokal memakai data demo di memori, sedangkan produksi memakai MySQL dan dapat dijalankan sebagai aplikasi Node.js di cPanel.

## Fitur utama

- Dashboard berbasis peran dengan prioritas lead belum dihubungi dan follow-up jatuh tempo.
- Manajemen lead dengan pencarian, filter, pembagian AE, koreksi admin, dan deteksi duplikat WhatsApp + brand.
- Form update terpadu untuk status, jenis aktivitas, hasil komunikasi, nilai potensi/deal, dan jadwal follow-up berikutnya.
- Template WhatsApp bawaan dan template pribadi dengan variabel nama, brand, dan AE.
- Pipeline sembilan tahap dengan riwayat status, pengguna, dan waktu perubahan.
- **Obral Data Lama** untuk mengambil kembali lead Lost/Drop atau lead milik AE nonaktif tanpa menghapus riwayat.
- Laporan performa brand dan AE, jumlah update, jadwal follow-up, konversi, dan ekspor CSV.
- Pencatatan biaya kampanye harian untuk menghitung CPL dan biaya per deal.
- Impor CSV/XLSX dengan preview, pemetaan kolom, validasi, dan ringkasan hasil.
- Pengelolaan pengguna, brand, logo, kampanye, status pipeline, dan identitas aplikasi oleh admin.
- RBAC untuk Admin/DM, AE, Lead AE, dan Management.
- Deployment standalone Next.js untuk cPanel dengan folder upload persisten.

## Tampilan aplikasi

### Operasional lead

| Daftar lead | Detail dan follow-up |
|---|---|
| ![Daftar lead desktop](docs/screenshots/lead-management-desktop.png) | ![Detail lead desktop](docs/screenshots/lead-detail-desktop.png) |

### Pipeline dan laporan

| Pipeline penjualan | Laporan performa |
|---|---|
| ![Pipeline desktop](docs/screenshots/pipeline-desktop.png) | ![Laporan performa desktop](docs/screenshots/reports-desktop.png) |

### Biaya iklan dan daur ulang lead

| Biaya iklan harian | Obral Data Lama |
|---|---|
| ![Biaya iklan harian](docs/screenshots/daily-ad-costs-desktop.png) | ![Obral Data Lama desktop](docs/screenshots/old-data-sale-desktop.png) |

### Pengalaman mobile AE

<p align="center">
  <img src="docs/screenshots/lead-list-mobile.png" width="23%" alt="Daftar lead mobile" />
  <img src="docs/screenshots/lead-update-mobile.png" width="23%" alt="Update lead mobile" />
  <img src="docs/screenshots/whatsapp-template-mobile.png" width="23%" alt="Template WhatsApp mobile" />
  <img src="docs/screenshots/old-data-sale-mobile.png" width="23%" alt="Obral Data Lama mobile" />
</p>

## Alur sistem

```mermaid
flowchart LR
    A[Lead masuk<br/>Manual / Import] --> B[Validasi dan deduplikasi]
    B --> C[Distribusi ke AE]
    C --> D[Kontak dan aktivitas]
    D --> E[Jadwal follow-up]
    E --> F[Pipeline penjualan]
    F -->|Deal| G[Laporan nilai deal]
    F -->|Lost / Drop| H[Obral Data Lama]
    H --> C
    I[Biaya iklan harian] --> J[CPL dan biaya per deal]
    G --> J
```

### Hak akses

| Peran | Akses utama |
|---|---|
| Admin / Digital Marketing | Seluruh lead, distribusi, pengguna, master data, impor, biaya iklan, laporan, dan pengaturan. |
| Account Executive | Lead sendiri, input lead pribadi, update aktivitas, follow-up, pipeline, template WhatsApp, dan data lama. |
| Lead AE | Seluruh fungsi AE serta monitoring lead dan progres anggota timnya. |
| Management | Dashboard dan laporan dalam mode baca. |

## Teknologi

- Next.js 16 App Router dan React 19
- TypeScript
- MySQL/MariaDB dengan `mysql2`
- Session server-side, cookie `httpOnly`, bcrypt, dan role-based access control
- Zod untuk validasi input
- ExcelJS untuk impor spreadsheet
- Vitest dan ESLint untuk quality gate
- Next.js standalone output untuk deployment cPanel

## Menjalankan versi lokal

Persyaratan: Node.js 22+ dan npm.

```bash
git clone https://github.com/EkaYahya/CRM-Perusahaan-Franchise.git
cd CRM-Perusahaan-Franchise
cp .env.local.example .env.development.local
npm install
npm run dev:local
```

Buka `http://localhost:3000`.

### Akun demo

| Peran | Email | Kata sandi |
|---|---|---|
| Admin Digital Marketing | `admin@demo.id` | `Demo123!` |
| Account Executive | `ae@demo.id` | `Demo123!` |
| Lead AE | `lead@demo.id` | `Demo123!` |
| Management | `management@demo.id` | `Demo123!` |

Mode demo hanya aktif pada development. Data tersimpan sementara di memori dan kembali ke kondisi awal ketika server dimulai ulang.

## Verifikasi

```bash
npm run verify
```

Perintah tersebut menjalankan lint, 18 pengujian alur bisnis, pemeriksaan TypeScript, dan build produksi. Pengujian mencakup normalisasi WhatsApp, deduplikasi, aktivitas, perubahan status, audit, akses tim, biaya harian, koreksi admin, dan alur Obral Data Lama.

## Deployment cPanel

Produksi membutuhkan MySQL 8+/MariaDB 10.6+ dan Node.js 22+.

```bash
npm run build:cpanel
```

Arsip upload dibuat di `DEPLOY-CPANEL-BARU/crm-smi-cpanel.tar.gz`. Lihat [panduan deployment cPanel](deploy/CPANEL-MANUAL.md) untuk konfigurasi aplikasi, environment, database, dan proses restart.

> File `.env`, kredensial database, data produksi, dan folder upload tidak disimpan di repository. Seluruh screenshot menggunakan data demo.

## Dokumentasi pengguna

- [Manual Book khusus Account Executive](docs/Manual-Book-CRM-Khusus-AE-20261201.pdf)
- [Manual Book CRM lengkap](docs/Manual-Book-CRM-Lead-Kemitraan-20260930.pdf)
- [Portfolio presentation dan panduan posting](docs/portfolio/POSTING-GUIDE.md)

## Struktur penting

```text
app/                  halaman dan API Next.js
components/           komponen UI dan form interaktif
lib/                  autentikasi, akses data, aturan bisnis, dan demo store
database/schema.sql   skema dan master data awal
scripts/init-db.mjs   migrasi non-destruktif dan bootstrap admin
deploy/               konfigurasi serta panduan cPanel
tests/                 pengujian alur bisnis
docs/                  manual book dan screenshot portfolio
```

## Status integrasi

Struktur atribusi kampanye sudah tersedia. Integrasi otomatis Meta Lead Ads belum diaktifkan karena membutuhkan Meta App, Page/Form ID, access token, izin Business Manager, callback HTTPS, dan verify token milik environment produksi.

---

Proyek portfolio full-stack yang berfokus pada workflow CRM nyata, keamanan akses, audit aktivitas, pengalaman mobile, dan deployment cPanel.
