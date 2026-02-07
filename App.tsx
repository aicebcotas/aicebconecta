
import React, { useState, useMemo, useEffect } from 'react';
import { 
  Search, Menu, User, MapPin, ChevronRight, Globe, 
  X, Instagram, Facebook, Youtube, 
  Plus, Edit2, Trash2, Church as ChurchIcon, 
  ArrowLeft, LogOut, BarChart3, Save, Sparkles, Map,
  LayoutGrid, Settings, ShieldCheck, Database, Mail, Lock, UserPlus, Loader2
} from 'lucide-react';

// Firebase Imports
import { initializeApp } from "firebase/app";
import { 
  getAuth, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  onAuthStateChanged, 
  signOut,
  User as FirebaseUser
} from "firebase/auth";
import { 
  getFirestore, 
  collection, 
  onSnapshot, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  doc, 
  query, 
  getDocs 
} from "firebase/firestore";

import { ViewState, FilterOptions, Church } from './types';
import { MOCK_CHURCHES, ALL_REGIONS } from './constants';

// Firebase Config
const firebaseConfig = {
  apiKey: "AIzaSyCFqeBl1b5WQFchqX2srmmTW8mFLJjsNtc",
  authDomain: "aicebconecta.firebaseapp.com",
  projectId: "aicebconecta",
  storageBucket: "aicebconecta.firebasestorage.app",
  messagingSenderId: "390878601615",
  appId: "1:390878601615:web:0bd21c8cbbc143a0c92bfa"
};

// Initialize Firebase safely
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

