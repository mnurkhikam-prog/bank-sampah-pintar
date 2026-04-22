# Debug: Gagal Mengirim Data

Error "⚠️ Gagal mengirim data. Coba lagi" terjadi ketika ada masalah di proses saving transaksi ke Firestore.

## ✅ Perbaikan yang Dilakukan

### 1. Fixed `addWasteTransaction` Function
**Masalah:**
- Error handling tidak proper throw error
- Format `amount` disimpan sebagai string (`"${data.amount}kg"`) padahal rule mengharapkan number
- Tidak ada validation input

**Solusi:**
- Ubah format amount ke number (tanpa suffix "kg")
- Tambah proper error handling dengan throw
- Tambah input validation
- Tambah detailed error messages untuk masing-masing Firestore error code
- Tambah console logging untuk debugging

### 2. Improved `handleManualInput` Function
**Tambahan:**
- Lebih verbose logging untuk track setiap step
- Lebih jelas error message
- Detailed error logging dengan message, code, dan stack

### 3. Better Error Messages
- Validasi parameter sebelum kirim
- Spesifik Firestore error codes (permission-denied, unauthenticated, invalid-argument)
- User-friendly error messages

---

## 🔧 Cara Debug

### Step 1: Lihat Browser Console
1. Refresh aplikasi: `http://localhost:3000/`
2. Buka DevTools (F12) → **Console** tab
3. Klik **Input Manual**
4. Input berat sampah
5. Klik **Kirim Data & Klaim Poin**
6. Lihat console logs:

**Jika berhasil:**
```
📤 Mengirim transaksi ke Firestore... {categoryId: 'plastic', weight: 2.5, pts: 250, userId: 'abc123'}
📋 Kategori ditemukan: Plastik
✅ Transaksi berhasil disimpan ke Firestore: {docId: 'xyz789', userId: 'abc123', ...}
✅ Transaksi berhasil disimpan: xyz789
🔄 Kembali ke Dashboard...
```

**Jika error:**
```
❌ Error di handleManualInput: {
  message: "Akses ditolak. Pastikan Firestore rules sudah benar.",
  code: "permission-denied",
  stack: "..."
}
```

### Step 2: Identifikasi Error Type

| Error Message | Penyebab | Solusi |
|---|---|---|
| `Akses ditolak. Pastikan Firestore rules sudah benar.` | Firestore rules deny access | Deploy rules baru: `firebase deploy --only firestore:rules` |
| `Anda belum login. Silakan login terlebih dahulu.` | User not authenticated | Login terlebih dahulu di aplikasi |
| `Data tidak valid. Periksa input Anda.` | Invalid field format | Pastikan semua field sudah correct format |
| `Data tidak lengkap` | Missing required fields | Pastikan categoryId, weight, points valid |
| `Kategori sampah tidak ditemukan` | Category ID salah | Pilih kategori yang ada di WASTE_CATEGORIES |
| `Gagal menyimpan transaksi - ID tidak didapat` | addDoc return undefined | Check Firestore connection |

### Step 3: Check Network Request

1. Di DevTools, buka **Network** tab
2. Filter dengan `firestore` atau `firestore.googleapis.com`
3. Klik **Kirim Data & Klaim Poin**
4. Lihat request yang ter-kirim:
   - Request harus ke `firestore.googleapis.com/...`
   - Response code 200 = berhasil
   - Response code 403 = permission denied
   - Response code 400/401 = authentication error

---

## 🚀 Quick Checklist

Pastikan semua ini sudah dilakukan:

- [ ] Firestore rules sudah deployed: `firebase deploy --only firestore:rules`
- [ ] User sudah login (bukan anonymous)
- [ ] Localhost sudah ditambahkan ke Authorized domains
- [ ] Sign-in methods Email/Password sudah enabled di Firebase Console
- [ ] Network tab menunjukkan response code 200 dari Firestore

---

## 🔍 Common Issues & Solutions

### Issue 1: Permission-Denied Error

