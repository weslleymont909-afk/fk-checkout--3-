import React, { useState, useEffect, useRef } from 'react';
import { 
  auth, db, loginWithGoogle, logout, 
  collection, addDoc, updateDoc, deleteDoc, onSnapshot, query, orderBy, serverTimestamp, doc,
  handleFirestoreError, OperationType
} from '../firebase';
import { onAuthStateChanged, User, signOut, GoogleAuthProvider, signInWithPopup } from 'firebase/auth';
import { 
  LayoutDashboard, Plus, Trash2, Edit, LogOut, ExternalLink, DollarSign, 
  Package, History, Zap, Clock, ShieldCheck, Code, Megaphone, Smartphone,
  BarChart3, ShoppingBag, ShoppingCart, RotateCcw, Users, UserCheck, Ticket, 
  CreditCard, Plug, Banknote, Settings, Search, Bell, Star, Lock
} from 'lucide-react';

export default function AdminPanel() {
  const [user, setUser] = useState<User | null>(null);
  const [checkouts, setCheckouts] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [isEditingProduct, setIsEditingProduct] = useState(false);
  const [currentCheckout, setCurrentCheckout] = useState<any>(null);
  const [currentProduct, setCurrentProduct] = useState<any>(null);
  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [modalReviews, setModalReviews] = useState<any[]>([]);
  const [notificationPermission, setNotificationPermission] = useState<NotificationPermission>('default');
  const isInitialLoad = useRef(true);

  const menuItems = [
    { id: 'dashboard', label: 'Visão Geral', icon: LayoutDashboard },
    { id: 'reports', label: 'Relatórios', icon: BarChart3 },
    { id: 'products', label: 'Produtos', icon: ShoppingBag },
    { id: 'checkouts', label: 'Checkouts', icon: Package },
    { id: 'transactions', label: 'Pedidos', icon: ShoppingCart },
    { id: 'subscriptions', label: 'Assinaturas', icon: RotateCcw },
    { id: 'customers', label: 'Clientes', icon: Users },
    { id: 'affiliates', label: 'Afiliados', icon: UserCheck },
    { id: 'coupons', label: 'Cupons', icon: Ticket },
    { id: 'gateways', label: 'Gateways', icon: CreditCard },
    { id: 'integrations', label: 'Integrações', icon: Plug },
    { id: 'finance', label: 'Financeiro', icon: Banknote },
    { id: 'settings', label: 'Configurações', icon: Settings },
  ];

  const [showAdvanced, setShowAdvanced] = useState(false);

  const stats = {
    totalRevenue: transactions.filter(t => t.status === 'PAID').reduce((acc, t) => acc + t.amount, 0),
    totalSales: transactions.filter(t => t.status === 'PAID').length,
    conversionRate: transactions.length > 0 ? ((transactions.filter(t => t.status === 'PAID').length / transactions.length) * 100).toFixed(1) : 0,
    pendingSales: transactions.filter(t => t.status === 'PENDING').length,
    todaySales: transactions.filter(t => {
      const today = new Date();
      const tDate = t.createdAt?.toDate();
      return t.status === 'PAID' && tDate && tDate.toDateString() === today.toDateString();
    }).reduce((acc, t) => acc + t.amount, 0)
  };

  useEffect(() => {
    if ('Notification' in window) {
      setNotificationPermission(Notification.permission);
    }
  }, []);

  const requestNotificationPermission = async () => {
    if ('Notification' in window) {
      const permission = await Notification.requestPermission();
      setNotificationPermission(permission);
    }
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!user) return;

    const qCheckouts = query(collection(db, 'checkouts'), orderBy('createdAt', 'desc'));
    const unsubCheckouts = onSnapshot(qCheckouts, 
      (snapshot) => {
        setCheckouts(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
        setError(null);
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'checkouts');
        if (err.message.includes('permission-denied')) {
          setError('Você não tem permissão para acessar o painel administrativo.');
        }
      }
    );

    const qProducts = query(collection(db, 'products'), orderBy('createdAt', 'desc'));
    const unsubProducts = onSnapshot(qProducts, 
      (snapshot) => {
        setProducts(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'products');
      }
    );

    const qTransactions = query(collection(db, 'transactions'), orderBy('createdAt', 'desc'));
    const unsubTransactions = onSnapshot(qTransactions, 
      (snapshot) => {
        const docs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        setTransactions(docs);

        // Notify for new transactions after initial load
        if (!isInitialLoad.current && Notification.permission === 'granted') {
          snapshot.docChanges().forEach((change) => {
            if (change.type === 'added') {
              const data = change.doc.data();
              const isPaid = data.status === 'PAID';
              const title = isPaid ? '💰 Venda Aprovada!' : '⏳ Nova Venda Pendente';
              try {
                if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
                  new Notification(title, {
                    body: `${data.customerName || 'Cliente'} - R$ ${(data.amount / 100).toFixed(2)}\n${data.productName || 'Produto'}`,
                    icon: 'https://picsum.photos/seed/fk-admin/192/192',
                    badge: 'https://picsum.photos/seed/fk-admin/96/96'
                  });
                }
              } catch (e) {
                console.error('Notification error:', e);
              }

              // Also play a sound if possible (optional but cool)
              try {
                if (typeof Audio !== 'undefined') {
                  const audio = new Audio('https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3');
                  audio.play().catch(err => console.debug('Audio play blocked:', err));
                }
              } catch (e) { /* ignore sound errors */ }
            }
          });
        }
        
        isInitialLoad.current = false;
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'transactions');
      }
    );

    return () => {
      unsubCheckouts();
      unsubProducts();
      unsubTransactions();
    };
  }, [user]);

  useEffect(() => {
    if (isEditing && currentCheckout) {
      setModalReviews(currentCheckout.reviews || []);
    } else if (isEditing && !currentCheckout) {
      setModalReviews([
        { author: "Pedro V.", text: "Excelente liberação, caiu na hora!", rating: 5, avatar: "https://picsum.photos/seed/1/100/100" },
        { author: "Maria S.", text: "Muito prático e seguro.", rating: 5, avatar: "https://picsum.photos/seed/2/100/100" }
      ]);
    }
  }, [isEditing, currentCheckout]);

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const formData = new FormData(e.target as HTMLFormElement);
    
    const data = {
      name: formData.get('name'),
      description: formData.get('description') || '',
      price: Number(formData.get('price')) * 100,
      imageUrl: formData.get('imageUrl') || 'https://picsum.photos/seed/product/400/300',
      updatedAt: serverTimestamp(),
    };

    try {
      if (currentProduct) {
        await updateDoc(doc(db, 'products', currentProduct.id), data);
      } else {
        await addDoc(collection(db, 'products'), {
          ...data,
          createdAt: serverTimestamp(),
        });
      }
      setIsEditingProduct(false);
      setCurrentProduct(null);
    } catch (error) {
      alert('Erro ao salvar produto: ' + error);
    }
  };

  const handleDeleteProduct = async (id: string) => {
    if (window.confirm('Tem certeza que deseja excluir este produto?')) {
      await deleteDoc(doc(db, 'products', id));
    }
  };

  const handleSaveCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    const formData = new FormData(e.target as HTMLFormElement);
    
    const fieldsConfig = {
      showName: formData.get('showName') === 'on',
      showEmail: formData.get('showEmail') === 'on',
      showPhone: formData.get('showPhone') === 'on',
      showDocument: formData.get('showDocument') === 'on',
    };

    const data = {
      productId: formData.get('productId'),
      thankYouUrl: formData.get('thankYouUrl') || '',
      backRedirectUrl: formData.get('backRedirectUrl') || '',
      templateId: formData.get('templateId') || 'default',
      primaryColor: formData.get('primaryColor') || '#3b82f6',
      ctaText: formData.get('ctaText') || 'Gerar PIX',
      timerEnabled: formData.get('timerEnabled') === 'on',
      timerDuration: Number(formData.get('timerDuration')) || 10,
      showSecurityBadges: formData.get('showSecurityBadges') === 'on',
      fbPixelId: formData.get('fbPixelId') || '',
      tiktokPixelId: formData.get('tiktokPixelId') || '',
      utmifyToken: formData.get('utmifyToken') || '',
      gaId: formData.get('gaId') || '',
      fieldsConfig,
      reviews: modalReviews,
      active: true,
      updatedAt: serverTimestamp(),
    };

    try {
      if (currentCheckout) {
        await updateDoc(doc(db, 'checkouts', currentCheckout.id), data);
      } else {
        await addDoc(collection(db, 'checkouts'), {
          ...data,
          createdAt: serverTimestamp(),
        });
      }
      setIsEditing(false);
      setCurrentCheckout(null);
    } catch (error) {
      alert('Erro ao salvar checkout: ' + error);
    }
  };

  const handleDeleteCheckout = async (id: string) => {
    if (window.confirm('Tem certeza que deseja excluir este checkout?')) {
      await deleteDoc(doc(db, 'checkouts', id));
    }
  };

  if (loading) return (
    <div className="flex flex-col items-center justify-center h-screen bg-[#050505] text-white space-y-4">
      <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
      <p className="font-medium tracking-widest uppercase italic animate-pulse text-zinc-400">Iniciando Sistema...</p>
    </div>
  );

  if (!user || error) {
    return (
      <div className="min-h-screen bg-[#050505] flex items-center justify-center p-6 text-center">
        <div className="max-w-md w-full bg-zinc-900/50 p-10 rounded-3xl border border-white/5 space-y-8 shadow-2xl">
          <div className="w-20 h-20 bg-blue-600/10 rounded-2xl flex items-center justify-center mx-auto">
            <Lock className="text-blue-500" size={40} />
          </div>
          <div>
            <h2 className="text-3xl font-black text-white italic uppercase mb-3 text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-indigo-600">
              {error ? 'Acesso Negado' : 'Acesso Restrito'}
            </h2>
            <p className="text-zinc-500 leading-relaxed">
              {error || 'Por favor, faça login com uma conta administrativa para acessar as configurações do checkout.'}
            </p>
          </div>
          <button
            onClick={error ? () => signOut(auth).then(() => { setUser(null); setError(null); }) : loginWithGoogle}
            className="w-full bg-white text-black font-bold py-4 rounded-2xl hover:scale-105 transition-all shadow-xl"
          >
            {error ? 'Sair da Conta' : 'Entrar com Google'}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-gray-100 flex">
      {/* Sidebar */}
      <div className="w-64 bg-[#050505] border-r border-white/5 flex flex-col sticky top-0 h-screen overflow-hidden">
        <div className="p-6">
          <div className="flex items-center gap-2 mb-8">
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
              <Zap className="text-white fill-white" size={18} />
            </div>
            <span className="text-xl font-black tracking-tighter italic">FK ADMIN</span>
          </div>

          {notificationPermission !== 'granted' && (
            <button 
              onClick={requestNotificationPermission}
              className="w-full mb-6 p-3 bg-blue-600/10 hover:bg-blue-600/20 text-blue-500 rounded-xl text-xs font-bold flex items-center justify-center gap-2 border border-blue-500/20 transition-all"
            >
              <Bell size={14} /> Ativar Notificações
            </button>
          )}
        </div>
        
        <nav className="flex-1 px-3 space-y-1 overflow-y-auto custom-scrollbar pb-20">
          {menuItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all relative group ${
                  isActive 
                    ? 'bg-zinc-900/50 text-white font-bold' 
                    : 'text-zinc-500 hover:text-zinc-300 hover:bg-zinc-900/30'
                }`}
              >
                {isActive && (
                  <div 
                    className="absolute left-0 w-1.5 h-6 bg-green-500 rounded-r-full shadow-[0_0_15px_rgba(34,197,94,0.5)] animate-in fade-in duration-300"
                  />
                )}
                <item.icon size={20} className={isActive ? 'text-green-500' : ''} /> 
                <span className="text-sm">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 bg-[#030303] border-t border-white/5">
          <div className="flex items-center gap-3 mb-4 px-2">
            <img src={user.photoURL || ''} alt="" className="w-9 h-9 rounded-full border border-white/10" />
            <div className="overflow-hidden">
              <p className="text-sm font-bold truncate text-white">{user.displayName}</p>
              <p className="text-[10px] text-zinc-500 truncate uppercase tracking-widest">{user.email}</p>
            </div>
          </div>
          <button
            onClick={logout}
            className="w-full flex items-center gap-3 px-4 py-2.5 text-zinc-400 hover:text-red-400 hover:bg-red-500/5 rounded-xl transition-all"
          >
            <LogOut size={18} /> <span className="text-sm font-medium">Sair do Painel</span>
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col h-screen overflow-y-auto">
        {/* Top Header */}
        <header className="h-16 border-b border-white/5 bg-[#0a0a0a]/50 backdrop-blur-md sticky top-0 z-40 px-8 flex items-center justify-between">
          <div className="flex items-center gap-4 bg-zinc-900/50 px-4 py-2 rounded-xl border border-white/5 w-96">
            <Search size={18} className="text-zinc-500" />
            <input type="text" placeholder="Buscar pedidos, checkouts..." className="bg-transparent border-none outline-none text-sm w-full text-zinc-300" />
          </div>
          <div className="flex items-center gap-6">
            <button className="text-zinc-400 hover:text-white relative">
              <Bell size={20} />
              <span className="absolute -top-1 -right-1 w-2 h-2 bg-red-500 rounded-full border-2 border-[#0a0a0a]" />
            </button>
            <div className="h-4 w-px bg-white/10" />
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-gray-400 uppercase tracking-widest">Loja Ativa</span>
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse shadow-[0_0_8px_rgba(34,197,94,0.5)]" />
            </div>
          </div>
        </header>

        <div className="p-8">
          {activeTab === 'dashboard' ? (
            <div className="space-y-8 animate-in fade-in duration-500">
              <div className="flex justify-between items-center">
                <div>
                  <h2 className="text-3xl font-black text-white tracking-tight">Painel de Controle</h2>
                  <p className="text-zinc-400">Bem-vindo de volta, {user.displayName?.split(' ')[0]}.</p>
                </div>
                <div className="flex items-center gap-4">
                  <div className="text-right px-4 border-r border-white/5">
                    <p className="text-xs font-bold text-zinc-500 uppercase tracking-widest">Lucro de Hoje</p>
                    <p className="text-xl font-black text-green-500">R$ {(stats.todaySales / 100).toFixed(2)}</p>
                  </div>
                  <button onClick={() => { setIsEditing(true); setCurrentCheckout(null); }} className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-2xl font-bold flex items-center gap-2 shadow-lg shadow-blue-600/20 transition-all active:scale-95">
                    <Plus size={20} /> Novo Checkout
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {[
                  { label: "Faturamento Total", value: `R$ ${(stats.totalRevenue / 100).toFixed(2).replace('.', ',')}`, icon: DollarSign, color: "text-blue-400", bg: "bg-blue-400/10" },
                  { label: "Vendas Aprovadas", value: stats.totalSales, icon: ShoppingCart, color: "text-green-400", bg: "bg-green-400/10" },
                  { label: "Taxa de Conversão", value: `${stats.conversionRate}%`, icon: Zap, color: "text-amber-400", bg: "bg-amber-400/10" },
                  { label: "Vendas Pendentes", value: stats.pendingSales, icon: History, color: "text-zinc-400", bg: "bg-zinc-400/10" }
                ].map((stat, i) => (
                  <div key={i} className="bg-zinc-900/50 p-6 rounded-2xl border border-white/5 hover:border-white/10 transition-all">
                    <div className="flex justify-between items-start mb-4">
                      <div className={`p-3 rounded-xl ${stat.bg} ${stat.color}`}>
                        <stat.icon size={22} />
                      </div>
                    </div>
                    <p className="text-xs font-bold text-zinc-500 uppercase tracking-widest mb-1">{stat.label}</p>
                    <p className="text-3xl font-black text-white">{stat.value}</p>
                  </div>
                ))}
              </div>
              
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-2 bg-zinc-900/50 rounded-2xl border border-white/5 overflow-hidden">
                  <div className="p-6 border-b border-white/5 flex justify-between items-center">
                    <h3 className="font-bold text-white uppercase tracking-wider text-sm">Últimas Atividades</h3>
                    <button onClick={() => setActiveTab('transactions')} className="text-blue-500 text-xs font-bold hover:underline uppercase tracking-widest">Ver Histórico</button>
                  </div>
                  <div className="p-0">
                    {transactions.length === 0 ? (
                      <div className="p-12 text-center text-zinc-600 font-medium">Aguardando as primeiras vendas...</div>
                    ) : (
                      <div className="divide-y divide-white/5">
                        {transactions.slice(0, 8).map(t => (
                          <div key={t.id} className="flex justify-between items-center p-5 hover:bg-white/5 transition-colors">
                            <div className="flex items-center gap-4">
                              <div className={`w-11 h-11 rounded-2xl flex items-center justify-center font-black ${t.status === 'PAID' ? 'bg-green-500/10 text-green-500' : 'bg-amber-500/10 text-amber-500'}`}>
                                {t.customerName?.charAt(0).toUpperCase() || '?'}
                              </div>
                              <div>
                                <p className="font-bold text-white text-sm">{t.customerName}</p>
                                <p className="text-[10px] text-zinc-500 uppercase tracking-widest">{t.createdAt?.toDate().toLocaleString('pt-BR')}</p>
                              </div>
                            </div>
                            <div className="text-right">
                              <p className={`font-black ${t.status === 'PAID' ? 'text-green-500' : 'text-amber-500'}`}>
                                R$ {(t.amount / 100).toFixed(2)}
                              </p>
                              <div className="flex items-center justify-end gap-1 mt-1">
                                <div className={`w-1.5 h-1.5 rounded-full ${t.status === 'PAID' ? 'bg-green-500' : 'bg-amber-500'}`} />
                                <p className="text-[10px] text-zinc-500 font-bold uppercase tracking-widest">{t.status === 'PAID' ? 'Aprovado' : 'Pendente'}</p>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <div className="space-y-6">
                  <div className="bg-gradient-to-br from-indigo-600 to-blue-700 p-8 rounded-3xl text-white shadow-2xl relative overflow-hidden group">
                    <div className="absolute -right-4 -bottom-4 opacity-10 group-hover:scale-110 transition-transform">
                      <Zap size={140} className="fill-white" />
                    </div>
                    <div className="relative z-10">
                      <h3 className="font-black text-2xl mb-2 italic tracking-tighter">TURBINE SUAS VENDAS</h3>
                      <p className="text-blue-100 text-sm mb-8 leading-relaxed">Crie agora mesmo um novo link de pagamento inteligente.</p>
                      <button 
                        onClick={() => { setIsEditing(true); setCurrentCheckout(null); }}
                        className="w-full py-4 bg-white text-blue-700 rounded-2xl font-black shadow-xl hover:translate-y-[-2px] transition-all flex items-center justify-center gap-2 uppercase tracking-widest text-xs"
                      >
                        <Plus size={18} /> Novo Link
                      </button>
                    </div>
                  </div>

                  <div className="bg-zinc-900/50 p-6 rounded-3xl border border-white/5">
                    <h3 className="font-bold text-white text-sm uppercase tracking-wider mb-6">Produtos Recentes</h3>
                        <div className="space-y-5">
                      {checkouts.slice(0, 5).map(c => {
                        const product = products.find(p => p.id === c.productId);
                        return (
                          <div key={c.id} className="flex items-center gap-4 p-2 rounded-2xl hover:bg-white/5 transition-all group cursor-pointer border border-transparent hover:border-white/5">
                            <img src={product?.imageUrl || 'https://picsum.photos/seed/product/100/100'} className="w-12 h-12 rounded-xl object-cover grayscale group-hover:grayscale-0 transition-all" alt="" />
                            <div className="flex-1 overflow-hidden">
                              <p className="text-sm font-bold text-white truncate">{product?.name || 'Checkout Sem Produto'}</p>
                              <p className="text-[10px] text-zinc-500 font-bold uppercase tracking-widest">R$ {(product?.price / 100 || 0).toFixed(2)}</p>
                            </div>
                            <ExternalLink size={14} className="text-zinc-700 group-hover:text-blue-500 transition-colors" />
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ) : activeTab === 'products' ? (
            <div className="animate-in fade-in duration-500">
              <div className="flex justify-between items-center mb-10">
                <div>
                  <h2 className="text-3xl font-black text-white tracking-tight italic uppercase">Produtos</h2>
                  <p className="text-zinc-500">Cadastre e gerencie seus produtos independentes.</p>
                </div>
                <button
                  onClick={() => { setIsEditingProduct(true); setCurrentProduct(null); }}
                  className="bg-zinc-800 hover:bg-white hover:text-black hover:scale-105 px-6 py-3 rounded-2xl flex items-center gap-2 font-bold transition-all border border-white/10"
                >
                  <Plus size={20} /> Novo Produto
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                {products.map((product) => (
                  <div key={product.id} className="bg-zinc-900/50 p-7 rounded-3xl border border-white/5 hover:border-white/10 transition-all group shadow-xl">
                    <div className="aspect-video bg-zinc-950 rounded-2xl mb-6 overflow-hidden">
                      <img src={product.imageUrl} alt="" className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700 opacity-80" />
                    </div>
                    <h3 className="font-bold text-xl text-white mb-2 leading-tight">{product.name}</h3>
                    <p className="text-zinc-500 text-sm mb-8 line-clamp-2 leading-relaxed">{product.description || 'Sem descrição definida.'}</p>
                    <div className="flex justify-between items-center pt-6 border-t border-white/5">
                      <span className="text-2xl font-black text-white italic">
                        <span className="text-xs mr-1 text-zinc-500 not-italic">R$</span>
                        {(product.price / 100).toFixed(2).replace('.', ',')}
                      </span>
                      <div className="flex gap-2">
                        <button onClick={() => { setCurrentProduct(product); setIsEditingProduct(true); }} className="p-3 text-zinc-400 hover:text-white hover:bg-white/5 rounded-xl transition-all"><Edit size={18} /></button>
                        <button onClick={() => handleDeleteProduct(product.id)} className="p-3 text-zinc-400 hover:text-red-500 hover:bg-red-500/5 rounded-xl transition-all"><Trash2 size={18} /></button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : activeTab === 'checkouts' ? (
            <div className="animate-in fade-in duration-500">
              <div className="flex justify-between items-center mb-10">
                <div>
                  <h2 className="text-3xl font-black text-white tracking-tight italic uppercase">Checkouts</h2>
                  <p className="text-zinc-500">Gerencie seus links de pagamento configurados.</p>
                </div>
                <button
                  onClick={() => { setIsEditing(true); setCurrentCheckout(null); }}
                  className="bg-zinc-800 hover:bg-white hover:text-black hover:scale-105 px-6 py-3 rounded-2xl flex items-center gap-2 font-bold transition-all border border-white/10"
                >
                  <Plus size={20} /> Adicionar
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                {checkouts.map((checkout) => {
                  const product = products.find(p => p.id === checkout.productId);
                  return (
                    <div key={checkout.id} className="bg-zinc-900/50 p-7 rounded-3xl border border-white/5 hover:border-white/10 hover:translate-y-[-4px] transition-all group shadow-xl">
                      <div className="aspect-[16/10] bg-zinc-950 rounded-2xl mb-6 overflow-hidden relative">
                        <img src={product?.imageUrl || 'https://picsum.photos/seed/product/400/300'} alt="" className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700 opacity-80" />
                        <div className="absolute top-4 right-4 px-3 py-1 bg-black/60 backdrop-blur-md rounded-full border border-white/10 flex items-center gap-2">
                          <div className={`w-1.5 h-1.5 rounded-full ${checkout.active ? 'bg-green-500' : 'bg-zinc-600'}`} />
                          <span className="text-[10px] font-bold text-white/70 uppercase">{checkout.active ? 'Ativo' : 'Inativo'}</span>
                        </div>
                      </div>
                      <h3 className="font-bold text-xl text-white mb-2 leading-tight">{product?.name || 'Checkout Sem Produto'}</h3>
                      <p className="text-xs font-bold text-blue-500 mb-2 uppercase tracking-widest">Modelo: {checkout.templateId}</p>
                      <p className="text-zinc-500 text-sm mb-8 line-clamp-2 leading-relaxed">{product?.description || 'Sem descrição vinculada.'}</p>
                      <div className="flex justify-between items-center pt-6 border-t border-white/5">
                        <span className="text-2xl font-black text-white italic">
                          <span className="text-xs mr-1 text-zinc-500 not-italic">R$</span>
                          {(product?.price / 100 || 0).toFixed(2).replace('.', ',')}
                        </span>
                        <div className="flex gap-2">
                          <button onClick={() => { setCurrentCheckout(checkout); setIsEditing(true); }} className="p-3 text-zinc-400 hover:text-white hover:bg-white/5 rounded-xl transition-all"><Edit size={18} /></button>
                          <button onClick={() => handleDeleteCheckout(checkout.id)} className="p-3 text-zinc-400 hover:text-red-500 hover:bg-red-500/5 rounded-xl transition-all"><Trash2 size={18} /></button>
                          <a href={`/checkout/${checkout.id}`} target="_blank" rel="noreferrer" className="p-3 text-zinc-400 hover:text-blue-500 hover:bg-blue-500/5 rounded-xl transition-all"><ExternalLink size={18} /></a>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : activeTab === 'transactions' ? (
            <div className="animate-in fade-in duration-500">
              <div className="mb-10">
                <h2 className="text-3xl font-black text-white tracking-tight italic uppercase">Pedidos</h2>
                <p className="text-zinc-500">Acompanhamento em tempo real de todas as vendas.</p>
              </div>
              <div className="bg-zinc-900/50 rounded-3xl border border-white/5 overflow-hidden shadow-2xl">
                <table className="w-full text-left">
                  <thead className="bg-[#050505] border-b border-white/5">
                    <tr>
                      <th className="px-8 py-5 text-[10px] font-bold text-zinc-500 uppercase tracking-[0.2em]">Data / Hora</th>
                      <th className="px-8 py-5 text-[10px] font-bold text-zinc-500 uppercase tracking-[0.2em]">Produto</th>
                      <th className="px-8 py-5 text-[10px] font-bold text-zinc-500 uppercase tracking-[0.2em]">Cliente</th>
                      <th className="px-8 py-5 text-[10px] font-bold text-zinc-500 uppercase tracking-[0.2em]">Valor Brut.</th>
                      <th className="px-8 py-5 text-[10px] font-bold text-zinc-500 uppercase tracking-[0.2em]">Status Pag.</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {transactions.map((t) => (
                      <tr key={t.id} className="hover:bg-white/5 transition-colors group">
                        <td className="px-8 py-6 text-sm text-zinc-400">
                          {t.createdAt?.toDate().toLocaleString('pt-BR')}
                        </td>
                        <td className="px-8 py-6">
                          <p className="text-sm font-bold text-white uppercase tracking-tighter">{t.productName || 'N/A'}</p>
                        </td>
                        <td className="px-8 py-6">
                          <p className="text-sm font-bold text-white group-hover:text-blue-400 transition-colors">{t.customerName}</p>
                          <p className="text-xs text-zinc-500 font-medium">{t.customerEmail}</p>
                        </td>
                        <td className="px-8 py-6 text-sm font-black text-white italic">
                          R$ {(t.amount / 100).toFixed(2).replace('.', ',')}
                        </td>
                        <td className="px-8 py-6">
                          <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest ${t.status === 'PAID' ? 'bg-green-500/10 text-green-500 border border-green-500/20' : 'bg-amber-500/10 text-amber-500 border border-amber-500/20'}`}>
                            <div className={`w-1 h-1 rounded-full ${t.status === 'PAID' ? 'bg-green-500' : 'bg-amber-500'}`} />
                            {t.status === 'PAID' ? 'Aprovado' : 'Aguardando'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div className="h-96 flex flex-col items-center justify-center text-center space-y-4 animate-in zoom-in-95 duration-500">
              <div className="w-20 h-20 bg-zinc-900 rounded-3xl flex items-center justify-center border border-white/5">
                <Code className="text-blue-500" size={40} />
              </div>
              <div>
                <h3 className="text-2xl font-black text-white italic uppercase tracking-tighter">Em Desenvolvimento</h3>
                <p className="text-zinc-500 max-w-sm mx-auto">Esta funcionalidade ({menuItems.find(m => m.id === activeTab)?.label}) estará disponível em breve no FK Checkout.</p>
              </div>
              <button 
                onClick={() => setActiveTab('dashboard')}
                className="text-blue-500 font-bold hover:underline py-2 text-sm uppercase tracking-widest"
              >
                Voltar para o Início
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Edit Product Modal */}
      {isEditingProduct && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full p-8">
            <h3 className="text-2xl font-bold mb-6 text-gray-900 uppercase italic tracking-tighter">
              {currentProduct ? 'Editar Produto' : 'Novo Produto'}
            </h3>
            <form onSubmit={handleSaveProduct} className="space-y-6">
              <div className="space-y-4 text-gray-900">
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-1 tracking-widest uppercase text-[10px]">Nome do Produto</label>
                  <input
                    name="name"
                    defaultValue={currentProduct?.name}
                    required
                    className="w-full px-4 py-3 border rounded-xl focus:ring-2 focus:ring-blue-500 outline-none shadow-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-1 tracking-widest uppercase text-[10px]">Preço (R$)</label>
                  <input
                    name="price"
                    type="number"
                    step="0.01"
                    defaultValue={currentProduct ? (currentProduct.price / 100) : ''}
                    required
                    className="w-full px-4 py-3 border rounded-xl focus:ring-2 focus:ring-blue-500 outline-none shadow-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-1 tracking-widest uppercase text-[10px]">Descrição</label>
                  <textarea
                    name="description"
                    defaultValue={currentProduct?.description}
                    rows={3}
                    className="w-full px-4 py-3 border rounded-xl focus:ring-2 focus:ring-blue-500 outline-none shadow-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-1 tracking-widest uppercase text-[10px]">URL da Imagem</label>
                  <input
                    name="imageUrl"
                    defaultValue={currentProduct?.imageUrl}
                    className="w-full px-4 py-3 border rounded-xl focus:ring-2 focus:ring-blue-500 outline-none shadow-sm"
                  />
                </div>
              </div>

              <div className="flex gap-4 pt-6 border-t">
                <button type="button" onClick={() => setIsEditingProduct(false)} className="flex-1 py-3 border rounded-xl font-bold hover:bg-gray-50 transition-colors text-gray-600 uppercase tracking-widest text-[10px]">Cancelar</button>
                <button type="submit" className="flex-1 py-3 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 transition-colors uppercase tracking-widest text-[10px]">Salvar</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Checkout Modal */}
      {isEditing && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full p-8">
            <h3 className="text-2xl font-bold mb-6 text-gray-900 uppercase italic tracking-tighter">
              {currentCheckout ? 'Editar Checkout' : 'Novo Checkout'}
            </h3>
            <form onSubmit={handleSaveCheckout} className="space-y-6 max-h-[80vh] overflow-y-auto pr-4 custom-scrollbar text-gray-900">
              <div className="bg-blue-50/50 p-6 rounded-2xl space-y-4">
                <h4 className="font-bold text-blue-800 flex items-center gap-2 uppercase tracking-widest text-[10px]">
                  <ShoppingBag size={18} /> Vincular Produto
                </h4>
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-1 uppercase tracking-widest text-[10px]">Selecione o Produto</label>
                  <select
                    name="productId"
                    defaultValue={currentCheckout?.productId}
                    required
                    className="w-full px-4 py-3 border rounded-xl focus:ring-2 focus:ring-blue-500 outline-none shadow-sm"
                  >
                    <option value="">Selecione um produto...</option>
                    {products.map(p => (
                      <option key={p.id} value={p.id}>{p.name} - R$ {(p.price / 100).toFixed(2)}</option>
                    ))}
                  </select>
                </div>
              </div>
              
              <div className="flex justify-center">
                <button 
                  type="button" 
                  onClick={() => setShowAdvanced(!showAdvanced)}
                  className="text-[10px] font-black tracking-widest text-blue-600 flex items-center gap-2 hover:bg-blue-50 px-4 py-2 rounded-lg transition-colors uppercase"
                >
                  {showAdvanced ? 'Esconder Opções Avançadas' : 'Configurar Modelo de Checkout (Timer, Design, Rastreamento)'}
                </button>
              </div>

              {showAdvanced && (
                <div className="space-y-6 animate-in fade-in slide-in-from-top-4 duration-300">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-4">
                      <div className="bg-gray-50 p-4 rounded-xl border">
                        <label className="block text-[10px] font-bold text-gray-700 mb-2 flex items-center gap-2 uppercase tracking-widest">
                           <LayoutDashboard size={16} /> Modelo de Página
                        </label>
                        <select 
                          name="templateId" 
                          defaultValue={currentCheckout?.templateId || 'default'}
                          className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none bg-white text-sm"
                        >
                          <option value="default">Clássico (Com Contador)</option>
                          <option value="modern">Moderno (Minimalista)</option>
                          <option value="minimal">Minimal (Foco no PIX)</option>
                        </select>
                      </div>

                      <div className="bg-gray-50 p-4 rounded-xl border">
                        <label className="block text-[10px] font-bold text-gray-700 mb-2 flex items-center gap-2 uppercase tracking-widest">
                           <Edit size={16} /> Texto do Botão (CTA)
                        </label>
                        <input
                          name="ctaText"
                          defaultValue={currentCheckout?.ctaText || 'Gerar PIX'}
                          placeholder="Ex: Pagar Agora, Finalizar Compra"
                          className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none bg-white shadow-sm text-sm"
                        />
                      </div>

                      <div className="bg-gray-50 p-4 rounded-xl border">
                        <label className="block text-[10px] font-bold text-gray-700 mb-2 flex items-center gap-2 uppercase tracking-widest">
                          <Smartphone size={16} /> Cor Principal
                        </label>
                        <div className="flex gap-4 items-center">
                          <input 
                            type="color" 
                            name="primaryColor"
                            defaultValue={currentCheckout?.primaryColor || '#3b82f6'}
                            className="w-10 h-10 rounded-lg cursor-pointer border-0 p-0 overflow-hidden"
                          />
                          <span className="text-[10px] text-gray-400 font-bold uppercase">Cor do tema</span>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-4">
                      <div className="bg-gray-50 p-4 rounded-xl border">
                        <label className="block text-[10px] font-bold text-gray-700 mb-2 flex items-center gap-2 uppercase tracking-widest">
                          <Clock size={16} /> Escassez (Timer)
                        </label>
                        <div className="space-y-3">
                          <label className="flex items-center gap-2 cursor-pointer">
                            <input 
                              type="checkbox" 
                              name="timerEnabled" 
                              defaultChecked={currentCheckout?.timerEnabled ?? true} 
                              className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                            />
                            <span className="text-[10px] font-bold text-gray-600 uppercase">Ativar contador</span>
                          </label>
                          <div className="flex items-center gap-2">
                            <input 
                              name="timerDuration" 
                              type="number"
                              defaultValue={currentCheckout?.timerDuration || 10}
                              className="w-20 px-3 py-1.5 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-center font-bold text-sm"
                            />
                            <span className="text-[10px] text-gray-400 font-bold uppercase">minutos</span>
                          </div>
                        </div>
                      </div>

                      <div className="bg-gray-50 p-4 rounded-xl border">
                        <label className="block text-[10px] font-bold text-gray-700 mb-2 flex items-center gap-2 uppercase tracking-widest">
                          <ShieldCheck size={16} /> Segurança
                        </label>
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input 
                            type="checkbox" 
                            name="showSecurityBadges" 
                            defaultChecked={currentCheckout?.showSecurityBadges ?? true} 
                            className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                          />
                          <span className="text-[10px] font-bold text-gray-600 uppercase">Mostrar selos seguros</span>
                        </label>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <p className="text-[10px] font-black text-gray-400 flex items-center gap-2 uppercase tracking-[0.2em]">
                      <Megaphone size={16} className="text-blue-500" /> Rastreamento (Pixels)
                    </p>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                      <div className="space-y-1">
                        <label className="text-[9px] font-bold text-gray-400 uppercase tracking-tighter">Facebook Pixel</label>
                        <input name="fbPixelId" defaultValue={currentCheckout?.fbPixelId} placeholder="ID" className="w-full px-3 py-2 border rounded-lg text-xs" />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[9px] font-bold text-gray-400 uppercase tracking-tighter">TikTok Pixel</label>
                        <input name="tiktokPixelId" defaultValue={currentCheckout?.tiktokPixelId} placeholder="ID" className="w-full px-3 py-2 border rounded-lg text-xs" />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[9px] font-bold text-gray-400 uppercase tracking-tighter">Utmify Token</label>
                        <input name="utmifyToken" defaultValue={currentCheckout?.utmifyToken} placeholder="Token" className="w-full px-3 py-2 border rounded-lg text-xs" />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[9px] font-bold text-gray-400 uppercase tracking-tighter">Google Analytics</label>
                        <input name="gaId" defaultValue={currentCheckout?.gaId} placeholder="G-ID" className="w-full px-3 py-2 border rounded-lg text-xs" />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="bg-green-50/30 p-4 rounded-xl border border-green-100">
                      <label className="block text-[10px] font-bold text-green-800 mb-2 uppercase tracking-widest">Página de Obrigado</label>
                      <input
                        name="thankYouUrl"
                        defaultValue={currentCheckout?.thankYouUrl}
                        placeholder="https://..."
                        className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500 outline-none bg-white shadow-sm text-xs"
                      />
                    </div>
                    <div className="bg-amber-50/30 p-4 rounded-xl border border-amber-100">
                      <label className="block text-[10px] font-bold text-amber-800 mb-2 uppercase tracking-widest">Back Redirect</label>
                      <input
                        name="backRedirectUrl"
                        defaultValue={currentCheckout?.backRedirectUrl}
                        placeholder="https://..."
                        className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-amber-500 outline-none bg-white shadow-sm text-xs"
                      />
                    </div>
                  </div>

                  <div className="bg-white p-6 rounded-2xl border">
                    <p className="text-[10px] font-bold mb-4 flex items-center gap-2 uppercase tracking-widest text-gray-400">
                       Depoimentos (Social Proof)
                    </p>
                    <div className="space-y-4">
                      {modalReviews.map((review, index) => (
                        <div key={index} className="flex gap-3 items-start bg-gray-50 p-4 rounded-xl border border-gray-100 relative group">
                          <img src={review.avatar} className="w-10 h-10 rounded-full object-cover" alt="" />
                          <div className="flex-1 space-y-2">
                            <div className="flex justify-between">
                              <input 
                                placeholder="Autor" 
                                value={review.author} 
                                onChange={(e) => {
                                  const newReviews = [...modalReviews];
                                  newReviews[index].author = e.target.value;
                                  setModalReviews(newReviews);
                                }}
                                className="bg-transparent font-bold text-xs outline-none w-full" 
                              />
                              <div className="flex gap-1">
                                {[1, 2, 3, 4, 5].map(star => (
                                  <Star 
                                    key={star} 
                                    size={10} 
                                    className={`${review.rating >= star ? 'fill-amber-400 text-amber-400' : 'text-gray-300'} cursor-pointer`}
                                    onClick={() => {
                                      const newReviews = [...modalReviews];
                                      newReviews[index].rating = star;
                                      setModalReviews(newReviews);
                                    }}
                                  />
                                ))}
                              </div>
                            </div>
                            <textarea 
                              placeholder="Texto do depoimento" 
                              value={review.text} 
                              onChange={(e) => {
                                const newReviews = [...modalReviews];
                                newReviews[index].text = e.target.value;
                                setModalReviews(newReviews);
                              }}
                              className="bg-transparent text-[10px] text-gray-500 w-full outline-none resize-none" 
                              rows={2} 
                            />
                          </div>
                          <button 
                            type="button" 
                            onClick={() => setModalReviews(modalReviews.filter((_, i) => i !== index))}
                            className="absolute -top-2 -right-2 w-6 h-6 bg-red-500 text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow-lg"
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      ))}
                      <button 
                        type="button" 
                        onClick={() => setModalReviews([...modalReviews, { author: '', text: '', rating: 5, avatar: `https://picsum.photos/seed/${Math.random()}/100/100` }])}
                        className="w-full py-3 border-2 border-dashed border-gray-200 rounded-xl text-[10px] font-bold text-gray-400 hover:border-blue-400 hover:text-blue-500 transition-all uppercase tracking-widest flex items-center justify-center gap-2"
                      >
                        <Plus size={14} /> Adicionar Depoimento
                      </button>
                    </div>
                  </div>

                  <div className="bg-white p-6 rounded-2xl border">
                    <p className="text-[10px] font-bold mb-4 flex items-center gap-2 uppercase tracking-widest text-gray-400">
                       Personalizar Formulário
                    </p>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                      {['showName', 'showEmail', 'showPhone', 'showDocument'].map((field) => (
                        <label key={field} className="flex items-center gap-3 p-3 rounded-xl border border-gray-100 hover:bg-gray-50 transition-colors cursor-pointer group">
                          <input 
                            type="checkbox" 
                            name={field} 
                            defaultChecked={currentCheckout?.fieldsConfig?.[field] ?? true} 
                            className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                          />
                          <span className="text-[9px] font-bold text-gray-500 group-hover:text-blue-600 transition-colors capitalize tracking-widest">
                            {field.replace('show', '')}
                          </span>
                        </label>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              <div className="flex gap-4 pt-6 border-t">
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  className="flex-1 py-3 border rounded-xl font-bold hover:bg-gray-50 transition-colors text-gray-600 uppercase tracking-widest text-[10px]"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="flex-1 py-3 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 transition-colors uppercase tracking-widest text-[10px]"
                >
                  Salvar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
