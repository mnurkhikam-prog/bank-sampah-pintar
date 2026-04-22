import { initializeApp } from 'firebase/app';
import { 
  getAuth, 
  signInWithPopup, 
  GoogleAuthProvider, 
  signOut, 
  onAuthStateChanged,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  updateProfile,
  User 
} from 'firebase/auth';
import { 
  getFirestore, 
  collection, 
  addDoc, 
  query, 
  where, 
  orderBy, 
  onSnapshot,
  serverTimestamp,
  doc,
  setDoc,
  getDoc,
  getDocFromServer
} from 'firebase/firestore';

// Firebase config loaded from environment
const firebaseConfig = {
  apiKey: "AIzaSyDn7MWzyCrTTO3cAVIjETYebH6LuMybVRQ",
  authDomain: "bank-sampah-pintar-4c99e.firebaseapp.com",
  projectId: "bank-sampah-pintar-4c99e",
  storageBucket: "bank-sampah-pintar-4c99e.firebasestorage.app",
  messagingSenderId: "431908665769",
  appId: "1:431908665769:web:f95d1c717806b73f13acb8",
  measurementId: "G-SGK1BB6ZBH",
  firestoreDatabaseId: "(default)"
};

// Validate Firebase configuration
if (!firebaseConfig.apiKey || !firebaseConfig.authDomain) {
  console.error('Firebase configuration is missing required fields:', {
    hasApiKey: !!firebaseConfig.apiKey,
    hasAuthDomain: !!firebaseConfig.authDomain,
    hasProjectId: !!firebaseConfig.projectId,
  });
}

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);

const googleProvider = new GoogleAuthProvider();
googleProvider.addScope('profile');
googleProvider.addScope('email');

// Error handler based on instructions
export interface FirestoreErrorInfo {
  error: string;
  operationType: 'create' | 'update' | 'delete' | 'list' | 'get' | 'write';
  path: string | null;
  authInfo: {
    userId: string;
    email: string;
    emailVerified: boolean;
    isAnonymous: boolean;
    providerInfo: { providerId: string; displayName: string; email: string; }[];
  }
}

// Error handler for auth-specific errors
export function handleAuthError(error: any): string {
  const errorCode = error?.code;
  const errorMessage = error?.message || '';
  
  if (errorCode === 'auth/configuration-not-found') {
    const msg = `
      🔴 Firebase Authentication Configuration Error
      
      Domain Anda tidak terdaftar di Firebase Console.
      
      ✅ SOLUSI:
      1. Buka https://console.firebase.google.com/
      2. Pilih project: bank-sampah-pintar-4c99e
      3. Masuk ke Authentication → Settings → Authorized domains
      4. Tambahkan domain Anda (contoh: localhost, 127.0.0.1, atau URL production)
      5. Refresh halaman aplikasi Anda
      
      📚 Dokumentasi: Lihat file FIREBASE_AUTH_SETUP.md
    `;
    console.error(msg);
    return msg;
  }
  
  if (errorCode === 'auth/operation-not-allowed') {
    const msg = `
      🔴 Firebase Authentication Method Not Enabled
      
      Metode autentikasi yang Anda gunakan belum diaktifkan di Firebase Console.
      
      ✅ SOLUSI - Aktifkan Sign-in Methods:
      1. Buka https://console.firebase.google.com/
      2. Pilih project: bank-sampah-pintar-4c99e
      3. Masuk ke Authentication → Sign-in method
      4. Aktifkan provider berikut:
         • Email/Password - untuk login/register dengan email
         • Google - untuk login dengan Google
      5. Refresh halaman aplikasi Anda
      
      📚 Dokumentasi: Lihat file FIREBASE_AUTH_SETUP.md
    `;
    console.error(msg);
    return msg;
  }
  
  if (errorCode === 'auth/internal-error' && errorMessage.includes('configuration')) {
    return handleAuthError({ code: 'auth/configuration-not-found' });
  }
  
  // Generic auth error handler
  const errorDescriptions: { [key: string]: string } = {
    'auth/invalid-email': 'Format email tidak valid',
    'auth/user-disabled': 'Akun pengguna telah dinonaktifkan',
    'auth/user-not-found': 'Pengguna tidak ditemukan',
    'auth/wrong-password': 'Password tidak sesuai',
    'auth/email-already-in-use': 'Email sudah terdaftar',
    'auth/weak-password': 'Password terlalu lemah (minimal 6 karakter)',
    'auth/too-many-requests': 'Terlalu banyak percobaan login. Coba lagi nanti',
  };
  
  const description = errorDescriptions[errorCode] || errorMessage;
  return `Auth Error [${errorCode}]: ${description}`;
}

export function handleFirestoreError(error: any, operation: FirestoreErrorInfo['operationType'], path: string | null = null) {
  if (error?.message?.includes('Missing or insufficient permissions')) {
    const errorInfo: FirestoreErrorInfo = {
      error: error.message,
      operationType: operation,
      path: path,
      authInfo: {
        userId: auth.currentUser?.uid || 'unauthenticated',
        email: auth.currentUser?.email || '',
        emailVerified: auth.currentUser?.emailVerified || false,
        isAnonymous: auth.currentUser?.isAnonymous || false,
        providerInfo: auth.currentUser?.providerData.map(p => ({
          providerId: p.providerId,
          displayName: p.displayName || '',
          email: p.email || ''
        })) || []
      }
    };
    throw JSON.stringify(errorInfo);
  }
  throw error;
}

