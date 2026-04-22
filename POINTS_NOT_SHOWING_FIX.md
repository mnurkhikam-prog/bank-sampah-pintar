# Fix: Poin Tidak Muncul di Dashboard & Tukar Hadiah

## Masalah

Ketika user berhasil input sampah dan klaim poin:
- ✅ Transaksi tersimpan di Firestore
- ❌ Poin tidak muncul di Dashboard
- ❌ Poin tidak bisa digunakan untuk tukar hadiah

## Root Cause (Penyebab Utama)

### 1. **Firestore Rules Terlalu Restrictive untuk List Transactions** ❌
```javascript
// BEFORE (SALAH)
allow list: if isSignedIn();  // Allow list ALL transactions dari semua user!
```

Seharusnya hanya list transaction milik user sendiri:
```javascript
// AFTER (BENAR)
allow list: if isSignedIn() && resource.data.userId == request.auth.uid;
```

### 2. **Error Handling di `subscribeToHistory` Silent Fail** ❌
Ketika ada error di query, error handler memanggil `handleFirestoreError()` yang tidak throw error. Akibatnya:
- Query error silent fail
- Callback tidak dipanggil
- `history = []` (empty)
- `points = 0`
- User tidak tahu ada error

### 3. **Kurang Logging untuk Debug** ❌
Tidak ada console logs yang menunjukkan:
- Apakah transactions berhasil di-fetch
- Berapa banyak transactions yang ditemukan
- Berapa total points yang dihitung

---

## ✅ Perubahan yang Dilakukan

### 1. Fixed Firestore Rules (`firestore.rules`)
```javascript
// Sebelum
allow list: if isSignedIn();

// Sesudah (BENAR)
allow list: if isSignedIn() && resource.data.userId == request.auth.uid;
```

### 2. Improved Error Handling di `subscribeToHistory`
- Console log jika ada error
- Tetap panggil callback dengan empty array jika error
- Spesifik error messages untuk permission-denied dan failed-precondition

### 3. Added Detailed Console Logging
- Log setiap kali fetch transactions
- Log berapa banyak transactions ditemukan
- Log kalkulasi total points
- Log setup/cleanup subscriptions

---

## 🚀 Deployment Steps

### Step 1: Deploy Firestore Rules Baru
```bash
firebase deploy --only firestore:rules
```

**Output yang diharapkan:**
```
+ firestore: released rules firestore.rules to cloud.firestore
+ Deploy complete!
```

### Step 2: Refresh Aplikasi
1. Buka aplikasi di `http://localhost:3000/`
2. Logout jika sudah login
3. Login kembali
4. Lihat console logs (F12)

### Step 3: Test Points Display

**Scenario 1: User baru (belum ada transaksi)**
1. Login dengan akun baru
2. Buka DevTools → Console
3. Lihat logs:
   ```
   👤 Setting up subscriptions for user: abc123
   📊 subscribeToHistory: Ditemukan 0 transactions untuk user abc123: []
   💰 Points calculated from 0 transactions: {transactions: [], total: 0}
   ```
4. Dashboard harus menampilkan **0 Poin** ✓

**Scenario 2: Input sampah baru**
1. Klik **Input Manual**
2. Masukkan berat (contoh: 2.5 kg) → **Kirim Data**
3. Tunggu notifikasi "✓ Berhasil Dikirim!"
4. Lihat console logs:
   ```
   📊 subscribeToHistory: Ditemukan 1 transactions untuk user abc123:
   [{id: 'xyz789', category: 'Plastik', points: 250, ...}]
   💰 Points calculated from 1 transactions: {transactions: [{id: 'xyz789', points: 250}], total: 250}
   ```
5. Dashboard harus menampilkan **250 Poin** ✓
6. Klik **Tukar Poin** → pilih hadiah yang cost ≤ 250 poin → button harus aktif (tidak grayed out) ✓

---

## 🔍 Debug Checklist

Jika poin masih tidak muncul, cek ini:

### 1. Deploy Rules Berhasil?
```bash
firebase deploy --only firestore:rules
```
Pastikan output: `+ Deploy complete!`

### 2. Lihat Console Logs (F12 → Console)
Setelah login, pastikan ada logs:
```
👤 Setting up subscriptions for user: [user-id]
📊 subscribeToHistory: Ditemukan [X] transactions untuk user [user-id]
```

Jika tidak ada logs, berarti:
- Subscription tidak setup
- Subscribe error (lihat error logs)

### 3. Cek Error Messages di Console

**Error: `permission-denied`**
```
❌ subscribeToHistory error: {code: 'permission-denied', message: '...'}
⚠️ Access denied. Check Firestore rules.
```
→ Ulang deploy rules: `firebase deploy --only firestore:rules`

