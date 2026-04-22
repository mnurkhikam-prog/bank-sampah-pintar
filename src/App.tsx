/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { 
  LayoutDashboard, 
  Scan, 
  User as UserIcon, 
  History as HistoryIcon, 
  Gift, 
  Trash2, 
  Weight, 
  ChevronRight,
  ArrowRight,
  Camera,
  X,
  PlusCircle,
  LogOut,
  Coins
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useState, useEffect } from 'react';
import { 
  auth, 
  loginWithGoogle, 
  logout, 
  addWasteTransaction, 
  subscribeToHistory,
  db,
  loginWithEmail,
  registerWithEmail
} from './lib/firebase';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { doc, onSnapshot } from 'firebase/firestore';

// --- Types ---
type View = 'login' | 'dashboard' | 'scan' | 'profile' | 'exchange' | 'history' | 'input';

interface WasteCategory {
  id: string;
  name: string;
  icon: any;
  pointsPerKg: number;
  color: string;
}

interface Transaction {
  id: string;
  date: string;
  type: string;
  amount: string;
  points: number;
}

interface Reward {
  id: string;
  name: string;
  cost: number;
  image: string;
}

// --- Constants ---
const WASTE_CATEGORIES: WasteCategory[] = [
  { id: 'plastic', name: 'Plastik', icon: Trash2, pointsPerKg: 100, color: 'bg-blue-100 text-blue-600' },
  { id: 'cans', name: 'Kaleng', icon: Coins, pointsPerKg: 150, color: 'bg-orange-100 text-orange-600' },
  { id: 'paper', name: 'Kertas', icon: HistoryIcon, pointsPerKg: 80, color: 'bg-green-100 text-green-600' },
  { id: 'glass', name: 'Kaca', icon: Trash2, pointsPerKg: 120, color: 'bg-purple-100 text-purple-600' },
  { id: 'metal', name: 'Logam', icon: Weight, pointsPerKg: 200, color: 'bg-gray-100 text-gray-600' },
];

const REWARDS: Reward[] = [
  { id: 'e-wallet', name: 'Saldo E-Wallet Rp 10.000', cost: 1000, image: 'https://images.unsplash.com/photo-1580519542036-c47de6196ba5?w=400&q=80' },
  { id: 'rice', name: 'Beras 1kg', cost: 1500, image: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=400&q=80' },
  { id: 'voucher', name: 'Voucher Belanja Rp 50.000', cost: 4500, image: 'https://images.unsplash.com/photo-1556742044-3c52d6e88c62?w=400&q=80' },
];

// --- Components ---

const Login = () => {
  const [loading, setLoading] = useState(false);
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleGoogleLogin = async () => {
    setLoading(true);
    setError(null);
    try {
      await loginWithGoogle();
    } catch (error: any) {
      setError(error.message);
      setLoading(false);
    }
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      if (isRegister) {
        await registerWithEmail(email, password, name);
      } else {
        await loginWithEmail(email, password);
      }
    } catch (error: any) {
      setError(error.message);
      setLoading(false);
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0 }} 
      animate={{ opacity: 1 }}
      className="min-h-screen grid md:grid-cols-2 bg-white lg:bg-[#f0fdf4]"
      id="login-page"
    >
      {/* Visual Side - Desktop Only */}
      <div className="hidden lg:flex flex-col items-center justify-center p-12 relative overflow-hidden bg-emerald-600">
        <div className="relative z-10 text-white space-y-6 max-w-md">
          <div className="w-16 h-16 bg-white/20 backdrop-blur-lg rounded-2xl flex items-center justify-center mb-8">
            <Trash2 className="w-10 h-10 text-white" />
          </div>
          <h1 className="text-5xl font-black tracking-tight">Daur Ulang Jadi Hadiah.</h1>
          <div className="flex gap-4 pt-4">
          </div>
        </div>
        
        {/* Abstract Deco */}
        <div className="absolute -right-20 -bottom-20 w-96 h-96 bg-emerald-500 rounded-full opacity-50 blur-3xl"></div>
        <div className="absolute -left-20 -top-20 w-80 h-80 bg-emerald-400 rounded-full opacity-30 blur-3xl"></div>
        <Coins className="absolute right-10 top-10 w-48 h-48 text-white/10 rotate-12" />
      </div>

      {/* Form Side */}
      <div className="flex flex-col items-center justify-center p-8 bg-white lg:rounded-l-[40px] shadow-2xl relative z-10 overflow-y-auto">
        <div className="w-full max-w-sm space-y-8 py-8">
          <div className="lg:hidden text-center space-y-2 mb-12">
            <div className="mx-auto w-16 h-16 bg-emerald-100 rounded-2xl flex items-center justify-center">
              <Trash2 className="w-10 h-10 text-emerald-600" />
            </div>
            <h1 className="text-3xl font-bold text-emerald-900 leading-none">Sampah<br/>Pintar</h1>
          </div>

          <div className="space-y-2">
            <h2 className="text-3xl font-black text-slate-800 tracking-tight">{isRegister ? 'Buat Akun Baru' : 'Selamat Datang!'}</h2>
            <p className="text-slate-400 text-sm">{isRegister ? 'Daftar untuk mulai mengelola sampah.' : 'Silakan masuk ke akun Anda.'}</p>
          </div>

          {error && (
            <div className="p-4 bg-rose-50 border border-rose-100 rounded-2xl text-rose-600 text-xs font-bold">
              {error}
            </div>
          )}

          <form onSubmit={handleEmailAuth} className="space-y-4">
            {isRegister && (
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Nama Lengkap</label>
                <input 
                  type="text" 
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Andika Wijaya" 
                  className="w-full p-4 rounded-2xl bg-slate-50 border-2 border-transparent focus:border-emerald-500 focus:bg-white outline-none transition-all font-medium text-slate-800"
                  required={isRegister}
                />
              </div>
            )}
            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Alamat Email</label>
              <input 
                type="email" 
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nama@email.com" 
                className="w-full p-4 rounded-2xl bg-slate-50 border-2 border-transparent focus:border-emerald-500 focus:bg-white outline-none transition-all font-medium text-slate-800"
                required
              />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Kata Sandi</label>
              <input 
                type="password" 
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••" 
                className="w-full p-4 rounded-2xl bg-slate-50 border-2 border-transparent focus:border-emerald-500 focus:bg-white outline-none transition-all font-medium text-slate-800"
                required
              />
            </div>

            <button 
              type="submit"
              disabled={loading}
              className="w-full py-4 bg-emerald-600 text-white rounded-2xl font-black shadow-xl shadow-emerald-100 hover:bg-emerald-700 active:scale-[0.98] transition-all disabled:opacity-50"
            >
              {loading ? 'Memproses...' : (isRegister ? 'Daftar Sekarang' : 'Masuk Sekarang')}
            </button>
          </form>

          <div className="relative py-2">
            <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-slate-100"></div></div>
            <div className="relative flex justify-center text-[10px] uppercase"><span className="bg-white px-4 text-slate-400 font-bold tracking-[0.2em]">Atau</span></div>
          </div>

          <div className="space-y-4">
            <button 
              type="button"
              onClick={handleGoogleLogin}
              disabled={loading}
              className="w-full py-4 border-2 border-slate-100 rounded-2xl flex items-center justify-center gap-3 hover:bg-slate-50 transition-all font-bold text-slate-600 disabled:opacity-50"
            >
              <img src="https://www.svgrepo.com/show/475656/google-color.svg" className="w-5 h-5" alt="google" />
              {isRegister ? 'Daftar dengan Google' : 'Masuk dengan Google'}
            </button>
            
            <p className="text-center text-sm font-medium text-slate-500">
              {isRegister ? 'Sudah punya akun?' : 'Belum punya akun?'} {' '}
              <button 
                type="button"
                onClick={() => setIsRegister(!isRegister)}
                className="text-emerald-600 font-bold hover:underline"
              >
                {isRegister ? 'Masuk' : 'Daftar Gratis'}
              </button>
            </p>
          </div>
        </div>
      </div>
    </motion.div>
  );
};


