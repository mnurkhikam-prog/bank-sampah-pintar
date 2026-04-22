# Firebase Authentication Setup Guide

## Error: `auth/configuration-not-found`

Jika Anda mengalami error `Firebase: Error (auth/configuration-not-found)`, ikuti langkah-langkah di bawah ini.

### Penyebab Umum

Error ini terjadi ketika domain aplikasi Anda tidak terdaftar sebagai authorized domain di Firebase Console.

### Solusi

#### 1. **Tambahkan Domain ke Authorized Domains**

1. Buka [Firebase Console](https://console.firebase.google.com/)
2. Pilih project `bank-sampah-pintar-4c99e`
3. Masuk ke **Authentication** → **Settings** → **Authorized domains**
4. Tambahkan domain Anda:
   - **Untuk development lokal**: Tambahkan `localhost` dan `127.0.0.1`
   - **Untuk Cloud Run**: Tambahkan URL Cloud Run yang disediakan
   - **Untuk production**: Tambahkan domain produksi Anda

#### 2. **Pastikan Firebase Authentication Sudah Diaktifkan**

1. Di Firebase Console, buka **Authentication**
2. Klik tab **Sign-in method**
3. Pastikan provider berikut sudah diaktifkan:
   - **Email/Password** (jika menggunakan email login)
   - **Google** (jika menggunakan Google login)

#### 3. **Untuk Development di Localhost**

Jika mengembangkan di `localhost:3000` atau `127.0.0.1:3000`:

1. Jalankan aplikasi:
   ```bash
   npm run dev
   ```

2. Akses aplikasi dari URL yang sama dengan yang ditampilkan di console
3. Tambahkan `localhost` ke authorized domains di Firebase Console

#### 4. **Clear Browser Cache dan Cookies**

Kadang error ini muncul karena cache browser. Cobalah:
- Buka DevTools (F12)
- Application → Cookies → Hapus Firebase-related cookies
- Refresh halaman

#### 5. **Verifikasi Konfigurasi Firebase**

Buka browser console (F12) dan cek apakah ada error:

```javascript
// Di browser console:
console.log(firebase.getAuth().app.options);
```

Harus menampilkan konfigurasi Firebase dengan `authDomain` yang benar:
```
{
  apiKey: "AIzaSyDn7MWzyCrTTO3cAVIjETYebH6LuMybVRQ",
  authDomain: "bank-sampah-pintar-4c99e.firebaseapp.com",
  projectId: "bank-sampah-pintar-4c99e",
  ...
}
```

### Konfigurasi Firebase Saat Ini

```
- Project ID: bank-sampah-pintar-4c99e
- Auth Domain: bank-sampah-pintar-4c99e.firebaseapp.com
- API Key: AIzaSyDn7MWzyCrTTO3cAVIjETYebH6LuMybVRQ
```

### Debug Mode

Untuk melihat informasi debug lebih detail, buka browser console dan lakukan:

```javascript
// Enable Firebase debug logging
firebase.initializeApp(config); // Akan menampilkan config details
firebase.auth().useEmulator('localhost', 9099); // Jika menggunakan auth emulator
```

### Jika Masalah Masih Berlanjut

1. **Cek Network Tab** - Buka DevTools → Network tab dan lihat request ke authserver
2. **Lihat Firestore Rules** - Pastikan firestore.rules memungkinkan akses
3. **Reset Firebase Cache** - Jalankan:
   ```bash
   npm run clean
   npm install
   npm run build
   npm run dev
   ```

---

## Error: `auth/operation-not-allowed`

Error ini terjadi ketika metode autentikasi belum diaktifkan di Firebase Console.

### Penyebab

Aplikasi menggunakan:
- **Google Sign-In** (`loginWithGoogle`)
- **Email/Password** (`registerWithEmail`, `loginWithEmail`)

Jika salah satu atau keduanya belum diaktifkan, akan muncul error ini.

### Solusi - Aktifkan Sign-in Methods

1. Buka [Firebase Console](https://console.firebase.google.com/)
2. Pilih project `bank-sampah-pintar-4c99e`
3. Masuk ke **Authentication** → **Sign-in method**
4. **Aktifkan provider berikut:**

#### A. Email/Password (untuk login/register dengan email)
- Klik **Email/Password**
- Toggle **Enable** menjadi ON
- Klik **Save**

#### B. Google (untuk login dengan Google)
- Klik **Google**
- Toggle **Enable** menjadi ON
- Jika diminta, pilih Support email Anda
- Klik **Save**

5. Refresh halaman aplikasi Anda di `http://localhost:3000/`

### Links Helpful

- [Firebase Authentication Authorized Domains](https://firebase.google.com/docs/auth/web/start#set_up_sign-in_methods)
- [Firebase Console](https://console.firebase.google.com/)
- [Firebase Web SDK Troubleshooting](https://firebase.google.com/docs/auth/web#error_codes)