**Error: `failed-precondition` (index required)**
```
❌ subscribeToHistory error: {code: 'failed-precondition'}
⚠️ Index required. Check Firestore indexes.
```
→ Buka error message di console, ada link untuk create index
→ Klik link tersebut untuk auto-create index
→ Tunggu index selesai di-create (5-10 menit)
→ Refresh aplikasi

### 4. Verify Firestore Data

1. Buka https://console.firebase.google.com/
2. Pilih project: `bank-sampah-pintar-4c99e`
3. Buka **Firestore Database** → **Data** tab
4. Lihat collection **transactions**
5. Cek:
   - Ada documents untuk user Anda?
   - Field `userId` match dengan user ID Anda?
   - Field `points` ada dan tidak empty?

### 5. Manual Test di Browser Console

```javascript
// Check user
firebase.auth().currentUser;  // Should return user object

// Check if we can query transactions
db.collection('transactions')
  .where('userId', '==', firebase.auth().currentUser.uid)
  .orderBy('createdAt', 'desc')
  .get()
  .then(snapshot => {
    console.log('Found transactions:', snapshot.docs.map(d => d.data()));
  })
  .catch(err => {
    console.error('Error:', err.message, err.code);
  });
```

---

## 📊 Expected Console Output Flow

Setelah fix dan deploy, berikut expected flow:

**Step 1: User Login**
```
👤 Setting up subscriptions for user: user-uid-123
📊 subscribeToHistory: Ditemukan 0 transactions untuk user user-uid-123: []
💰 Points calculated from 0 transactions: {transactions: [], total: 0}
```

**Step 2: Input Sampah (Input Manual)**
```
📤 Mengirim transaksi ke Firestore...
📋 Kategori ditemukan: Plastik
✅ Transaksi berhasil disimpan ke Firestore: {docId: 'xyz789', ...}
✅ Transaksi berhasil disimpan: xyz789
🔄 Kembali ke Dashboard...
```

**Step 3: Dashboard Auto-Updates (Real-time)**
```
📊 subscribeToHistory: Ditemukan 1 transactions untuk user user-uid-123:
[{id: 'xyz789', category: 'Plastik', amount: 2.5, points: 250, status: 'pending', ...}]
💰 Points calculated from 1 transactions: 
{transactions: [{id: 'xyz789', points: 250}], total: 250}
```

Dashboard otomatis update menampilkan **250 Poin** ✓

---

## 🔗 Firestore Rules - Complete

Berikut rules lengkap yang sudah di-fix:

```javascript
match /transactions/{transactionId} {
  // ✅ FIXED: List hanya untuk own transactions
  allow list: if isSignedIn() && resource.data.userId == request.auth.uid;
  
  // ✅ Get hanya untuk own transactions
  allow get: if isSignedIn() && resource.data.userId == request.auth.uid;
  
  // ✅ Create allowed untuk authenticated users
  allow create: if isSignedIn() 
    && isValidTransaction(incoming());
  
  // ✅ Prevent modification
  allow update: if false; 
  allow delete: if false;
}
```

---

## ⚡ Quick Checklist

- [ ] Deploy firestore rules: `firebase deploy --only firestore:rules`
- [ ] Refresh aplikasi (F5 atau Ctrl+R)
- [ ] Logout dan Login kembali
- [ ] Input sampah baru di "Input Manual"
- [ ] Lihat console logs (F12) untuk verify data flow
- [ ] Dashboard menampilkan poin baru ✓
- [ ] Tukar Hadiah - button aktif untuk hadiah dengan cost ≤ poin Anda ✓

---

## 📝 Related Files Modified

- `firestore.rules` - Fixed list rule untuk transactions
- `src/lib/firebase.ts` - Improved error handling di subscribeToHistory
- `src/App.tsx` - Added detailed console logging untuk debug

---

## 🆘 Jika Masih Ada Masalah

1. **Cek Firestore Rules di Firebase Console**
   - https://console.firebase.google.com/project/bank-sampah-pintar-4c99e/firestore/rules
   - Pastikan tidak ada error/warning (selain unused function warnings)

2. **Cek Firestore Indexes**
   - https://console.firebase.google.com/project/bank-sampah-pintar-4c99e/firestore/indexes
   - Pastikan ada index untuk: `transactions` collection, `userId` + `createdAt`
   - Jika tidak ada, create manually atau via error message link

3. **Lihat Network Requests di DevTools**
   - F12 → Network tab
   - Filter: `firestore`
   - Cek requests setelah input sampah
   - Response code 200 = OK, 403 = permission denied

4. **Cek Firestore Data Manually**
   - Buka Firebase Console → Firestore Data
   - Lihat collection `transactions`
   - Verify data struktur match dengan expected format