const Layout = ({ children, activeView, setView, user }: { children: React.ReactNode, activeView: View, setView: (v: View) => void, user: User }) => {
  return (
    <div className="min-h-screen bg-[#f0fdf4] flex relative overflow-x-hidden">
      {/* Sidebar for Desktop */}
      <aside className="hidden md:flex w-72 bg-white border-r border-emerald-100 flex-col sticky top-0 h-screen p-6 z-40">
        <div className="flex items-center gap-3 mb-10 px-2 text-left">
          <div className="bg-emerald-600 p-2 rounded-xl text-white shadow-lg shadow-emerald-100">
            <Trash2 className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-emerald-900 leading-none">Bank Sampah</h1>
            <span className="text-emerald-600 font-bold text-lg">Pintar</span>
          </div>
        </div>

        <nav className="flex-1 space-y-2">
          {[
            { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
            { id: 'scan', label: 'Scan Sampah', icon: Scan },
            { id: 'history', label: 'Riwayat', icon: HistoryIcon },
            { id: 'exchange', label: 'Tukar Poin', icon: Gift },
            { id: 'input', label: 'Input Manual', icon: PlusCircle },
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => setView(item.id as View)}
              className={`w-full flex items-center gap-4 px-4 py-3 rounded-2xl transition-all font-semibold text-sm ${activeView === item.id ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-100' : 'text-slate-500 hover:bg-emerald-50 hover:text-emerald-600'}`}
            >
              <item.icon className="w-5 h-5" />
              {item.label}
            </button>
          ))}
        </nav>

        <div className="mt-auto border-t border-slate-100 pt-6">
          <button 
            onClick={logout}
            className="w-full flex items-center gap-4 px-4 py-3 rounded-2xl text-red-500 hover:bg-red-50 transition-all font-semibold text-sm"
          >
            <LogOut className="w-5 h-5" />
            Keluar Akun
          </button>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        {/* Desktop Header Top Bar */}
        <header className="hidden md:flex items-center justify-between px-8 py-4 bg-white/50 backdrop-blur-md border-b border-emerald-50 sticky top-0 z-30">
          <div className="flex items-center gap-4">
            <h2 className="font-bold text-slate-800 capitalize leading-none">{activeView}</h2>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-right">
              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">User Aktif</p>
              <p className="text-xs font-bold text-emerald-600">{user.displayName}</p>
            </div>
            {user.photoURL ? (
              <img src={user.photoURL} alt="avatar" className="w-10 h-10 rounded-full border-2 border-emerald-500" onClick={() => setView('profile')} />
            ) : (
              <div 
                className="w-10 h-10 rounded-full border-2 border-emerald-500 bg-emerald-100 flex items-center justify-center font-bold text-emerald-700 cursor-pointer"
                onClick={() => setView('profile')}
              >
                {user.displayName?.[0] || 'U'}
              </div>
            )}
          </div>
        </header>

        <main className="flex-grow p-4 md:p-8 max-w-7xl mx-auto w-full pb-24 md:pb-8">
          {children}
        </main>
      </div>

      {/* Bottom Navigation for Mobile Only */}
      <nav className="md:hidden fixed bottom-4 left-6 right-6 bg-white rounded-2xl shadow-2xl border border-emerald-100 px-6 py-3 flex justify-around items-center z-50">
        <button 
          onClick={() => setView('dashboard')}
          className={`flex flex-col items-center gap-1 transition-all ${activeView === 'dashboard' ? 'text-emerald-600 font-bold' : 'text-slate-400'}`}
          id="nav-dashboard"
        >
          <div className={`${activeView === 'dashboard' ? 'bg-emerald-50' : ''} p-2 rounded-xl transition-all`}>
            <LayoutDashboard className="w-5 h-5" />
          </div>
          <span className="text-[9px] uppercase tracking-tighter">Beranda</span>
        </button>
        
        <div className="relative -top-8">
          <button 
            onClick={() => setView('scan')}
            className="bg-emerald-600 w-14 h-14 rounded-full border-4 border-emerald-50 text-white flex items-center justify-center shadow-lg active:scale-90 hover:scale-110 transition-all"
            id="nav-scan"
          >
            <Scan className="w-7 h-7" />
          </button>
        </div>

        <button 
          onClick={() => setView('profile')}
          className={`flex flex-col items-center gap-1 transition-all ${activeView === 'profile' ? 'text-emerald-600 font-bold' : 'text-slate-400'}`}
          id="nav-profile"
        >
          <div className={`${activeView === 'profile' ? 'bg-emerald-50' : ''} p-2 rounded-xl transition-all`}>
            <UserIcon className="w-5 h-5" />
          </div>
          <span className="text-[9px] uppercase tracking-tighter">Profil</span>
        </button>
      </nav>
    </div>
  );
};