**Error di Console:**
```
❌ Error di addWasteTransaction: {code: 'permission-denied'}
```

**Solusi:**
1. Deploy Firestore rules baru:
   ```bash
   firebase deploy --only firestore:rules
   ```

2. Verifikasi rules di Firebase Console:
   - Buka https://console.firebase.google.com/
   - Pilih project: `bank-sampah-pintar-4c99e`
   - Buka **Firestore Database** → **Rules** tab
   - Cek rules valid (no errors)
   - Click "Publish" jika belum

3. Rules harus allow create for transactions:
   ```javascript
   match /transactions/{transactionId} {
     allow create: if isSignedIn() && isValidTransaction(incoming());
   }
   ```

### Issue 2: Amount Format Error

**Masalah Lama:**
Kode lama menyimpan amount sebagai string: `"2.5kg"`
Rules mengharapkan number.

**Solusi:**
Code sudah diperbaiki - amount sekarang disimpan sebagai number langsung.

### Issue 3: Missing Categories in Constants

**Error:**
```
❌ handleManualInput: Parameter tidak lengkap
```

**Solusi:**
Pastikan categoryId sesuai dengan WASTE_CATEGORIES di App.tsx:
- 'plastic'
- 'cans'
- 'paper'
- 'glass'
- 'metal'

---

## 📊 Expected Firestore Data

Setelah transaksi berhasil disimpan, di Firestore harus ada:

```
Collection: transactions
  Document ID: [auto-generated, e.g., "abc123xyz"]
  {
    userId: "user-uid-123",
    type: "collection",
    category: "Plastik",
    amount: 2.5,              // ✅ number, bukan string
    points: 250,
    status: "pending",
    createdAt: Timestamp      // ✅ server-side timestamp
  }
```

---

## 📝 Lihat Data di Firestore Console

1. Buka https://console.firebase.google.com/
2. Pilih project: `bank-sampah-pintar-4c99e`
3. Buka **Firestore Database** → **Data** tab
4. Klik collection **transactions**
5. Lihat documents yang ada
6. Verifikasi data sesuai expected format di atas

---

## 🆘 Jika Masalah Tetap Ada

### Step 1: Check Console Logs
Copy error message lengkap dari console dan lihat error details.

### Step 2: Verifikasi Firestore Rules
```javascript
// Rules harus memiliki fungsi isValidTransaction yang accept:
// - userId (must match request.auth.uid)
// - type in ['collection', 'exchange']
// - category is string
// - amount is number
// - points is number
// - status in ['pending', 'verified', 'completed']
```

### Step 3: Manual Test di Browser Console

Buka DevTools → Console dan jalankan:

```javascript
// Test 1: Check if user is logged in
firebase.auth().currentUser; 
// Should return user object, not null

// Test 2: Try add document manually
db.collection('transactions').add({
  userId: firebase.auth().currentUser.uid,
  type: 'collection',
  category: 'Plastik',
  amount: 2.5,
  points: 250,
  status: 'pending',
  createdAt: firebase.firestore.FieldValue.serverTimestamp()
}).then(doc => {
  console.log('Success:', doc.id);
}).catch(err => {
  console.error('Error:', err.message, err.code);
});
```

---

## 📚 Related Files

- [firestore.rules](firestore.rules) - Firestore security rules
- [src/lib/firebase.ts](src/lib/firebase.ts) - addWasteTransaction function
- [src/App.tsx](src/App.tsx) - InputView dan handleManualInput
- [INPUT_WASTE_FIX.md](INPUT_WASTE_FIX.md) - Dokumentasi fix sebelumnya

---

## 🔗 Helpful Links

- [Firestore Error Codes](https://firebase.google.com/docs/firestore/common-tasks#error_handling)
- [Firestore Rules Guide](https://firebase.google.com/docs/firestore/security/start)
- [Firebase Console](https://console.firebase.google.com/project/bank-sampah-pintar-4c99e/firestore/data)
- [Firebase Debug Logging](https://firebase.google.com/docs/firestore/troubleshoot#enable_logging)
