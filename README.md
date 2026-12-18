# SGA SuperApp CMS — Frontend (`cms-sgauperapp-fe`)

Frontend Content Management System (CMS) terpadu untuk ekosistem **Cakrawala SGA SuperApp**. Aplikasi ini dirancang agar 100% kompatibel dengan kontrak API, skema validasi, dan sistem otorisasi ABAC pada repositori backend `sga-superapp`, dengan adopsi identitas visual dan standar antarmuka dari `sync-cakrawala`.

> **Status Saat Ini:** Berjalan dalam **Unintegrated / Contract Mock Mode** (`VITE_DATA_MODE=mock`). Seluruh operasi CRUD, ABAC permission gating, aturan bisnis domain, dan konversi upload WebP disimulasikan secara lokal di browser (`localStorage`) tanpa terhubung langsung ke server backend.

---

## 1. Tech Stack

| Layer | Teknologi | Keterangan |
|---|---|---|
| **Core Framework** | React 19 + TypeScript 5.8 + Vite 6 | Port dev `5173` sudah selaras dengan `CORS_ORIGIN` pada `sga-superapp-gateway`. |
| **Routing** | React Router v7 (SPA) | Nested route guards (`RequireAuth`, `RequireGuest`, `AccessGate`). |
| **Styling & Design System** | Tailwind CSS v4 + `lucide-react` | Palet hijau-teal SGA (`#00718b` primary, `#004354` deep surface, `#E2C15A` aksen emas, `#F2F8FA` background) + font `DM Sans` & `Source Sans 3`. |
| **Validasi & Form** | Zod v4 + React Hook Form | Menggunakan versi Zod yang sama dengan backend untuk validasi UUID, URL, tanggal, dan enum. |
| **Server State** | TanStack Query v5 | Memisahkan komponen UI dari data adapter sehingga mudah beralih dari Mock ke API asli. |
| **Image Pipeline** | Browser Canvas WebP Converter | Otomatis mengonversi gambar upload ke `image/webp` maksimal `2 MB` sesuai aturan Cloudflare R2 backend. |
| **Testing** | Vitest + Testing Library + jsdom | Pengujian kontrak skema Zod dan aturan bisnis mock. |

---

## 2. Cakupan Layanan CMS

CMS mengonsolidasikan **4 layanan backend** dari `sga-superapp`:

1. **Auth & RBAC (`/services/superapp-auth/*`, khusus `role === "admin"`)**
   - Manajemen akun (`Accounts`): daftar user, create, edit (`PUT`), ban/unban, hapus, assign/remove `user_role`, **System Role** (`admin`, `user`, `service account`), dan **Division** (`Executive Board` s/d `Student Advocacy And Welfare`).
   - **`Access Binding`** (`/services/superapp-auth/access-binding`): daftar layanan dengan kontrol status lifecycle binding Role ↔ Service (`Approve`, `Pending`, `Rejected`, `Revoke`) di registry internal `auth`.
   - **`Roles`** (`/services/superapp-auth/roles`): tabel terpadu berisi **Account**, **System Role (`admin` / `user` / `service account`)**, **Deskripsi**, **Status**, dan **Action**.
   - **`Registry & Permissions`**: manajemen `services`, `resources`, `actions`, dan matriks izin `read/create/update/delete`.
2. **SGA Profile (`/services/sga-profile/*`, ABAC `sga-superapp-profile`, payload `snake_case`)**
   - `Missions` (dengan `display_order`), `Divisions`, `Roles` (dengan `hierarchy_level`), `Members` (filter divisi/jabatan + upload foto WebP), dan `Events` (validasi tanggal + upload logo WebP).
3. **UKM Profile (`/services/ukm-profile/*`, ABAC `sga-superapp-ukm-profile`, payload `camelCase`)**
   - `Categories`, `UKM Profiles` (logo & cover banner), serta workspace detail per UKM untuk mengelola `Missions`, `Programs`, `Managements`, dan `Activities`.
4. **Cakfest (`/services/cakfest/*`, ABAC `sga-superapp-cakfest`, payload `camelCase`)**
   - `Categories`, `Timelines`, `Competitions` (`scoringType` `head2head` vs `judged` bersifat *immutable* saat edit), serta workspace detail adaptif:
     - **Mode `head2head`**: `Stages`, `Teams & Members` (soft delete `includeDeleted`, proteksi 1 `leader` per tim), `Matches & Live Match Events`.
     - **Mode `judged`**: `Stages`, `Contestants` (peringatan reset `totalScore` & `finalRank` saat *Advance Stage*), dan `Jury Scoring` (`contestant_events` dengan recompute atomik).
   - `System Logs`: audit trail *read-only* hasil mutasi match dan penilaian juri.

