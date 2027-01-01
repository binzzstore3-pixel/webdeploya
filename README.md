# BINZZ DEPLOY
Deploy satu file HTML ke Vercel lewat REST API.

## Struktur
    app/page.js, app/history/page.js   halaman
    app/components/ui.js               header, tombol link
    app/api/deploy/                    POST deploy, GET status, GET history
    lib/server.js                      klien Vercel, autentikasi, rate limit

## Konfigurasi
1. Buat token di https://vercel.com/account/tokens (pilih scope akun/tim tujuan).
2. Salin `.env.example` menjadi `.env.local`, isi `VERCEL_TOKEN` dan `ADMIN_PASSWORD` (panjang dan acak).
3. Untuk tim, isi `VERCEL_TEAM_ID` (Team Settings > General).
4. Isi `NEXT_PUBLIC_*_URL` untuk tombol tambahan.

## Jalankan lokal (Node 20.9+)
    npm install
    npm run dev

## Deploy ke Vercel
1. Push folder ini ke repository GitHub.
2. Di Vercel: Add New > Project > impor repository.
3. Masukkan semua environment variable, lalu Deploy.
4. Setelah mengubah `NEXT_PUBLIC_*`, lakukan Redeploy.

## API
Header `x-admin-password` (URL-encoded) wajib, kecuali cek koneksi.
- `POST /api/deploy` (multipart: `name`, `file`) menghasilkan stream NDJSON berisi tahapan dan ID deployment.
- `GET /api/deploy/status` cek koneksi; `?id=dpl_...` cek deployment.
- `GET /api/deploy/history`

## Batasan keamanan
- Rate limit disimpan di memori per instance. Untuk batas ketat, pakai Upstash Redis atau Vercel Firewall.
- HTML boleh berisi JavaScript, sehingga filter tidak bisa menjamin file aman. Upload hanya file yang Anda percaya dan jangan bagikan password admin.
- Nama milik project lain yang tidak dibuat aplikasi ini ditolak agar tidak tertimpa.
- Riwayat dibaca dari 100 deployment terbaru di akun.

## Masalah umum
- "Vercel tidak terhubung": periksa token dan Team ID, lalu redeploy.
- URL meminta login: periksa Project Settings > Deployment Protection.