const Dashboard = ({ points, setView, user, recentActivities }: { points: number, setView: (v: View) => void, user: User, recentActivities: any[] }) => {
  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }} 
      animate={{ opacity: 1, y: 0 }}
      className="space-y-4 md:grid md:grid-cols-12 md:grid-rows-auto md:gap-6 md:space-y-0"
    >
      {/* Header - Mobile Only */}
      <div className="md:hidden flex justify-between items-center mb-2 px-1">
        <div className="flex items-center gap-3">
          <div className="bg-emerald-600 p-2 rounded-xl text-white">
            <Trash2 className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-bold text-emerald-900 leading-none text-left">Sampah<br/>Pintar</h1>
        </div>
        {user.photoURL ? (
          <img src={user.photoURL} alt="avatar" className="w-10 h-10 rounded-full border-2 border-emerald-500" />
        ) : (
          <div className="w-10 h-10 rounded-full border-2 border-emerald-500 bg-emerald-100 flex items-center justify-center font-bold text-emerald-700">
            {user.displayName?.[0] || 'U'}
          </div>
        )}
      </div>

      {/* Points Card - Main Bento Element */}
      <div className="md:col-span-8 md:row-span-2 bento-card eco-gradient text-white flex flex-col justify-between relative overflow-hidden" id="points-widget">
        <div className="relative z-10 p-2 text-left">
          <p className="text-emerald-100 text-xs font-medium uppercase tracking-widest mb-1 opacity-80">Saldo Poin Kamu</p>
          <div className="flex items-end gap-2">
            <h2 className="text-5xl font-extrabold tracking-tighter">{points.toLocaleString()}</h2>
            <span className="text-emerald-100 mb-1 font-medium italic text-lg opacity-60">Poin</span>
          </div>
          <p className="mt-2 text-emerald-50/70 text-sm italic">Setara dengan modal masa depan yang lebih hijau</p>
        </div>
        
        <div className="relative z-10 flex gap-3 mt-8 p-2">
          <button 
            onClick={() => setView('exchange')}
            className="bg-white/20 hover:bg-white/30 px-6 py-3 rounded-full text-sm font-bold backdrop-blur-sm transition-all border border-white/30"
          >
            Tukar Hadiah
          </button>
          <button 
            onClick={() => setView('input')}
            className="bg-white text-emerald-700 px-6 py-3 rounded-full text-sm font-bold shadow-xl hover:shadow-emerald-200/50 active:scale-95 transition-all"
          >
            Input Manual
          </button>
        </div>
        
        <div className="absolute -right-6 -bottom-6 opacity-10">
          <Coins className="w-56 h-56" />
        </div>
      </div>

      {/* Mini Action / Scan Card */}
      <div 
        onClick={() => setView('scan')}
        className="md:col-span-4 md:row-span-2 bento-card bg-emerald-50 flex flex-col items-center justify-center text-center gap-4 border-dashed border-2 border-emerald-200 cursor-pointer hover:border-emerald-500 hover:scale-[1.02] active:scale-95 group"
      >
        <div className="w-20 h-20 rounded-full bg-white flex items-center justify-center text-emerald-600 shadow-xl group-hover:scale-110 transition-transform">
          <Scan className="w-10 h-10" />
        </div>
        <div>
          <p className="font-bold text-emerald-800 text-xl">Scan Sekarang</p>
          <p className="text-xs text-emerald-600 px-6 leading-relaxed opacity-70">Identifikasi sampah menggunakan AI & kamera</p>
        </div>
      </div>

      {/* Categories - Grid Arrangement on Web */}
      <div className="md:col-span-12 bento-card flex flex-col gap-6 py-8">
        <div className="flex justify-between items-center px-2">
          <div>
            <h3 className="font-bold text-slate-800 text-lg leading-none">Kategori Sampah</h3>
            <p className="text-xs text-slate-500 mt-1">Pilih kategori untuk melihat detail poin</p>
          </div>
          <button className="text-xs font-bold text-emerald-600 px-4 py-2 bg-emerald-50 rounded-full hover:bg-emerald-100 transition-all">Panduan Lengkap</button>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-6">
          {WASTE_CATEGORIES.map((cat) => (
            <div key={cat.id} className="flex flex-col items-center gap-4 p-6 bg-slate-50 rounded-[32px] border border-slate-100 hover:bg-white hover:shadow-xl hover:shadow-emerald-50 hover:border-emerald-200 transition-all cursor-pointer group text-center">
              <div className={`w-16 h-16 rounded-2xl flex items-center justify-center ${cat.color} group-hover:scale-110 group-hover:rotate-6 transition-transform`}>
                <cat.icon className="w-8 h-8" />
              </div>
              <div>
                <span className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Kategori</span>
                <span className="text-sm font-bold text-slate-700 uppercase tracking-tighter">{cat.name}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* History & Rewards - Two column on desktop */}
      <div className="md:col-span-12 lg:col-span-7 bento-card flex flex-col gap-6">
        <div className="flex justify-between items-center px-1">
          <h3 className="font-bold text-slate-800 text-lg leading-none text-left">Aktivitas Terakhir</h3>
          <button onClick={() => setView('history')} className="text-xs font-bold text-emerald-600 hover:underline">Lihat Seluruh Aktivitas</button>
        </div>
        <div className="space-y-4">
          {recentActivities.slice(0, 4).map((activity) => (
            <div key={activity.id} className="flex items-center justify-between p-4 bg-slate-50/50 rounded-2xl border border-slate-100/50 hover:bg-white hover:shadow-xl hover:shadow-emerald-50 transition-all group">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-white flex items-center justify-center text-emerald-600 shadow-sm group-hover:bg-emerald-600 group-hover:text-white transition-all">
                  <Trash2 className="w-6 h-6" />
                </div>
                <div className="text-left">
                  <p className="font-bold text-slate-800 leading-none mb-1">{activity.category || 'Sampah Umum'}</p>
                  <p className="text-[10px] text-slate-400 uppercase tracking-widest font-bold font-mono">{activity.date} • {activity.amount}</p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-emerald-600 font-black text-lg">+{activity.points}</p>
                <p className="text-[10px] text-slate-300 font-black uppercase">Points</p>
              </div>
            </div>
          ))}
          {recentActivities.length === 0 && (
            <div className="py-10 text-center text-slate-400 font-medium">Beri kontribusi pertamamu sekarang!</div>
          )}
        </div>
      </div>

      <div className="md:col-span-12 lg:col-span-5 bento-card bg-emerald-950 text-white flex flex-col justify-between overflow-hidden relative p-8">
        <div className="relative z-10 space-y-6">
          <div className="bg-emerald-500/20 text-emerald-400 w-fit px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border border-emerald-500/20">
            Referral Program
          </div>
          <h3 className="font-bold text-3xl leading-tight">Mulai Berbagi &<br />Dapatkan Bonus!</h3>
          <p className="text-emerald-200/50 text-sm leading-relaxed max-w-xs">Ajak temanmu bergabung dan dapatkan bonus 500 poin untuk setiap pendaftaran terverifikasi.</p>
          <div className="bg-emerald-900/50 border border-emerald-800 p-4 rounded-2xl flex justify-between items-center backdrop-blur-sm">
            <span className="font-mono text-lg tracking-[0.2em] font-bold text-emerald-200">ECO-PINTAR</span>
            <button className="text-xs font-black bg-emerald-600 hover:bg-emerald-500 transition-colors px-4 py-2 rounded-xl">SALIN</button>
          </div>
        </div>
        <div className="absolute -right-16 -bottom-16 opacity-10 rotate-12 scale-150 pointer-events-none">
          <Coins className="w-64 h-64" />
        </div>
      </div>
    </motion.div>
  );
};

