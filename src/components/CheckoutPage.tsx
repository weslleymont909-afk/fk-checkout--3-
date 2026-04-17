import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { ShieldCheck, Lock, Shield, RefreshCcw, Star, CheckCircle2, QrCode, Zap, X, Copy, Check } from 'lucide-react';
import { db, doc, getDoc, collection, addDoc, serverTimestamp } from '../firebase';

export default function CheckoutPage() {
  const { id } = useParams();
  const [checkoutData, setCheckoutData] = useState<any>(null);
  const [productData, setProductData] = useState<any>(null);
  const [timeLeft, setTimeLeft] = useState(600);
  const [pixTimeLeft, setPixTimeLeft] = useState(900);
  const [showExitPopup, setShowExitPopup] = useState(false);
  const [isDiscounted, setIsDiscounted] = useState(false);
  const [formData, setFormData] = useState({ name: '', email: '', phone: '', document: '' });
  const [pixData, setPixData] = useState<{ pixCode: string; transactionId: string } | null>(null);
  const [loading, setLoading] = useState(true);
  const [generatingPix, setGeneratingPix] = useState(false);
  const [copied, setCopied] = useState(false);
  const [paymentStatus, setPaymentStatus] = useState<'PENDING' | 'COMPLETED'>('PENDING');

  useEffect(() => {
    if (checkoutData?.fbPixelId) {
      const script = document.createElement('script');
      script.innerHTML = `
        !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?
        n.callMethod.apply(n,arguments):n.queue.push(arguments)};
        if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
        n.queue=[];t=b.createElement(e);t.async=!0;
        t.src=v;s=b.getElementsByTagName(e)[0];
        s.parentNode.insertBefore(t,s)}(window, document,'script',
        'https://connect.facebook.net/en_US/fbevents.js');
        fbq('init', '${checkoutData.fbPixelId}');
        fbq('track', 'PageView');
      `;
      document.head.appendChild(script);
    }
    if (checkoutData?.gaId) {
      const gTagScript = document.createElement('script');
      gTagScript.async = true;
      gTagScript.src = `https://www.googletagmanager.com/gtag/js?id=${checkoutData.gaId}`;
      document.head.appendChild(gTagScript);
      
      const configScript = document.createElement('script');
      configScript.innerHTML = `
        window.dataLayer = window.dataLayer || [];
        function gtag(){dataLayer.push(arguments);}
        gtag('js', new Date());
        gtag('config', '${checkoutData.gaId}');
      `;
      document.head.appendChild(configScript);
    }
    if (checkoutData?.utmifyToken) {
      const utmifyScript = document.createElement('script');
      utmifyScript.src = "https://cdn.utmify.com.br/scripts/utms/latest.js";
      utmifyScript.setAttribute('data-utmify-token', checkoutData.utmifyToken);
      utmifyScript.async = true;
      utmifyScript.defer = true;
      document.head.appendChild(utmifyScript);
    }
  }, [checkoutData]);

  useEffect(() => {
    const fetchCheckout = async () => {
      if (!id) {
        setProductData({
          name: "Liberação",
          description: "Seguro Prestamista",
          price: 2163,
          imageUrl: "https://upload.wikimedia.org/wikipedia/commons/thumb/1/1a/Allianz_logo.svg/2560px-Allianz_logo.svg.png",
        });
        setCheckoutData({
          timerEnabled: true,
          timerDuration: 10,
          showSecurityBadges: true,
          ctaText: "Gerar PIX"
        });
        setLoading(false);
        return;
      }

      try {
        const docRef = doc(db, 'checkouts', id);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          const data = docSnap.data();
          setCheckoutData(data);
          
          if (data.productId) {
            const productRef = doc(db, 'products', data.productId);
            const productSnap = await getDoc(productRef);
            if (productSnap.exists()) {
              setProductData(productSnap.data());
            }
          }

          if (data.timerEnabled) {
            setTimeLeft((data.timerDuration || 10) * 60);
          }
        } else {
          alert('Checkout não encontrado');
        }
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    };
    fetchCheckout();
  }, [id]);

  useEffect(() => {
    if (!checkoutData?.timerEnabled || timeLeft <= 0) return;
    const timer = setInterval(() => setTimeLeft(prev => prev - 1), 1000);
    return () => clearInterval(timer);
  }, [timeLeft, checkoutData]);

  useEffect(() => {
    if (!pixData || pixTimeLeft <= 0) return;
    const timer = setInterval(() => setPixTimeLeft(prev => prev - 1), 1000);
    return () => clearInterval(timer);
  }, [pixData, pixTimeLeft]);

  useEffect(() => {
    const handleMouseLeave = (e: MouseEvent) => { if (e.clientY <= 0) setShowExitPopup(true); };
    document.addEventListener('mouseleave', handleMouseLeave);
    return () => document.removeEventListener('mouseleave', handleMouseLeave);
  }, []);

  useEffect(() => {
    if (checkoutData?.backRedirectUrl) {
      window.history.pushState(null, "", window.location.href);
      const handlePopState = () => {
        window.location.href = checkoutData.backRedirectUrl;
      };
      window.addEventListener('popstate', handlePopState);
      return () => window.removeEventListener('popstate', handlePopState);
    }
  }, [checkoutData]);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (pixData && paymentStatus === 'PENDING') {
      interval = setInterval(async () => {
        try {
          const res = await fetch(`/api/pix/status?transactionId=${pixData.transactionId}`);
          const data = await res.json();
          if (data.status === 'COMPLETED') {
            setPaymentStatus('COMPLETED');
            // Log to Firestore
            await addDoc(collection(db, 'transactions'), {
              checkoutId: id || 'default',
              productId: checkoutData.productId || 'default',
              productName: productData?.name || 'Produto',
              customerName: formData.name,
              customerEmail: formData.email,
              amount: currentPriceCents,
              pixCode: pixData.pixCode,
              transactionId: pixData.transactionId,
              status: 'PAID',
              createdAt: serverTimestamp()
            });
            
            // Redirect to Thank You page if configured
            if (checkoutData.thankYouUrl) {
              setTimeout(() => {
                window.location.href = checkoutData.thankYouUrl;
              }, 3000);
            }
            
            clearInterval(interval);
          }
        } catch (error) {
          console.error(error);
        }
      }, 5000);
    }
    return () => clearInterval(interval);
  }, [pixData, paymentStatus, checkoutData]);

  if (loading) return <div className="flex items-center justify-center h-screen font-medium">Carregando...</div>;
  if (!checkoutData) return <div className="flex items-center justify-center h-screen font-medium">Checkout não encontrado</div>;

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    let formattedValue = value;

    if (name === 'phone') {
      // Mask for (99) 99999-9999
      const numbers = value.replace(/\D/g, '');
      if (numbers.length <= 11) {
        if (numbers.length > 2) {
          formattedValue = `(${numbers.substring(0, 2)}) ${numbers.substring(2, 7)}${numbers.length > 7 ? '-' + numbers.substring(7, 11) : numbers.substring(7)}`;
        } else {
          formattedValue = numbers;
        }
      } else {
        formattedValue = formData.phone;
      }
    }

    if (name === 'document') {
      // Mask for 000.000.000-00
      const numbers = value.replace(/\D/g, '');
      if (numbers.length <= 11) {
        if (numbers.length > 9) {
          formattedValue = `${numbers.substring(0, 3)}.${numbers.substring(3, 6)}.${numbers.substring(6, 9)}-${numbers.substring(9, 11)}`;
        } else if (numbers.length > 6) {
          formattedValue = `${numbers.substring(0, 3)}.${numbers.substring(3, 6)}.${numbers.substring(6)}`;
        } else if (numbers.length > 3) {
          formattedValue = `${numbers.substring(0, 3)}.${numbers.substring(3)}`;
        } else {
          formattedValue = numbers;
        }
      } else {
        formattedValue = formData.document;
      }
    }

    setFormData(prev => ({ ...prev, [name]: formattedValue }));
  };

  const currentPrice = isDiscounted ? (productData?.price / 200) : (productData?.price / 100);
  const currentPriceCents = Math.round(currentPrice * 100);

  const generatePix = async () => {
    const config = checkoutData.fieldsConfig || { showName: true, showEmail: true, showPhone: true, showDocument: true };
    
    if (config.showName && !formData.name) return alert("Nome é obrigatório");
    if (config.showEmail && !formData.email) return alert("Email é obrigatório");
    if (config.showPhone && !formData.phone) return alert("Telefone é obrigatório");
    if (config.showDocument && !formData.document) return alert("CPF é obrigatório");

    setGeneratingPix(true);
    try {
      const res = await fetch('/api/pix/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: currentPriceCents,
          customer: {
            name: (formData.name || 'Cliente').trim(),
            email: (formData.email || 'cliente@email.com').trim(),
            phone: formData.phone.replace(/\D/g, '') || '5511999999999',
            document: formData.document.replace(/\D/g, '') || '00000000000'
          },
          item: {
            title: productData?.name || 'Produto',
            price: currentPriceCents,
            quantity: 1
          }
        })
      });

      const data = await res.json();
      if (res.ok && data.pixCode) {
        setPixData({ pixCode: data.pixCode, transactionId: data.transactionId });
        setPixTimeLeft(900);
        await addDoc(collection(db, 'transactions'), {
          checkoutId: id || 'default',
          productId: checkoutData.productId || 'default',
          productName: productData?.name || 'Produto',
          customerName: formData.name || 'Anônimo',
          customerEmail: formData.email || 'N/A',
          amount: currentPriceCents,
          pixCode: data.pixCode,
          transactionId: data.transactionId,
          status: 'PENDING',
          createdAt: serverTimestamp()
        });
      } else {
        // Tenta extrair a mensagem de erro mais específica possível
        const errorMsg = data.message || data.error || data.details || (typeof data === 'string' ? data : "Erro ao gerar PIX");
        alert(`Erro: ${errorMsg}`);
      }
    } catch (error: any) {
      alert(error.message || "Erro de conexão");
    } finally {
      setGeneratingPix(false);
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return { mins: mins.toString().padStart(2, '0'), secs: secs.toString().padStart(2, '0') };
  };

  const { mins, secs } = formatTime(timeLeft);

  const primaryColor = checkoutData.primaryColor || '#f2a93b';
  const template = checkoutData.templateId || 'default';

  const renderTemplate = () => {
    switch (template) {
      case 'modern':
        return (
          <div className="max-w-2xl mx-auto px-4 mt-12 grid grid-cols-1 md:grid-cols-2 gap-12">
            <div className="space-y-8">
              <div className="space-y-4">
                <img src={productData?.imageUrl} className="w-full rounded-3xl shadow-lg" alt="" referrerPolicy="no-referrer" />
                <h2 className="text-3xl font-black">{productData?.name}</h2>
                <p className="text-gray-500">{productData?.description}</p>
                <div className="text-3xl font-bold" style={{ color: primaryColor }}>
                   R$ {currentPrice.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                </div>
              </div>
              
              <div className="bg-white p-6 rounded-3xl shadow-sm border space-y-4">
                <div className="flex items-center gap-2 text-green-600 font-bold text-sm bg-green-50 px-3 py-1 rounded-full w-fit">
                  <ShieldCheck size={16} /> Compra 100% Segura
                </div>
                {checkoutData.reviews && checkoutData.reviews.slice(0, 2).map((r: any, i: number) => (
                  <div key={i} className="flex gap-3 text-xs border-b pb-3 last:border-0 italic text-gray-400">
                    "{r.text}" - <b>{r.author}</b>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-6">
              <section className="bg-white rounded-3xl p-8 shadow-sm border border-gray-100 space-y-6">
                <h3 className="font-bold text-xl">Confirmar Pedido</h3>
                <div className="space-y-4">
                  {(checkoutData.fieldsConfig?.showName ?? true) && (
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-gray-400 uppercase">Nome Completo</label>
                      <input name="name" className="w-full px-4 py-3 rounded-2xl border bg-gray-50 focus:ring-2 outline-none" style={{ ['--tw-ring-color' as any]: primaryColor }} value={formData.name} onChange={handleInputChange} />
                    </div>
                  )}
                  {(checkoutData.fieldsConfig?.showEmail ?? true) && (
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-gray-400 uppercase">Seu Melhor E-mail</label>
                      <input name="email" className="w-full px-4 py-3 rounded-2xl border bg-gray-50 focus:ring-2 outline-none" style={{ ['--tw-ring-color' as any]: primaryColor }} value={formData.email} onChange={handleInputChange} />
                    </div>
                  )}
                  <div className="grid grid-cols-2 gap-4">
                    {(checkoutData.fieldsConfig?.showPhone ?? true) && (
                      <div className="space-y-1">
                        <label className="text-xs font-bold text-gray-400 uppercase">WhatsApp</label>
                        <input name="phone" className="w-full px-4 py-3 rounded-2xl border bg-gray-50 focus:ring-2 outline-none" style={{ ['--tw-ring-color' as any]: primaryColor }} value={formData.phone} onChange={handleInputChange} />
                      </div>
                    )}
                    {(checkoutData.fieldsConfig?.showDocument ?? true) && (
                      <div className="space-y-1">
                        <label className="text-xs font-bold text-gray-400 uppercase">CPF</label>
                        <input name="document" className="w-full px-4 py-3 rounded-2xl border bg-gray-50 focus:ring-2 outline-none" style={{ ['--tw-ring-color' as any]: primaryColor }} value={formData.document} onChange={handleInputChange} />
                      </div>
                    )}
                  </div>
                </div>

                <div className="pt-4 border-t">
                  <div className="flex items-center gap-2 mb-4 text-gray-400">
                    <QrCode size={20} /> <span className="text-sm font-medium">Pagamento via PIX em segundos</span>
                  </div>
                  <button onClick={generatePix} disabled={generatingPix} className="w-full text-white font-black py-5 rounded-2xl text-lg shadow-xl uppercase disabled:opacity-50 transition-transform active:scale-95" style={{ backgroundColor: primaryColor }}>
                    {generatingPix ? 'Processando...' : (checkoutData.ctaText || 'Finalizar Compra')}
                  </button>
                </div>
                {checkoutData.showSecurityBadges && (
                  <div className="flex justify-center items-center gap-6 opacity-40 grayscale pt-4">
                    <Shield size={20} />
                    <Lock size={20} />
                    <RefreshCcw size={20} />
                  </div>
                )}
              </section>
            </div>
          </div>
        );

      case 'minimal':
        return (
          <div className="max-w-md mx-auto px-4 mt-20 text-center space-y-10">
            <div className="space-y-4">
              <img src={productData?.imageUrl} className="w-24 h-24 mx-auto rounded-full object-cover shadow-xl border-4 border-white" alt="" />
              <h2 className="text-2xl font-black">{productData?.name}</h2>
              <div className="text-4xl font-black" style={{ color: primaryColor }}>
                 R$ {currentPrice.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
              </div>
            </div>

            <section className="bg-white rounded-3xl p-8 shadow-2xl space-y-8">
              <div className="space-y-4">
                {(checkoutData.fieldsConfig?.showEmail ?? true) && (
                  <input name="email" placeholder="Seu E-mail" className="w-full px-6 py-4 rounded-full border bg-gray-50 text-center text-lg" value={formData.email} onChange={handleInputChange} />
                )}
                {(checkoutData.fieldsConfig?.showPhone ?? true) && (
                  <input name="phone" placeholder="Seu WhatsApp" className="w-full px-6 py-4 rounded-full border bg-gray-50 text-center text-lg" value={formData.phone} onChange={handleInputChange} />
                )}
              </div>
              <button onClick={generatePix} disabled={generatingPix} className="w-full text-white font-black py-6 rounded-full text-xl shadow-xl uppercase disabled:opacity-50 transition-all hover:brightness-110 active:scale-95 flex items-center justify-center gap-3" style={{ backgroundColor: primaryColor }}>
                <Zap className="fill-white" /> {generatingPix ? 'Aguarde...' : (checkoutData.ctaText || 'Pagar Agora')}
              </button>
              {checkoutData.showSecurityBadges && (
                <div className="flex justify-center gap-4 opacity-30">
                  <ShieldCheck size={16} />
                  <Lock size={16} />
                </div>
              )}
              <p className="text-xs text-gray-400 font-bold tracking-widest uppercase">Pagamento Instantâneo via PIX</p>
            </section>
          </div>
        );

      default:
        return (
          <main className="max-w-lg mx-auto px-4 mt-6 space-y-6">
            <div className="rounded-xl p-5 text-center text-white shadow-md" style={{ backgroundColor: primaryColor }}>
              <p className="font-bold text-sm leading-relaxed">
                O valor do seu empréstimo está reservado. Finalize o seguro para receber! 
              </p>
            </div>

            <div className="flex items-center justify-between bg-white p-4 rounded-xl shadow-sm border border-gray-100">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 flex items-center justify-center overflow-hidden rounded-lg">
                  <img src={productData?.imageUrl} alt="" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                </div>
                <div>
                  <h2 className="font-bold text-gray-800">{productData?.name}</h2>
                  <p className="text-xs text-gray-500">{productData?.description}</p>
                </div>
              </div>
              <div className="text-right">
                <span className="font-bold text-xl text-gray-900">R$ {(productData?.price / 100).toFixed(2).replace('.', ',')}</span>
              </div>
            </div>

            <section className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 space-y-5">
              <h3 className="font-bold text-lg">Dados Pessoais</h3>
              <div className="space-y-4">
                {(checkoutData.fieldsConfig?.showName ?? true) && (
                  <input name="name" placeholder="Nome completo" className="w-full px-4 py-3 rounded-xl border bg-gray-50 focus:ring-2 outline-none transition-all" style={{ ['--tw-ring-color' as any]: primaryColor + '40' }} value={formData.name} onChange={handleInputChange} />
                )}
                {(checkoutData.fieldsConfig?.showEmail ?? true) && (
                  <input name="email" type="email" placeholder="Email" className="w-full px-4 py-3 rounded-xl border bg-gray-50 focus:ring-2 outline-none transition-all" style={{ ['--tw-ring-color' as any]: primaryColor + '40' }} value={formData.email} onChange={handleInputChange} />
                )}
                {(checkoutData.fieldsConfig?.showPhone ?? true) && (
                  <input name="phone" placeholder="Telefone" className="w-full px-4 py-3 rounded-xl border bg-gray-50 focus:ring-2 outline-none transition-all" style={{ ['--tw-ring-color' as any]: primaryColor + '40' }} value={formData.phone} onChange={handleInputChange} />
                )}
                {(checkoutData.fieldsConfig?.showDocument ?? true) && (
                  <input name="document" placeholder="CPF" className="w-full px-4 py-3 rounded-xl border bg-gray-50 focus:ring-2 outline-none transition-all" style={{ ['--tw-ring-color' as any]: primaryColor + '40' }} value={formData.document} onChange={handleInputChange} />
                )}
              </div>
            </section>

            <section className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 space-y-6">
              <h3 className="font-bold text-lg">Pagamento</h3>
              <div className="flex justify-center">
                <div className="border-2 rounded-xl p-4 w-32 flex flex-col items-center gap-2" style={{ borderColor: primaryColor, backgroundColor: primaryColor + '10' }}>
                  <QrCode className="w-8 h-8 text-gray-800" />
                  <span className="font-bold text-xs uppercase tracking-wider">PIX</span>
                </div>
              </div>

              <div className="space-y-2 pt-2 border-t border-gray-100">
                <div className="flex justify-between items-center">
                  <span className="font-bold text-lg">Total</span>
                  <span className="font-bold text-xl" style={{ color: primaryColor }}>R$ {currentPrice.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
                </div>
              </div>

              <button onClick={generatePix} disabled={generatingPix} className="w-full text-white font-black py-4 rounded-xl text-lg shadow-lg uppercase disabled:opacity-50" style={{ backgroundColor: primaryColor }}>
                {generatingPix ? 'PROCESSANDO...' : (checkoutData.ctaText || 'GERAR PIX')}
              </button>
              {checkoutData.showSecurityBadges && (
                <div className="flex justify-center gap-8 pt-4 border-t opacity-40">
                  <div className="flex flex-col items-center gap-1">
                    <ShieldCheck size={20} />
                    <span className="text-[10px] font-bold">SEGURANÇA</span>
                  </div>
                  <div className="flex flex-col items-center gap-1">
                    <Lock size={20} />
                    <span className="text-[10px] font-bold">SSL 256 BIT</span>
                  </div>
                  <div className="flex flex-col items-center gap-1">
                    <RefreshCcw size={20} />
                    <span className="text-[10px] font-bold">GARANTIA</span>
                  </div>
                </div>
              )}
            </section>

            {checkoutData.reviews && checkoutData.reviews.length > 0 && (
              <section className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 space-y-6">
                <h3 className="font-bold text-lg">O que nossos clientes dizem</h3>
                <div className="space-y-6">
                  {checkoutData.reviews.map((review: any, idx: number) => (
                    <div key={idx} className="flex gap-4 items-start">
                      <div className="w-12 h-12 rounded-full overflow-hidden flex-shrink-0 bg-gray-200">
                        <img src={review.avatar} alt="" className="w-full h-full object-cover" />
                      </div>
                      <div className="flex-1">
                        <div className="flex justify-between items-center mb-1">
                          <span className="font-bold text-sm">{review.author}</span>
                          <div className="flex gap-0.5">
                            {[...Array(review.rating)].map((_, i) => <Star key={i} size={12} className="fill-amber-400 text-amber-400" />)}
                          </div>
                        </div>
                        <p className="text-sm text-gray-500 italic leading-relaxed">"{review.text}"</p>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </main>
        );
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 font-sans text-gray-900 pb-12">
      {template === 'default' && checkoutData.timerEnabled && (
        <div className="py-3 px-4 flex justify-center items-center gap-4 sticky top-0 z-50 shadow-sm text-white" style={{ backgroundColor: primaryColor }}>
          <span className="font-bold text-sm sm:text-base tracking-tight uppercase">Oferta Expira Em:</span>
          <div className="flex items-center gap-2">
            <div className="bg-black/20 text-white font-bold px-2 py-1 rounded text-lg min-w-[36px] text-center">{mins}</div>
            <span className="font-bold text-lg">:</span>
            <div className="bg-black/20 text-white font-bold px-2 py-1 rounded text-lg min-w-[36px] text-center">{secs}</div>
          </div>
        </div>
      )}

      {renderTemplate()}

      {/* Exit Intent Popup */}
      <AnimatePresence>
        {showExitPopup && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }} className="bg-white rounded-3xl p-8 max-w-sm w-full text-center relative shadow-2xl">
              <button onClick={() => setShowExitPopup(false)} className="absolute top-4 right-4 text-gray-400"><X /></button>
              <div className="text-4xl mb-4">🥺</div>
              <h2 className="text-2xl font-bold mb-2">Já vai embora?</h2>
              <p className="text-gray-500 mb-8">Não perca essa oportunidade! Conclua sua compra agora com 50% de desconto.</p>
              <button onClick={() => { setIsDiscounted(true); setShowExitPopup(false); }} className="w-full bg-[#22c55e] text-white font-bold py-4 rounded-2xl text-lg mb-4">Quero meu desconto!</button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* PIX Modal */}
      <AnimatePresence>
        {pixData && (
          <motion.div initial={{ opacity: 0, x: '100%' }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: '100%' }} className="fixed inset-0 z-[100] bg-gray-50 overflow-y-auto">
            <div className="max-w-lg mx-auto min-h-screen bg-white shadow-xl flex flex-col">
              <div className="p-4 border-b flex items-center justify-between sticky top-0 bg-white z-10">
                <button onClick={() => setPixData(null)} className="p-2 text-gray-400"><X /></button>
                <h2 className="font-bold text-lg">Pagamento</h2>
                <div className="w-10"></div>
              </div>

              <div className="p-6 space-y-8 flex-1">
                {paymentStatus === 'COMPLETED' ? (
                  <div className="py-12 flex flex-col items-center gap-4 text-center">
                    <div className="bg-green-100 p-6 rounded-full"><CheckCircle2 className="w-20 h-20 text-green-600" /></div>
                    <h3 className="text-3xl font-bold text-green-600">Pagamento Confirmado!</h3>
                  </div>
                ) : (
                  <>
                    <div className="text-center space-y-3">
                      <h2 className="text-2xl font-black text-gray-900">Pague com PIX</h2>
                      <p className="text-gray-500 text-sm">Copie o código abaixo para pagar</p>
                    </div>

                    <div className="flex items-center justify-center gap-2 text-xs text-gray-500 font-bold bg-gray-100 py-2 px-4 rounded-full w-fit mx-auto">
                      <RefreshCcw className="w-3 h-3" />
                      Código válido por {formatTime(pixTimeLeft).mins}:{formatTime(pixTimeLeft).secs}
                    </div>

                    <div className="space-y-4">
                      <div className="bg-gray-50 p-4 rounded-xl border break-all text-xs font-mono text-gray-600">
                        {pixData.pixCode}
                      </div>
                      <button onClick={() => { navigator.clipboard.writeText(pixData.pixCode); setCopied(true); setTimeout(() => setCopied(false), 2000); }} className="w-full bg-[#22c55e] text-white font-black py-4 rounded-xl flex items-center justify-center gap-2">
                        {copied ? <Check /> : <Copy />} {copied ? 'COPIADO!' : 'COPIAR CÓDIGO'}
                      </button>
                    </div>

                    <div className="flex items-center justify-center gap-3 text-sm text-gray-500 font-medium">
                      <RefreshCcw className="w-4 h-4 animate-spin text-amber-500" />
                      <span>Aguardando confirmação...</span>
                    </div>
                  </>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