// Auth functions
export const loginWithGoogle = async () => {
  try {
    const result = await signInWithPopup(auth, googleProvider);
    const user = result.user;
    
    // Create/update user profile in Firestore
    const userRef = doc(db, 'users', user.uid);
    const userSnap = await getDoc(userRef);
    
    if (!userSnap.exists()) {
      await setDoc(userRef, {
        displayName: user.displayName || 'Guest',
        photoURL: user.photoURL || '',
        level: 1,
        totalWaste: 0,
        role: 'user'
      });
    }
    
    return user;
  } catch (error: any) {
    const friendlyError = handleAuthError(error);
    console.error(friendlyError);
    throw error;
  }
};

export const logout = () => signOut(auth);

export const registerWithEmail = async (email: string, pass: string, name: string) => {
  try {
    const result = await createUserWithEmailAndPassword(auth, email, pass);
    await updateProfile(result.user, { displayName: name });
    
    // Create profile in Firestore
    const userRef = doc(db, 'users', result.user.uid);
    await setDoc(userRef, {
      displayName: name,
      photoURL: '',
      level: 1,
      totalWaste: 0,
      role: 'user'
    });
    
    return result.user;
  } catch (error: any) {
    const friendlyError = handleAuthError(error);
    console.error(friendlyError);
    throw error;
  }
};

export const loginWithEmail = async (email: string, pass: string) => {
  try {
    const result = await signInWithEmailAndPassword(auth, email, pass);
    return result.user;
  } catch (error: any) {
    const friendlyError = handleAuthError(error);
    console.error(friendlyError);
    throw error;
  }
};

// Firestore functions
export const addWasteTransaction = async (userId: string, data: { category: string, amount: number, points: number }) => {
  try {
    if (!userId || !data.category || !data.amount || !data.points) {
      throw new Error('Data transaksi tidak lengkap');
    }
    
    const docRef = await addDoc(collection(db, 'transactions'), {
      userId,
      type: 'collection',
      category: data.category,
      amount: data.amount,
      points: data.points,
      createdAt: serverTimestamp(),
      status: 'pending'
    });
    
    console.log('✅ Transaksi berhasil disimpan ke Firestore:', {
      docId: docRef.id,
      userId,
      category: data.category,
      amount: data.amount,
      points: data.points
    });
    
    return docRef.id;
  } catch (error: any) {
    console.error('❌ Error di addWasteTransaction:', error);
    
    // Parse Firestore-specific errors
    if (error?.code === 'permission-denied') {
      throw new Error('Akses ditolak. Pastikan Firestore rules sudah benar.');
    }
    if (error?.code === 'unauthenticated') {
      throw new Error('Anda belum login. Silakan login terlebih dahulu.');
    }
    if (error?.code === 'invalid-argument') {
      throw new Error('Data tidak valid. Periksa input Anda.');
    }
    
    // Generic error message
    throw new Error(error?.message || 'Gagal menyimpan data transaksi');
  }
};

export const subscribeToHistory = (userId: string, callback: (docs: any[]) => void) => {
  console.log(`👤 Setting up subscribeToHistory for user: ${userId}`);
  
  // Simple query without orderBy to avoid needing composite index
  // We'll sort client-side instead
  const q = query(
    collection(db, 'transactions'),
    where('userId', '==', userId)
  );

  return onSnapshot(q, (snapshot) => {
    console.log(`📥 Firestore returned ${snapshot.docs.length} documents`);
    
    const items = snapshot.docs.map(doc => {
      const data = doc.data();
      console.log(`  📄 Doc ${doc.id}:`, {
        userId: data.userId,
        category: data.category,
        points: data.points,
        createdAt: data.createdAt?.toDate?.()?.toISOString() || 'null'
      });
      
      return {
        id: doc.id,
        ...data,
        date: data.createdAt?.toDate?.()?.toLocaleDateString('id-ID', { 
          day: 'numeric', 
          month: 'short', 
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit'
        }) || 'Memproses...'
      };
    }).sort((a, b) => {
      // Sort by createdAt descending (newest first)
      const aTime = a.createdAt?.toDate?.() || new Date(0);
      const bTime = b.createdAt?.toDate?.() || new Date(0);
      return bTime.getTime() - aTime.getTime();
    });
    
    const total = items.reduce((acc, curr) => acc + (curr.points || 0), 0);
    console.log(`📊 subscribeToHistory: Total ${items.length} transactions, ${total} points`);
    console.log(`📋 Transactions:`, items);
    
    callback(items);
  }, (error: any) => {
    const errorCode = error?.code;
    const errorMsg = error?.message;
    
    console.error('❌ subscribeToHistory error:', {
      code: errorCode,
      message: errorMsg,
      userId
    });
    
    if (errorCode === 'permission-denied') {
      console.error('⚠️ PERMISSION DENIED');
      console.error('   Fix: Make sure Firestore rules allow list for own transactions');
    }
    
    // Always call callback even on error to prevent UI freeze
    console.log('   Returning empty array to prevent UI freeze');
    callback([]);
  });
};

// Connection Test
async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error: any) {
    if (error?.message?.includes('the client is offline')) {
      console.error("Please check your Firebase configuration.");
    }
  }
}
testConnection();
