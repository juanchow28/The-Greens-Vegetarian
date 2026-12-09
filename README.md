# THE GREENS VEGETARIAN

Sistem pemesanan dan kasir restoran vegetarian (login, administrator, laporan, struk, foto menu).

## Struktur file
- `index.html` : halaman utama
- `style.css` : tampilan
- `app.js` : logika aplikasi
- `firebase-config.js` : konfigurasi Firebase (WAJIB diisi)
- `firestore.rules` : aturan keamanan database (tempel di Firebase Console)

## Pemasangan
1. Buat proyek di https://console.firebase.google.com lalu tambahkan **Web App**; salin konfigurasinya ke `firebase-config.js`.
2. **Authentication > Sign-in method**: aktifkan **Email/Password**.
3. **Firestore Database**: buat database, buka tab **Rules**, tempel isi `firestore.rules`, lalu **Publish**.
4. Unggah semua file ke repositori GitHub (jaga semuanya dalam satu folder).
5. **Settings > Pages**: pilih branch `main` dan folder `/ (root)`.
6. **Authentication > Settings > Authorized domains**: tambahkan `namaanda.github.io`.

## Pemakaian
- Login pertama kali: akun yang dibuat saat database kosong otomatis menjadi **Administrator**.
- Administrator membuat pengguna dan mengatur izin **Pesan** / **Kasir** / **Aktif**.
- Aplikasi harus dibuka lewat `https://` (GitHub Pages) atau server lokal (`python3 -m http.server`); membuka file `index.html` langsung (file://) tidak berfungsi karena memakai ES module.