const ScanView = ({ onClose }: { onClose: () => void }) => {
  const [isScanning, setIsScanning] = useState(true);
  
  useEffect(() => {
    const timer = setTimeout(() => setIsScanning(false), 3000);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="fixed inset-0 z-[100] md:p-8 flex items-center justify-center">
      {/* Backdrop */}
      <motion.div 
        initial={{ opacity: 0 }} 
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="absolute inset-0 bg-emerald-950/80 backdrop-blur-xl" 
      />

      <motion.div 
        initial={{ opacity: 0, scale: 0.9, y: 20 }} 
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.9, y: 20 }}
        className="w-full h-full md:max-w-4xl md:h-auto md:max-h-[85vh] bg-black md:rounded-[40px] flex flex-col relative overflow-hidden shadow-2xl"
        id="scan-interface"
      >
        <div className="p-6 flex justify-between items-center text-white relative z-10">
          <button onClick={onClose} className="w-12 h-12 rounded-2xl bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors">
            <X className="w-6 h-6" />
          </button>
          <div className="text-center">
            <span className="block font-black uppercase tracking-widest text-[10px] opacity-60">AI Scanner</span>
            <span className="font-bold text-lg">Pindai Objek</span>
          </div>
          <div className="w-12"></div>
        </div>

        <div className="flex-1 min-h-[400px] flex flex-col items-center justify-center relative">
          {/* Placeholder for Camera */}
          <div className="absolute inset-0 overflow-hidden">
            <img src="https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?w=1200&q=80" alt="camera feed" className="w-full h-full object-cover opacity-60 grayscale-[0.5]" />
          </div>
          
          {/* Scan Frame */}
          <div className="relative w-72 h-72 border-2 border-white/50 rounded-[40px] overflow-hidden">
            <div className="absolute inset-x-0 top-0 h-10 bg-gradient-to-b from-emerald-500/20 to-transparent"></div>
            <div className="absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-emerald-500/20 to-transparent"></div>
            
            {isScanning && (
              <motion.div 
                animate={{ top: ['0%', '100%', '0%'] }}
                transition={{ repeat: Infinity, duration: 2.5, ease: "easeInOut" }}
                className="absolute left-0 right-0 h-[2px] bg-emerald-400 shadow-[0_0_25px_#34d399]"
              />
            )}
            
            <div className="absolute inset-0 border-[20px] border-black/40 pointer-events-none"></div>
          </div>
          <p className="text-white/80 mt-8 text-sm font-black uppercase tracking-widest z-10 animate-pulse">Scanning...</p>
        </div>

        <div className="p-8 flex justify-center z-10 md:pb-12 bg-gradient-to-t from-black via-black/80 to-transparent">
          <button className="group w-20 h-20 rounded-full border-4 border-white/20 flex items-center justify-center active:scale-90 hover:border-emerald-500 transition-all duration-300">
            <div className="w-16 h-16 rounded-full bg-white flex items-center justify-center shadow-[0_0_20px_rgba(255,255,255,0.3)] group-hover:scale-110 transition-transform">
              <Camera className="w-8 h-8 text-black" />
            </div>
          </button>
        </div>

        {!isScanning && (
          <motion.div 
            initial={{ y: 200 }} 
            animate={{ y: 0 }}
            className="absolute bottom-6 left-6 right-6 md:left-1/2 md:-translate-x-1/2 md:w-full md:max-w-lg bg-white p-6 rounded-[32px] z-[110] shadow-2xl border border-slate-100"
          >
            <div className="flex items-center gap-5">
              <div className="w-16 h-16 bg-emerald-600 rounded-2xl flex items-center justify-center text-white shadow-xl shadow-emerald-100">
                <Trash2 className="w-8 h-8" />
              </div>
              <div className="flex-1">
                <h4 className="font-extrabold text-slate-800 text-lg tracking-tight">Kardus/Kertas Ditemukan!</h4>
                <p className="text-xs text-slate-400 font-bold uppercase tracking-wider mt-1">Estimasi: 0.8kg • Jenis: Kertas</p>
              </div>
              <div className="text-right">
                <p className="text-emerald-600 font-black text-xl">+120</p>
                <p className="text-[10px] text-slate-300 font-black tracking-widest uppercase">PTS</p>
              </div>
            </div>
            <button 
              onClick={onClose}
              className="w-full mt-6 bg-emerald-600 text-white font-black py-4 rounded-2xl hover:bg-emerald-700 transition-all shadow-xl shadow-emerald-100"
            >
              Konfirmasi & Klaim
            </button>
          </motion.div>
        )}
      </motion.div>
    </div>
  );
};