const App: React.FC = () => {
  const [view, setView] = useState<ViewState>('landing');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedChurch, setSelectedChurch] = useState<Church | null>(null);
  const [activeFilterType, setActiveFilterType] = useState<'state' | 'region' | 'city' | null>(null);
  const [hasSearched, setHasSearched] = useState(false);
  const [filters, setFilters] = useState<FilterOptions>({
    state: '',
    region: '',
    city: ''
  });

  // Auth & Database State
  const [churches, setChurches] = useState<Church[]>([]);
  const [currentUser, setCurrentUser] = useState<FirebaseUser | null>(null);
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin');
  const [authForm, setAuthForm] = useState({ email: '', password: '' });
  const [isInitializing, setIsInitializing] = useState(true);
  const [isProcessing, setIsProcessing] = useState(false);
  const [editingChurch, setEditingChurch] = useState<Church | null>(null);
  const [isAddingNew, setIsAddingNew] = useState(false);

  // Initialize Auth Listener & Firestore Sync
  useEffect(() => {
    const unsubscribeAuth = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
      setIsInitializing(false);
    });

    const q = query(collection(db, "churches"));
    const unsubscribeDb = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Church));
      
      if (data.length === 0 && MOCK_CHURCHES.length > 0) {
        seedDatabase();
      } else {
        setChurches(data);
      }
    }, (error) => {
      console.error("Firestore error:", error);
    });

    return () => {
      unsubscribeAuth();
      unsubscribeDb();
    };
  }, []);

  const seedDatabase = async () => {
    const colRef = collection(db, "churches");
    const snapshot = await getDocs(colRef);
    if (snapshot.empty) {
      for (const church of MOCK_CHURCHES) {
        const { id, ...data } = church;
        await addDoc(colRef, data);
      }
    }
  };

  const availableStates = useMemo(() => [...new Set(churches.map(c => c.state))].sort(), [churches]);
  const availableRegions = useMemo(() => ALL_REGIONS, []);
  const availableCities = useMemo(() => [...new Set(churches.map(c => c.city))].sort(), [churches]);

  const filteredChurches = useMemo(() => {
    return churches.filter(church => {
      const stateMatch = !filters.state || church.state === filters.state;
      const regionMatch = !filters.region || church.region === filters.region;
      const cityMatch = !filters.city || church.city === filters.city;
      const searchMatch = !searchTerm || 
        church.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        church.city.toLowerCase().includes(searchTerm.toLowerCase()) ||
        church.region.toLowerCase().includes(searchTerm.toLowerCase());
      return stateMatch && regionMatch && cityMatch && searchMatch;
    });
  }, [filters, searchTerm, churches]);

  const handleFilterSelection = (type: keyof FilterOptions, value: string) => {
    setFilters(prev => ({ ...prev, [type]: value }));
    setActiveFilterType(null);
    setHasSearched(true);
    setView('search');
  };

  const handleSearchChange = (value: string) => {
    setSearchTerm(value);
    if (value.length > 0) {
      setHasSearched(true);
      setView('search');
    } else if (!filters.state && !filters.region && !filters.city) {
      setHasSearched(false);
      setView('landing');
    }
  };

  const clearFilters = () => {
    setFilters({ state: '', region: '', city: '' });
    setSearchTerm('');
    setHasSearched(false);
    setView('landing');
  };

  // Auth Handlers
  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsProcessing(true);
    try {
      if (authMode === 'signin') {
        await signInWithEmailAndPassword(auth, authForm.email, authForm.password);
        setView('admin-panel');
      } else {
        await createUserWithEmailAndPassword(auth, authForm.email, authForm.password);
        setView('admin-panel');
      }
    } catch (error: any) {
      alert("Erro na autenticação: " + error.message);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setView('landing');
  };

  const handleDeleteChurch = async (id: string) => {
    if (window.confirm('Excluir esta comunidade permanentemente?')) {
      await deleteDoc(doc(db, "churches", id));
    }
  };

  const handleSaveChurch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingChurch) return;

    try {
      const { id, ...data } = editingChurch;
      if (isAddingNew) {
        await addDoc(collection(db, "churches"), data);
      } else {
        await updateDoc(doc(db, "churches", id), data);
      }
      setEditingChurch(null);
      setIsAddingNew(false);
    } catch (error: any) {
      alert("Erro ao salvar: " + error.message);
    }
  };

  const startAdding = () => {
    setIsAddingNew(true);
    setEditingChurch({
      id: '', name: '', city: '', state: '', region: ALL_REGIONS[0], address: '',
      socials: { instagram: '', facebook: '', youtube: '' }
    });
  };

  if (isInitializing) {
    return (
      <div className="fixed inset-0 bg-[#FDFCF0] flex flex-col items-center justify-center p-10">
        <div className="w-20 h-20 bg-[#FFB84C] brutalist-button animate-pulse-brutal mb-6 shadow-[6px_6px_0px_0px_#1a1a1a]">
          <Loader2 className="w-10 h-10 animate-spin" />
        </div>
        <h1 className="text-xl font-black uppercase tracking-tighter">Conectando...</h1>
      </div>
    );
  }

  const AdminPanel = () => (
    <div className="fixed inset-0 z-[500] bg-[#FDFCF0] flex flex-col h-full overflow-hidden">
      <nav className="bg-white border-b-[3px] border-[#1a1a1a] px-4 py-3 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          <button onClick={() => setView('landing')} className="brutalist-button w-9 h-9 bg-[#F9F54B] rotate-2 shadow-[3px_3px_0px_0px_#1a1a1a]">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="flex flex-col">
            <h1 className="font-black text-lg tracking-tight uppercase leading-none">
              AICEB <span className="bg-[#A2FF86] px-1 border border-slate-900">ADMIN</span>
            </h1>
            <span className="text-slate-400 text-[8px] font-black uppercase mt-0.5 truncate max-w-[120px]">{currentUser?.email}</span>
          </div>
        </div>
        <button 
          onClick={handleSignOut}
          className="brutalist-button px-4 py-2 bg-[#FFB84C] text-[10px] shadow-[3px_3px_0px_0px_#1a1a1a]"
        >
          Sair
        </button>
      </nav>

      <div className="flex-1 overflow-y-auto p-4 hide-scrollbar">
        <div className="max-w-4xl mx-auto">
          <div className="flex items-center gap-3 mb-6">
             <div className="w-9 h-9 bg-[#A2FF86] brutalist-button -rotate-3 shadow-[3px_3px_0px_0px_#1a1a1a]"><Database size={18}/></div>
             <h2 className="text-xl font-black uppercase tracking-tighter italic">Painel <span className="text-[#FFB84C]">Cloud</span></h2>
          </div>

          <div className="grid grid-cols-2 gap-3 mb-8">
            <div className="brutalist-card p-4 bg-[#F9F54B] shadow-[4px_4px_0px_0px_#1a1a1a]">
              <p className="font-black uppercase text-[8px] tracking-widest text-slate-700">Total</p>
              <h3 className="text-2xl font-black mt-1">{churches.length}</h3>
            </div>
            <div className="brutalist-card p-4 bg-[#A2FF86] shadow-[4px_4px_0px_0px_#1a1a1a]">
              <p className="font-black uppercase text-[8px] tracking-widest text-slate-700">Status</p>
              <h3 className="text-2xl font-black mt-1 uppercase">Sinc</h3>
            </div>
          </div>

          <div className="brutalist-card bg-white overflow-hidden mb-12 shadow-[6px_6px_0px_0px_#1a1a1a]">
            <div className="p-4 border-b-[3px] border-[#1a1a1a] flex items-center justify-between bg-[#F9F54B]">
              <h3 className="text-xs font-black uppercase tracking-tight">Comunidades</h3>
              <button onClick={startAdding} className="brutalist-button px-3 py-1.5 bg-[#A2FF86] text-[10px] shadow-[2px_2px_0px_0px_#1a1a1a]"><Plus size={14} className="mr-1" /> Novo</button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left min-w-[400px]">
                <thead className="bg-slate-900 text-white text-[8px] font-black uppercase">
                  <tr>
                    <th className="px-4 py-3">Igreja</th>
                    <th className="px-4 py-3 text-center">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y-2 divide-slate-100">
                  {churches.map((church) => (
                    <tr key={church.id} className="hover:bg-slate-50">
                      <td className="px-4 py-4">
                        <p className="font-black text-slate-900 text-[11px] uppercase truncate">{church.name}</p>
                        <p className="text-[9px] font-bold text-slate-400">{church.city}/{church.state}</p>
                      </td>
                      <td className="px-4 py-4 flex items-center justify-center gap-3">
                        <button onClick={() => { setEditingChurch(church); setIsAddingNew(false); }} className="brutalist-button w-7 h-7 bg-[#F9F54B] shadow-[2px_2px_0px_0px_#1a1a1a]"><Edit2 size={12} /></button>
                        <button onClick={() => handleDeleteChurch(church.id)} className="brutalist-button w-7 h-7 bg-[#FFB3BA] shadow-[2px_2px_0px_0px_#1a1a1a]"><Trash2 size={12} /></button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {editingChurch && (
        <div className="fixed inset-0 z-[600] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => setEditingChurch(null)}></div>
          <div className="relative bg-white w-full max-w-sm border-[3px] border-slate-900 rounded-[24px] shadow-[8px_8px_0px_0px_#1a1a1a] overflow-hidden">
            <div className="bg-[#A2FF86] border-b-[3px] border-slate-900 p-5 flex items-center justify-between">
              <h2 className="text-sm font-black uppercase tracking-tighter italic">{isAddingNew ? 'Cadastrar' : 'Atualizar'}</h2>
              <button onClick={() => setEditingChurch(null)} className="brutalist-button w-8 h-8 bg-white shadow-[2px_2px_0px_0px_#1a1a1a]"><X size={16}/></button>
            </div>
            <form onSubmit={handleSaveChurch} className="p-5 space-y-4 max-h-[70vh] overflow-y-auto hide-scrollbar bg-[#FDFCF0]">
              <div className="brutalist-card p-4 bg-[#F9F54B] space-y-2 shadow-[3px_3px_0px_0px_#1a1a1a]">
                <label className="text-[8px] font-black uppercase tracking-widest text-slate-500">Nome da Igreja</label>
                <input required type="text" value={editingChurch.name} onChange={e => setEditingChurch({...editingChurch, name: e.target.value})} className="w-full p-2.5 rounded-xl border-2 border-slate-900 font-bold text-xs outline-none" />
              </div>
              <div className="brutalist-card p-4 bg-[#A2FF86] space-y-2 shadow-[3px_3px_0px_0px_#1a1a1a]">
                <div className="grid grid-cols-2 gap-3">
                  <input required type="text" placeholder="Cidade" value={editingChurch.city} onChange={e => setEditingChurch({...editingChurch, city: e.target.value})} className="w-full p-2 rounded-lg border-2 border-slate-900 font-bold text-[10px]" />
                  <input required maxLength={2} placeholder="UF" type="text" value={editingChurch.state} onChange={e => setEditingChurch({...editingChurch, state: e.target.value.toUpperCase()})} className="w-full p-2 rounded-lg border-2 border-slate-900 font-bold text-[10px] text-center" />
                </div>
                <textarea required placeholder="Endereço" rows={1} value={editingChurch.address} onChange={e => setEditingChurch({...editingChurch, address: e.target.value})} className="w-full p-2 rounded-lg border-2 border-slate-900 font-bold text-[10px]" />
              </div>
              <button type="submit" className="brutalist-button w-full py-4 bg-slate-900 text-white text-xs shadow-[4px_4px_0px_0px_#FFB84C]">Salvar Dados</button>
            </form>
          </div>
        </div>
      )}
    </div>
  );

  const AdminLogin = () => (
    <div className="fixed inset-0 z-[500] bg-[#FDFCF0] flex items-center justify-center p-6 h-[100dvh]">
      <div className="brutalist-card bg-white w-full max-w-xs p-6 animate-in fade-in scale-95 shadow-[8px_8px_0px_0px_#1a1a1a]">
        <div className="text-center mb-6">
          <div className="w-16 h-16 bg-[#FFB84C] brutalist-button mx-auto mb-4 float-3d-brutal shadow-[4px_4px_0px_0px_#1a1a1a]">
            {authMode === 'signin' ? <User className="w-8 h-8" /> : <UserPlus className="w-8 h-8" />}
          </div>
          <h2 className="text-xl font-black uppercase tracking-tighter italic">{authMode === 'signin' ? 'Área Restrita' : 'Criar Acesso'}</h2>
          <p className="font-black text-slate-400 mt-1 uppercase text-[8px] tracking-widest">AICEB Cloud Admin</p>
        </div>

        <form onSubmit={handleAuth} className="space-y-4">
          <div className="relative">
            <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input 
              type="email" required 
              value={authForm.email} 
              onChange={e => setAuthForm({...authForm, email: e.target.value})} 
              className="w-full p-3 pl-10 rounded-xl border-2 border-slate-900 bg-slate-50 font-black text-xs outline-none focus:bg-white" 
              placeholder="EMAIL" 
            />
          </div>
          <div className="relative">
            <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input 
              type="password" required 
              value={authForm.password} 
              onChange={e => setAuthForm({...authForm, password: e.target.value})} 
              className="w-full p-3 pl-10 rounded-xl border-2 border-slate-900 bg-slate-50 font-black text-xs outline-none focus:bg-white" 
              placeholder="SENHA" 
            />
          </div>
          <button 
            type="submit" disabled={isProcessing}
            className="brutalist-button w-full py-4 bg-[#A2FF86] text-sm mt-2 shadow-[4px_4px_0px_0px_#1a1a1a] disabled:opacity-50"
          >
            {isProcessing ? 'AGUARDE...' : authMode === 'signin' ? 'ENTRAR' : 'CADASTRAR'}
          </button>
        </form>

        <div className="mt-6 text-center">
          <button 
            onClick={() => setAuthMode(authMode === 'signin' ? 'signup' : 'signin')}
            className="text-[9px] font-black uppercase tracking-widest text-slate-500 hover:text-slate-900"
          >
            {authMode === 'signin' ? 'Não tem conta? Cadastre-se' : 'Já tem conta? Login'}
          </button>
        </div>

        <button onClick={() => setView('landing')} className="w-full mt-6 text-[8px] font-black uppercase text-slate-300">← Voltar</button>
      </div>
    </div>
  );

  const Header = () => (
    <div className={`pt-4 pb-4 px-4 transition-all duration-500 shrink-0 ${hasSearched ? 'pb-2' : 'pb-6'}`}>
      <div className="max-w-md mx-auto">
        <div className="flex items-center justify-between mb-4">
          <div className="brutalist-button w-9 h-9 bg-[#FFB84C] rotate-2 shadow-[3px_3px_0px_0px_#1a1a1a]">
            <Menu className="w-5 h-5" />
          </div>
          <h1 onClick={clearFilters} className="text-xl font-black tracking-tighter uppercase cursor-pointer">
            AICEB <span className="text-slate-400">CONECTA.</span>
          </h1>
          <div onClick={() => setView(currentUser ? 'admin-panel' : 'admin-login')} className="brutalist-button w-9 h-9 bg-[#A2FF86] -rotate-2 shadow-[3px_3px_0px_0px_#1a1a1a]">
            <User className="w-5 h-5" />
          </div>
        </div>

        <div className="relative mb-6">
          <div className="absolute left-4 top-1/2 -translate-y-1/2 z-10">
            <Search className="text-slate-900 w-4 h-4" />
          </div>
          <input 
            type="text" placeholder="Buscar comunidade..." value={searchTerm}
            onChange={(e) => handleSearchChange(e.target.value)}
            className="w-full py-3.5 pl-11 pr-5 rounded-2xl border-[3px] border-slate-900 shadow-[5px_5px_0px_0px_#1a1a1a] bg-white text-xs font-black placeholder:text-slate-300 outline-none"
          />
        </div>

        {!hasSearched && (
          <div className="relative text-center mb-6">
            <h2 className="text-2xl font-black uppercase tracking-tighter mb-1 italic leading-none">
              Explore sua <br />
              <span className="bg-[#F9F54B] px-1 border-2 border-slate-900 shadow-[3px_3px_0px_0px_#1a1a1a]">Comunidade</span>
            </h2>
            <div className="absolute -top-3 -right-2 float-3d-brutal">
               <div className="w-9 h-9 bg-[#A2FF86] rounded-xl border-2 border-slate-900 flex items-center justify-center rotate-12 shadow-[2px_2px_0px_0px_#1a1a1a]">
                 <Sparkles className="w-4 h-4 text-slate-900" />
               </div>
            </div>
          </div>
        )}

        <div className="flex justify-center gap-4">
          <button onClick={() => setActiveFilterType('state')} className="flex flex-col items-center">
            <div className={`w-14 h-14 brutalist-button ${filters.state ? 'bg-[#FFB84C]' : 'bg-white'} shadow-[3px_3px_0px_0px_#1a1a1a]`}>
              <MapPin className="w-6 h-6" />
            </div>
            <span className="text-[8px] font-black uppercase mt-1 text-slate-400">Estado</span>
          </button>
          <button onClick={() => setActiveFilterType('region')} className="flex flex-col items-center">
            <div className={`w-14 h-14 brutalist-button ${filters.region ? 'bg-[#A2FF86]' : 'bg-white'} shadow-[3px_3px_0px_0px_#1a1a1a]`}>
              <Globe className="w-6 h-6" />
            </div>
            <span className="text-[8px] font-black uppercase mt-1 text-slate-400">Região</span>
          </button>
          <button onClick={() => setActiveFilterType('city')} className="flex flex-col items-center">
            <div className={`w-14 h-14 brutalist-button ${filters.city ? 'bg-[#F9F54B]' : 'bg-white'} shadow-[3px_3px_0px_0px_#1a1a1a]`}>
              <Map className="w-6 h-6" />
            </div>
            <span className="text-[8px] font-black uppercase mt-1 text-slate-400">Cidade</span>
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex flex-col h-full bg-[#FDFCF0] font-sans text-slate-900 overflow-hidden">
      <Header />

      <main className="flex-1 overflow-y-auto px-5 py-4 hide-scrollbar">
        <div className="max-w-md mx-auto">
          {hasSearched ? (
            <>
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-sm font-black uppercase tracking-tighter italic">Locais ({filteredChurches.length})</h3>
                <div className="brutalist-button w-9 h-9 bg-[#F9F54B] shadow-[2px_2px_0px_0px_#1a1a1a]"><Sparkles size={16} /></div>
              </div>

              <div className="space-y-4 mb-24">
                {filteredChurches.map((church) => (
                  <div 
                    key={church.id} onClick={() => setSelectedChurch(church)}
                    className="brutalist-card p-4 bg-white cursor-pointer active:scale-[0.98] shadow-[3px_3px_0px_0px_#1a1a1a]"
                  >
                    <div className="flex justify-between items-start mb-2">
                      <span className="text-[7px] font-black bg-[#A2FF86] border border-slate-900 px-2 py-0.5 rounded-full uppercase">{church.region}</span>
                      <ChevronRight className="w-4 h-4 text-slate-300" />
                    </div>
                    <h4 className="text-base font-black uppercase tracking-tight leading-none italic truncate">{church.name}</h4>
                    <div className="flex items-center gap-2 text-slate-400 font-bold text-[9px] mt-2 uppercase">
                      <MapPin size={10} className="text-[#FFB84C]" />
                      <span>{church.city}, {church.state}</span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="fixed bottom-6 left-5 right-5 z-40 flex justify-center">
                <button onClick={clearFilters} className="brutalist-button max-w-xs w-full py-4 bg-slate-900 text-white text-base shadow-[4px_4px_0px_0px_#FFB84C]">Limpar Tudo</button>
              </div>
            </>
          ) : (
            <div className="flex flex-col items-center justify-center py-10 px-6 text-center">
               <div className="w-20 h-20 bg-[#FFB84C] brutalist-button float-3d-brutal mb-8 shadow-[4px_4px_0px_0px_#1a1a1a]">
                  <Globe className="w-10 h-10 opacity-80" />
               </div>
               <p className="text-lg font-black uppercase tracking-tighter text-slate-300 leading-tight">
                 Busque no mapa e <br />
                 conecte-se à nossa <br />
                 <span className="text-slate-900 bg-[#A2FF86] px-1 italic">Igreja.</span>
               </p>
            </div>
          )}
        </div>
      </main>

      {view === 'admin-panel' && <AdminPanel />}
      {view === 'admin-login' && <AdminLogin />}

      {/* Modals ... (Filtro e Detalhes) */}
      {activeFilterType && (
        <div className="fixed inset-0 z-[500] flex items-end sm:items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => setActiveFilterType(null)}></div>
          <div className="relative bg-white w-full max-w-sm border-[3px] border-slate-900 rounded-t-[32px] sm:rounded-[32px] shadow-[8px_8px_0px_0px_#1a1a1a] p-6 max-h-[80vh] overflow-y-auto hide-scrollbar">
            <h3 className="text-base font-black uppercase tracking-widest mb-6 italic">Filtrar por {activeFilterType}</h3>
            <div className="grid grid-cols-1 gap-3">
              {(activeFilterType === 'state' ? availableStates : activeFilterType === 'region' ? availableRegions : availableCities).map(item => (
                <button 
                  key={item} onClick={() => handleFilterSelection(activeFilterType!, item)}
                  className="w-full text-left p-4 rounded-2xl border-2 border-slate-900 font-black text-xs uppercase hover:bg-[#A2FF86] shadow-[2px_2px_0px_0px_#1a1a1a] active:translate-y-0.5"
                >
                  {item}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {selectedChurch && (
        <div className="fixed inset-0 z-[500] flex items-end sm:items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-md" onClick={() => setSelectedChurch(null)}></div>
          <div className="relative bg-white w-full max-w-sm border-[3px] border-slate-900 rounded-t-[32px] sm:rounded-[32px] shadow-[10px_10px_0px_0px_#1a1a1a] overflow-hidden animate-in slide-in-from-bottom duration-300">
            <div className="bg-[#A2FF86] border-b-[3px] border-slate-900 p-6 relative">
              <button onClick={() => setSelectedChurch(null)} className="absolute top-4 right-4 brutalist-button w-8 h-8 bg-white shadow-[2px_2px_0px_0px_#1a1a1a]"><X size={16} /></button>
              <h2 className="text-xl font-black uppercase tracking-tight leading-none mt-4 italic">{selectedChurch.name}</h2>
              <span className="mt-2 inline-block px-3 py-1 bg-white border-2 border-slate-900 rounded-full text-[8px] font-black uppercase">{selectedChurch.region}</span>
            </div>
            <div className="p-6 space-y-6">
              <div className="flex gap-4 items-center">
                <div className="w-10 h-10 brutalist-button bg-[#FFB84C] shrink-0 shadow-[2px_2px_0px_0px_#1a1a1a]"><MapPin size={18} /></div>
                <div>
                  <p className="text-xs font-black uppercase tracking-tight leading-tight">{selectedChurch.address}</p>
                  <p className="font-black text-slate-400 uppercase text-[9px]">{selectedChurch.city}/{selectedChurch.state}</p>
                </div>
              </div>
              <div className="flex justify-center gap-4 py-4 border-y-2 border-slate-50">
                {selectedChurch.socials.instagram && (
                  <a href={selectedChurch.socials.instagram} target="_blank" rel="noopener noreferrer" className="brutalist-button w-12 h-12 bg-[#F9F54B] shadow-[3px_3px_0px_0px_#1a1a1a]"><Instagram size={24} /></a>
                )}
                {selectedChurch.socials.youtube && (
                  <a href={selectedChurch.socials.youtube} target="_blank" rel="noopener noreferrer" className="brutalist-button w-12 h-12 bg-[#FFB84C] shadow-[3px_3px_0px_0px_#1a1a1a]"><Youtube size={24} /></a>
                )}
              </div>
              <button 
                onClick={() => {
                  const query = encodeURIComponent(`${selectedChurch.name}, ${selectedChurch.address}, ${selectedChurch.city} - ${selectedChurch.state}`);
                  window.open(`https://www.google.com/maps/search/?api=1&query=${query}`, '_blank');
                }}
                className="brutalist-button w-full py-4 bg-slate-900 text-white text-sm shadow-[4px_4px_0px_0px_#A2FF86]"
              >
                Como Chegar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