---

## 3. Struktur Direktori

```text
src/
├── app/
│   ├── auth-context.tsx        # Session state, ABAC helper (hasAccess, canAccessService), persona switcher
│   ├── guards.tsx              # RequireAuth, RequireGuest, AccessGate
│   ├── providers.tsx           # QueryClientProvider, ToastProvider, AuthProvider
│   └── router.tsx              # Definisi route seluruh 4 layanan
├── components/
│   ├── layout/AppShell.tsx     # Sidebar navy + Service Switcher + Floating Glass Header + Profile Dropdown
│   ├── media/ImageUploadField.tsx
│   └── ui/                     # Button, Input, Select, Textarea, Card, Badge, DataTable, Modal, Drawer, Toast
├── config/
│   ├── env.ts                  # VITE_DATA_MODE & VITE_API_BASE_URL
│   └── services.ts             # Registry metadata & menu 4 service CMS
├── contracts/                  # Kontrak TypeScript & skema Zod v4 sesuai backend
│   ├── common.ts
│   ├── auth.ts
│   ├── sga-profile.ts
│   ├── ukm-profile.ts
│   └── cakfest.ts
├── features/                   # Halaman UI per service (auth, sga-profile, ukm-profile, cakfest)
├── services/
│   ├── http-client.ts          # Kerangka fetch client untuk gateway-api (siap dipakai saat integrasi)
│   ├── index.ts                # Entry point data access layer
│   └── mock/                   # MockDatabase (localStorage) + simulasi aturan bisnis 4 service
└── utils/
    ├── cn.ts
    ├── date.ts
    └── image-webp.ts           # Konversi file gambar ke image/webp <= 2MB
```

---

## 4. Menjalankan Secara Lokal

### Prasyarat
- Node.js `>= 20`
- `npm` (atau `pnpm`)

### Instalasi & Development
```bash
# 1. Install dependencies
npm install

# 2. Salin konfigurasi environment (opsional, default sudah mode mock)
cp .env.example .env

# 3. Jalankan dev server (http://localhost:5173)
npm run dev
```

### Scripts Lainnya
```bash
npm run typecheck   # Cek tipe TypeScript (tsc -b --noEmit)
npm test            # Jalankan unit test kontrak & mock business rules (Vitest)
npm run build       # Build production bundle ke dist/
npm run preview     # Preview hasil build di port 5173
```

> **Catatan Windows PowerShell:** Jika `npm` terblokir ExecutionPolicy, gunakan `npm.cmd` (mis. `npm.cmd run dev`, `npm.cmd test`).

---

## 5. Akun Demo (Mode Mock)

Semua akun demo memakai password: **`Password123!`**

| Akun | Email | Role | Cakupan Akses |
|---|---|---|---|
| **Super Admin** | `admin@sga-cakrawala.org` | `admin` | Penuh (Auth & RBAC + SGA Profile + UKM Profile + Cakfest) |
| **Editor SGA** | `sga.editor@sga-cakrawala.org` | `user` | SGA Profile (`read`, `create`, `update`) |
| **Koordinator UKM** | `ukm.coord@sga-cakrawala.org` | `user` | UKM Profile (`read`, `create`, `update`, `delete`) |
| **Panitia Cakfest** | `panitia.cakfest@sga-cakrawala.org` | `user` | Cakfest (`read`, `create`, `update` + `system_log:read`) |
| **Service Accounts (9 akun)** | `authserviceadmin@sga-cakrawala.org`, `cakfest@sga-cakrawala.org`, `sgaprofile@gmail.com`, `media@cakrawala.com`, `pr@cakrawala.com`, `icd@cakrawala.com`, `bnp@cakrawala.com`, `advo@cakrawala.com`, `ukm@cakrawala.com` | `service account` | Akses penuh lintas layanan |

Anda juga dapat berpindah akun secara instan melalui **Menu Profil (pojok kanan atas) → Uji Persona / ABAC (Mock)** atau mereset seluruh data simulasi lewat **Reset Mock Database**.

---

## 6. Kesiapan Integrasi Backend (`sga-superapp`)

Ketika siap mengintegrasikan ke `apps/gateway-api` (`http://localhost:8787`):
1. Ubah `VITE_DATA_MODE=api` dan atur `VITE_API_BASE_URL` di `.env`.
2. Proxy Vite di `vite.config.ts` sudah memetakan `/auth`, `/sga-profile`, `/ukm-profile`, dan `/cakfest` ke gateway port `8787`.
3. Implementasikan adapter API di `src/services/api/*` menggunakan `gatewayRequest` dari `src/services/http-client.ts` dan hubungkan ke `src/services/index.ts` tanpa mengubah komponen UI maupun skema di `src/contracts/*`.