const ExchangeView = ({ points, setView }: { points: number, setView: (v: View) => void }) => {
  return (
    <motion.div 
      initial={{ opacity: 0, x: 20 }} 
      animate={{ opacity: 1, x: 0 }}
      className="space-y-8"
      id="exchange-menu"
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button onClick={() => setView('dashboard')} className="md:hidden p-2 bg-white rounded-xl shadow-sm border border-slate-100">
            <ChevronRight className="w-6 h-6 rotate-180" />
          </button>
          <h2 className="text-3xl font-black text-slate-800 tracking-tight">Katalog Hadiah</h2>
        </div>
        <div className="hidden md:flex bg-emerald-50 px-4 py-2 rounded-2xl border border-emerald-100 items-center gap-3">
          <Gift className="w-5 h-5 text-emerald-600" />
          <span className="text-sm font-bold text-emerald-700">Tukar poin dengan hadiah menarik</span>
        </div>
      </div>

      <div className="bento-card eco-gradient p-10 text-white flex flex-col md:flex-row justify-between items-center relative overflow-hidden group shadow-2xl shadow-emerald-200">
        <div className="relative z-10 text-center md:text-left">
          <p className="text-emerald-100 text-xs font-black uppercase tracking-[0.2em] mb-2 opacity-80">Saldo Poin Kamu</p>
          <div className="flex items-center justify-center md:justify-start gap-3">
            <p className="text-6xl font-black">{points.toLocaleString()}</p>
            <span className="text-xl font-bold bg-white/20 px-4 py-1 rounded-xl">PTS</span>
          </div>
          <p className="mt-4 text-emerald-50 text-sm font-medium">Kumpulkan lebih banyak poin untuk klaim hadiah eksklusif!</p>
        </div>
        <div className="mt-8 md:mt-0 relative z-10">
          <div className="w-32 h-32 bg-white/10 rounded-full flex items-center justify-center backdrop-blur-md border border-white/20 group-hover:scale-110 transition-transform duration-500">
            <Gift className="w-16 h-16 text-white" />
          </div>
        </div>
        <div className="absolute -left-10 -bottom-10 w-48 h-48 bg-white/5 rounded-full blur-3xl"></div>
        <div className="absolute right-20 top-0 w-32 h-32 bg-emerald-400/20 rounded-full blur-2xl"></div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 pb-10">
        {REWARDS.map((reward) => (
          <div key={reward.id} className="bento-card group flex flex-col p-5 gap-5 hover:shadow-2xl hover:shadow-emerald-100/50 hover:-translate-y-2 transition-all duration-300">
            <div className="h-56 rounded-3xl overflow-hidden relative shadow-inner">
              <img src={reward.image} alt={reward.name} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" />
              <div className="absolute top-4 right-4 bg-emerald-600 text-white px-4 py-2 rounded-2xl shadow-lg font-black text-sm border border-emerald-500">
                {reward.cost.toLocaleString()} Pts
              </div>
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-end p-6">
                <p className="text-white text-xs font-medium leading-relaxed">Ketuk untuk melihat rincian penukaran hadiah ini.</p>
              </div>
            </div>
            <div className="flex flex-col flex-1 justify-between gap-6">
              <div>
                <h4 className="font-bold text-slate-800 text-xl tracking-tight leading-none mb-2">{reward.name}</h4>
                <p className="text-xs text-slate-400 font-medium">Proses penukaran instan & aman langsung ke akun Anda.</p>
              </div>
              <button className={`w-full py-4 rounded-2xl text-sm font-black transition-all ${points >= reward.cost ? 'bg-emerald-600 text-white shadow-xl shadow-emerald-100 hover:bg-emerald-700 hover:scale-[1.02]' : 'bg-slate-100 text-slate-400 cursor-not-allowed grayscale'}`}>
                {points >= reward.cost ? 'Tukarkan Sekarang' : 'Butuh ' + (reward.cost - points).toLocaleString() + ' Poin lagi'}
              </button>
            </div>
          </div>
        ))}
      </div>
    </motion.div>
  );
};

