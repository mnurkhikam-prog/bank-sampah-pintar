# Fix: Input Sampah Poin Tidak Masuk

## Masalah yang Diperbaiki

Ketika user menginput sampah melalui "Input Manual", poin tidak masuk ke total poin user.

### Root Cause (Penyebab Utama)

1. **Firestore Rules Terlalu Ketat**
   - Rule sebelumnya memerlukan `createdAt == request.time`, tetapi code menggunakan `serverTimestamp()` yang tidak compatible
   - Pengecekan `isValidId` terlalu ketat untuk auto-generated IDs dari Firestore

2. **Error Handling Kurang**
   - InputView tidak menampilkan error messages
   - handleManualInput tidak ada try-catch

3. **Kategori Logic Salah**
   - Cara menentukan kategori dari points tidak akurat

---

## Perubahan yang Dilakukan

### 1. ✅ Perbaiki Firestore Rules (`firestore.rules`)

**Sebelum:**
```javascript
function isValidTransaction(data) {
  return data.userId == request.auth.uid
    && data.type in ['collection', 'exchange']
    && data.points is number
    && data.createdAt == request.time  // ❌ Terlalu ketat!
    && data.status in ['pending', 'verified', 'completed'];
}

match /transactions/{transactionId} {
  allow create: if isSignedIn() 
    && isValidTransaction(incoming())
    && isValidId(transactionId);  // ❌ Terlalu ketat!
}
```

**Sesudah:**
```javascript
function isValidTransaction(data) {
  return data.userId == request.auth.uid
    && data.type in ['collection', 'exchange']
    && data.category is string  // ✅ Ditambah validasi kategori
    && data.amount is number     // ✅ Ditambah validasi amount
    && data.points is number
    && data.status in ['pending', 'verified', 'completed'];
    // ✅ Hapus check createdAt dan isValidId
}

match /transactions/{transactionId} {
  allow create: if isSignedIn() 
    && isValidTransaction(incoming());
}
```

### 2. ✅ Perbaiki InputView Component

**Tambahan:**
- Loading state saat mengirim
- Error message display
- Success confirmation
- Validasi input sebelum submit
- Reset form setelah berhasil

### 3. ✅ Perbaiki handleManualInput Function

**Sebelum:**
```typescript
const handleManualInput = async (pts: number) => {
  if (!user) return;
  const cat = WASTE_CATEGORIES.find(c => Number(pts / c.pointsPerKg) > 0)?.name || 'Manual';
  await addWasteTransaction(user.uid, { 
    category: cat, 
    amount: pts / (WASTE_CATEGORIES.find(c => c.name === cat)?.pointsPerKg || 100), 
    points: pts 
  });
  setCurrentView('dashboard');
};
```

**Sesudah:**
```typescript
const handleManualInput = async (categoryId: string, weight: number, pts: number) => {
  if (!user || !categoryId || !weight || !pts) return;
  
  try {
    const category = WASTE_CATEGORIES.find(c => c.id === categoryId);
    if (!category) throw new Error('Kategori tidak valid');
    
    const transactionId = await addWasteTransaction(user.uid, {
      category: category.name,
      amount: weight,
      points: pts
    });
    
    if (!transactionId) {
      throw new Error('Gagal menyimpan transaksi');
    }
    
    console.log('✓ Transaksi berhasil disimpan:', transactionId);
    
    setTimeout(() => {
      setCurrentView('dashboard');
    }, 1500);
  } catch (error: any) {
    console.error('❌ Error di handleManualInput:', error);
    throw error;
  }
};
```

**Perubahan:**
- ✅ Terima categoryId langsung (tidak derived dari points)
- ✅ Proper error handling dengan try-catch
- ✅ Console logging untuk debugging
- ✅ Validasi kategori sebelum save
- ✅ Cek return value dari addWasteTransaction

---

## Cara Memverifikasi Fix

### 1. Deploy Firestore Rules Baru
```bash
firebase deploy --only firestore:rules
```

### 2. Test Input Sampah

1. Buka aplikasi di `http://localhost:3000/`
2. Login dengan akun Anda
3. Klik **Input Manual**
4. Pilih kategori sampah
5. Masukkan berat (contoh: 2.5 kg)
6. Klik **Kirim Data & Klaim Poin**
7. Tunggu notifikasi "✓ Berhasil Dikirim!"
8. Kembali ke Dashboard
9. Lihat total poin sudah bertambah ✓

### 3. Lihat Console Logs untuk Debug

Buka DevTools (F12) → Console, dan lihat:
```
✓ Transaksi berhasil disimpan: abc123def456
```

Jika error:
```
❌ Error di handleManualInput: [error details]
```

---

## Firestore Rules Checklist

Setelah deploy rules baru, pastikan:

- [ ] Firestore Rules sudah ter-deploy dengan command `firebase deploy --only firestore:rules`
- [ ] Console tidak menampilkan error saat klik "Kirim Data"
- [ ] Poin bertambah di Dashboard setelah input
- [ ] Riwayat menunjukkan transaksi baru

---

## Jika Masih Ada Masalah

### 1. Cek Firestore Permissions di Firebase Console

1. Buka https://console.firebase.google.com/
2. Pilih project: `bank-sampah-pintar-4c99e`
3. Buka **Firestore Database** → **Data** tab
4. Cek apakah ada collection `transactions`
5. Lihat documents yang ada

### 2. Lihat Network Errors di DevTools

1. Buka DevTools (F12) → **Network** tab
2. Klik "Kirim Data & Klaim Poin"
3. Lihat request ke `/firestore.*` 
4. Cek response - apakah ada error message dari Firestore?

### 3. Cek Firestore Rules Syntax

1. Buka https://console.firebase.google.com/
2. Pilih project: `bank-sampah-pintar-4c99e`
3. Buka **Firestore Database** → **Rules** tab
4. Lihat apakah ada warning/error
5. Klik "Publish" untuk apply changes

### 4. Lihat Browser Console untuk Error Terperinci

```javascript
// Di browser console:
firebase.firestore().collection('transactions')
  .add({
    userId: 'test-user-id',
    type: 'collection',
    category: 'Plastik',
    amount: 2.5,
    points: 250,
    status: 'pending',
    createdAt: new Date()
  }).then(doc => {
    console.log('Success:', doc.id);
  }).catch(err => {
    console.error('Error:', err.message);
  });
```

---

## Firestore Data Structure (Expected)

Setelah input berhasil, Firestore harus menyimpan:

```
Collections: transactions
  Document ID: [auto-generated, e.g., "abc123def456"]
  {
    userId: "[current-user-uid]",
    type: "collection",
    category: "Plastik",  // atau kategori lain yang dipilih
    amount: 2.5,           // berat dalam kg
    points: 250,           // poin yang dihitung
    status: "pending",
    createdAt: [Timestamp]
  }
```

---

## Links Helpful

- [Firestore Rules Documentation](https://firebase.google.com/docs/firestore/security/start)
- [Firebase Console Firestore](https://console.firebase.google.com/project/bank-sampah-pintar-4c99e/firestore/data)
- [Firestore serverTimestamp()](https://firebase.google.com/docs/firestore/manage-data/add-data#timestamp)