const InputView = ({ onAdd }: { onAdd: (categoryId: string, weight: number, pts: number) => Promise<void> }) => {
  const [weight, setWeight] = useState('');
  const [selectedCat, setSelectedCat] = useState('plastic');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async () => {
    setError(null);
    setSuccess(false);
    
    const weightNum = Number(weight || 0);
    const pointsNum = weightNum * (WASTE_CATEGORIES.find(c => c.id === selectedCat)?.pointsPerKg || 0);

    console.log('📝 InputView handleSubmit:', { weight, weightNum, selectedCat, pointsNum });

    if (!weight || weightNum <= 0) {
      setError('Masukkan berat sampah yang valid');
      console.error('❌ Validation failed: invalid weight');
      return;
    }

    setLoading(true);
    try {
      console.log('📤 InputView: Calling onAdd...');
      await onAdd(selectedCat, weightNum, pointsNum);
      console.log('✅ InputView: onAdd succeeded');
      setSuccess(true);
      setWeight('');
      setSelectedCat('plastic');
      setTimeout(() => setSuccess(false), 3000);
    } catch (err: any) {
      console.error('❌ InputView error:', err?.message);
      setError(err.message || 'Gagal mengirim data. Coba lagi.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }} 
      animate={{ opacity: 1, y: 0 }}
      className="max-w-2xl mx-auto space-y-8"
    >
      <div className="flex flex-col gap-2">
        <h2 className="text-3xl font-black text-slate-800 tracking-tight leading-none">Input Manual</h2>
        <p className="text-slate-400 font-medium text-sm">Masukkan detail sampah untuk klaim poin Anda secara manual.</p>
      </div>

      <div className="bento-card bg-white p-8 space-y-10">
        {error && (
          <div className="p-4 bg-red-50 border border-red-200 rounded-2xl text-red-600 text-sm font-bold animate-pulse">
            ❌ {error}
          </div>
        )}
        {success && (
          <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl text-emerald-600 text-sm font-bold animate-bounce">
            ✅ Berhasil dikirim! Poin sedang ditambahkan...
          </div>
        )}

        <div className="space-y-4">
          <label className="text-xs font-black text-slate-400 uppercase tracking-[0.2em]">Pilih Kategori Sampah</label>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            {WASTE_CATEGORIES.map((cat) => (
              <button 
                key={cat.id}
                onClick={() => setSelectedCat(cat.id)}
                disabled={loading}
                className={`flex flex-col items-center gap-3 p-4 rounded-3xl transition-all border-2 text-center disabled:opacity-50 ${selectedCat === cat.id ? 'bg-emerald-50 border-emerald-500 text-emerald-700 shadow-lg shadow-emerald-50' : 'bg-white border-slate-100 text-slate-400 hover:border-emerald-200'}`}
              >
                <div className={`p-3 rounded-2xl ${selectedCat === cat.id ? 'bg-emerald-600 text-white' : 'bg-slate-50'}`}>
                  <cat.icon className="w-6 h-6" />
                </div>
                <span className="text-[10px] font-black uppercase tracking-widest">{cat.name}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-8">
          <div className="space-y-4">
            <label className="text-xs font-black text-slate-400 uppercase tracking-[0.2em]">Berat Estimasi (KG)</label>
            <div className="flex items-center gap-4 bg-slate-50 p-5 rounded-2xl border-2 border-transparent focus-within:border-emerald-500 focus-within:bg-white transition-all">
              <Weight className="w-8 h-8 text-slate-300" />
              <input 
                type="number" 
                placeholder="0.0" 
                className="bg-transparent w-full focus:outline-none font-black text-2xl text-slate-800 placeholder:text-slate-200"
                value={weight}
                onChange={(e) => setWeight(e.target.value)}
                disabled={loading}
                id="input-weight"
              />
              <span className="font-black text-slate-300">KG</span>
            </div>
          </div>

          <div className="space-y-4">
            <label className="text-xs font-black text-slate-400 uppercase tracking-[0.2em]">Poin Yang Didapat</label>
            <div className="bg-emerald-600 p-5 rounded-2xl flex items-center justify-between text-white shadow-xl shadow-emerald-100">
              <div className="flex items-center gap-3">
                <Coins className="w-8 h-8 opacity-50" />
                <span className="text-2xl font-black">
                  {(Number(weight || 0) * (WASTE_CATEGORIES.find(c => c.id === selectedCat)?.pointsPerKg || 0)).toLocaleString()}
                </span>
              </div>
              <span className="text-xs font-black uppercase tracking-widest opacity-60">PTS</span>
            </div>
          </div>
        </div>

        <div className="pt-4">
          <button 
            onClick={handleSubmit}
            disabled={loading}
            className="w-full bg-emerald-600 text-white font-black py-5 rounded-[24px] shadow-2xl shadow-emerald-200 hover:bg-emerald-700 hover:-translate-y-1 active:scale-95 transition-all text-lg tracking-tight disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? 'Mengirim...' : 'Kirim Data & Klaim Poin'}
          </button>
          <p className="text-center text-[10px] text-slate-400 mt-6 font-bold uppercase tracking-widest">Data yang dikirim akan melalui proses verifikasi admin dalam 1x24 jam.</p>
        </div>
      </div>
    </motion.div>
  );
};

const ProfileView = ({ user }: { user: User }) => {
  return (
    <motion.div 
      initial={{ opacity: 0 }} 
      animate={{ opacity: 1 }}
      className="max-w-4xl mx-auto grid lg:grid-cols-3 gap-8"
    >
      {/* Left Col: Avatar & Stats */}
      <div className="lg:col-span-1 space-y-6">
        <div className="bento-card flex flex-col items-center gap-4 text-center p-10">
          <div className="w-32 h-32 rounded-[40px] border-4 border-white shadow-[0_20px_50px_rgba(16,185,129,0.2)] relative overflow-hidden bg-emerald-50">
            {user.photoURL ? (
              <img src={user.photoURL} alt="avatar" className="w-full h-full" />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-4xl font-bold text-emerald-600">
                {user.displayName?.[0] || 'U'}
              </div>
            )}
          </div>
          <div>
            <h2 className="text-2xl font-black text-slate-800 tracking-tight leading-none mb-2">{user.displayName}</h2>
            <p className="text-xs font-bold text-emerald-600 uppercase tracking-[0.2em] mt-1">Anggota Aktif</p>
          </div>
          <button className="w-full bg-emerald-50 text-emerald-600 py-3 rounded-2xl text-xs font-black uppercase tracking-widest hover:bg-emerald-100 transition-colors">
            Edit Profil
          </button>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="bento-card p-6 text-center space-y-1">
            <p className="text-[10px] text-slate-400 uppercase font-black tracking-widest">Level</p>
            <p className="text-2xl font-black text-emerald-600">12</p>
          </div>
          <div className="bento-card p-6 text-center space-y-1">
            <p className="text-[10px] text-slate-400 uppercase font-black tracking-widest">Daur Ulang</p>
            <p className="text-2xl font-black text-emerald-600">45.2 <span className="text-xs">KG</span></p>
          </div>
        </div>
      </div>

      {/* Right Col: Settings & More */}
      <div className="lg:col-span-2 space-y-6">
        <div className="bento-card p-0 overflow-hidden divide-y divide-slate-50">
          <div className="px-8 py-6 bg-slate-50/50">
            <h3 className="font-black text-slate-800 uppercase tracking-widest text-xs">Pengaturan Akun</h3>
          </div>
          {[
            { icon: User, label: 'Informasi Pribadi', desc: 'Ubah nama, email, dan nomor telepon' },
            { icon: HistoryIcon, label: 'Riwayat Transaksi', desc: 'Lihat semua aktivitas penukaran poin' },
            { icon: Coins, label: 'Metode Penukaran', desc: 'Hubungkan e-wallet atau rekening bank' },
            { icon: Gift, label: 'Kode Referral', desc: 'Undang teman dan dapatkan bonus poin' },
            { icon: X, label: 'Privasi & Keamanan', desc: 'Kelola kata sandi dan autentikasi' },
          ].map((item, i) => (
            <button key={i} className="w-full px-8 py-6 flex items-center justify-between hover:bg-emerald-50 group transition-all text-left">
              <div className="flex items-center gap-6">
                <div className="w-12 h-12 rounded-2xl bg-slate-50 flex items-center justify-center text-slate-400 group-hover:bg-white group-hover:text-emerald-600 transition-all shadow-sm">
                  <item.icon className="w-6 h-6" />
                </div>
                <div>
                  <span className="block font-bold text-slate-800 leading-none mb-1">{item.label}</span>
                  <p className="text-xs text-slate-400 font-medium">{item.desc}</p>
                </div>
              </div>
              <ChevronRight className="w-5 h-5 text-slate-200 group-hover:text-emerald-300 transition-all" />
            </button>
          ))}
        </div>

        <button 
          onClick={logout}
          className="w-full bento-card p-6 flex items-center justify-center gap-3 text-rose-500 font-black uppercase tracking-[0.2em] hover:bg-rose-50 transition-all border-rose-100 hover:border-rose-200"
        >
          <LogOut className="w-6 h-6" />
          Keluar dari Aplikasi
        </button>
      </div>
    </motion.div>
  );
};

// --- Main Application ---
export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [currentView, setCurrentView] = useState<View>('dashboard');
  const [points, setPoints] = useState(0);
  const [history, setHistory] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribeAuth = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setLoading(false);
    });

    return () => unsubscribeAuth();
  }, []);

  useEffect(() => {
    if (!user) {
      setPoints(0);
      setHistory([]);
      return;
    }

    // Subscribe to user points
    const unsubscribePoints = onSnapshot(doc(db, 'users', user.uid), (snapshot) => {
      if (snapshot.exists()) {
        // In a real app we'd trigger level/stats here
      }
    });

    // Subscribe to history
    const unsubscribeHistory = subscribeToHistory(user.uid, (items) => {
      console.log(`🔄 App.tsx callback: Received ${items.length} items from subscribeToHistory`, items);
      setHistory(items);
      // Calculate total points from collection items
      const total = items.reduce((acc, curr) => {
        const pts = curr.points || 0;
        console.log(`  - Item ${curr.id}: ${pts} points`);
        return acc + pts;
      }, 0);
      console.log(`💰 Total points calculated: ${total}`);
      setPoints(total);
    });

    return () => {
      unsubscribePoints();
      unsubscribeHistory();
    };
  }, [user]);

  const handleManualInput = async (categoryId: string, weight: number, pts: number) => {
    console.log('\n🚀 === handleManualInput START ===');
    console.log('📦 Input parameters:', { categoryId, weight, pts });
    
    if (!user || !categoryId || !weight || !pts) {
      console.error('❌ handleManualInput: Data tidak lengkap', { user: !!user, categoryId, weight, pts });
      throw new Error('Data tidak lengkap');
    }

    try {
      const category = WASTE_CATEGORIES.find(c => c.id === categoryId);
      console.log('🔍 Category lookup:', { categoryId, found: !!category, category: category?.name });
      
      if (!category) {
        throw new Error('Kategori tidak valid');
      }

      const payload = {
        category: category.name,
        amount: weight,
        points: pts
      };
      console.log('📤 Sending to Firestore:', payload);
      
      const docId = await addWasteTransaction(user.uid, payload);
      console.log('✅ addWasteTransaction success, docId:', docId);
      
      // Delay sebentar agar transaksi ter-sync sebelum switch view
      console.log('⏳ Waiting 1000ms for Firestore sync...');
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      console.log('🔄 Switching to dashboard...');
      setCurrentView('dashboard');
      console.log('✨ === handleManualInput SUCCESS ===\n');
    } catch (error: any) {
      console.error('❌ === handleManualInput FAILED ===');
      console.error('Error:', error?.message);
      console.error('Full error:', error);
      console.error('=== END ===\n');
      throw error;
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f0fdf4] flex items-center justify-center">
        <div className="w-16 h-16 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!user) {
    return <Login />;
  }

  return (
    <Layout activeView={currentView} setView={setCurrentView} user={user}>
      <AnimatePresence mode="wait">
        {currentView === 'dashboard' && (
          <Dashboard points={points} setView={setCurrentView} user={user} recentActivities={history} key="dashboard" />
        )}
        {currentView === 'scan' && (
          <ScanView onClose={() => setCurrentView('dashboard')} key="scan" />
        )}
        {currentView === 'profile' && (
          <ProfileView user={user} key="profile" />
        )}
        {currentView === 'exchange' && (
          <ExchangeView points={points} setView={setCurrentView} key="exchange" />
        )}
        {currentView === 'input' && (
          <InputView onAdd={handleManualInput} key="input" />
        )}
        {(currentView === 'history') && (
          <motion.div 
            initial={{ opacity: 0, y: 20 }} 
            animate={{ opacity: 1, y: 0 }}
            className="space-y-8"
            key="history"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <button onClick={() => setCurrentView('dashboard')} className="md:hidden p-2 bg-white rounded-xl shadow-sm border border-slate-100">
                  <ChevronRight className="w-6 h-6 rotate-180" />
                </button>
                <h2 className="text-3xl font-black text-slate-800 tracking-tight leading-none text-left">Riwayat Aktivitas</h2>
              </div>
              <div className="hidden md:block">
                <select className="bg-white border border-emerald-100 px-4 py-2 rounded-xl text-xs font-bold text-slate-500 outline-none">
                  <option>Semua Waktu</option>
                </select>
              </div>
            </div>

            <div className="bento-card p-0 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead className="bg-slate-50/50 border-b border-slate-100 text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">
                    <tr>
                      <th className="px-8 py-5">Item & Kategori</th>
                      <th className="px-8 py-5">Waktu Transaksi</th>
                      <th className="px-8 py-5">Berat</th>
                      <th className="px-8 py-5 text-right">Poin Didapat</th>
                      <th className="px-8 py-5 text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {history.map((row, i) => (
                      <tr key={row.id || i} className="hover:bg-emerald-50 group transition-all cursor-pointer">
                        <td className="px-8 py-6">
                          <div className="flex items-center gap-4">
                            <div className="w-10 h-10 rounded-xl bg-slate-50 flex items-center justify-center text-slate-400 group-hover:bg-emerald-600 group-hover:text-white transition-all shadow-sm">
                              {row.type === 'collection' ? <Trash2 className="w-5 h-5" /> : <Gift className="w-5 h-5" />}
                            </div>
                            <div className="text-left">
                              <p className="font-bold text-slate-800 leading-none mb-1">{row.category || 'Manual Input'}</p>
                              <span className="text-[10px] font-black uppercase text-emerald-600 tracking-widest">{row.type}</span>
                            </div>
                          </div>
                        </td>
                        <td className="px-8 py-6">
                          <p className="text-xs font-bold text-slate-500">{row.date}</p>
                        </td>
                        <td className="px-8 py-6">
                          <p className="text-xs font-black text-slate-800">{row.amount}</p>
                        </td>
                        <td className="px-8 py-6 text-right">
                          <p className={`text-sm font-black ${row.points > 0 ? 'text-emerald-600' : 'text-rose-500'}`}>
                            {row.points > 0 ? '+' : ''}{row.points.toLocaleString()}
                          </p>
                        </td>
                        <td className="px-8 py-6">
                          <div className="flex justify-center">
                            <span className={`px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest border ${
                              row.status === 'completed' || row.status === 'verified' || row.status === 'Diterima' ? 'bg-emerald-50 border-emerald-100 text-emerald-600' : 
                              row.status === 'Selesai' ? 'bg-blue-50 border-blue-100 text-blue-600' : 
                              'bg-amber-50 border-amber-100 text-amber-600'
                            }`}>
                              {row.status}
                            </span>
                          </div>
                        </td>
                      </tr>
                    ))}
                    {history.length === 0 && (
                      <tr>
                        <td colSpan={5} className="py-20 text-center text-slate-400 font-bold uppercase tracking-widest text-xs">Belum ada riwayat aktivitas</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </Layout>
  );
}
