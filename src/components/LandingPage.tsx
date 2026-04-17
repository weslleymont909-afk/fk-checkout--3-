import React from 'react';
import { motion } from 'motion/react';
import { Link } from 'react-router-dom';
import { 
  Zap, ShieldCheck, BarChart3, Globe, Smartphone, MousePointer2, 
  CheckCircle2, ArrowRight, Play, Layout, CreditCard, Users 
} from 'lucide-react';

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-black text-white font-sans selection:bg-blue-500 selection:text-white">
      {/* Navigation */}
      <nav className="fixed top-0 w-full z-50 bg-black/50 backdrop-blur-xl border-b border-white/10">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center shadow-lg shadow-blue-500/20">
              <Zap className="text-white fill-white" size={24} />
            </div>
            <span className="text-2xl font-black tracking-tighter italic">FK CHECKOUT</span>
          </div>
          <div className="hidden md:flex items-center gap-10 text-sm font-medium text-gray-400">
            <a href="#features" className="hover:text-white transition-colors">Funcionalidades</a>
            <a href="#templates" className="hover:text-white transition-colors">Modelos</a>
            <a href="#pricing" className="hover:text-white transition-colors">Preços</a>
          </div>
          <Link 
            to="/admin" 
            className="px-6 py-2.5 bg-white text-black rounded-full font-bold text-sm hover:scale-105 active:scale-95 transition-all"
          >
            Acessar Painel
          </Link>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative pt-40 pb-20 overflow-hidden">
        {/* Abstract background blobs */}
        <div className="absolute top-1/4 -left-20 w-96 h-96 bg-blue-900/20 rounded-full blur-[120px]" />
        <div className="absolute top-1/3 -right-20 w-96 h-96 bg-purple-900/20 rounded-full blur-[120px]" />

        <div className="max-w-7xl mx-auto px-6 relative z-10 text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <span className="inline-block py-1.5 px-4 bg-blue-600/10 border border-blue-600/20 rounded-full text-blue-400 text-xs font-bold uppercase tracking-widest mb-6">
              A melhor solução de Checkout PIX do Brasil
            </span>
            <h1 className="text-6xl md:text-8xl font-black tracking-tight mb-8 leading-[0.9]">
              VENDA MAIS COM <br/>
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-indigo-600 italic">CHECKOUTS DE ALTA CONVERSÃO</span>
            </h1>
            <p className="max-w-2xl mx-auto text-xl text-gray-400 mb-12 leading-relaxed">
              Crie páginas de pagamento otimizadas para mobile em segundos. 
              Gere PIX na hora e acompanhe suas vendas com pixels de rastreamento integrados.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-6">
              <Link 
                to="/admin" 
                className="group w-full sm:w-auto px-10 py-5 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl font-black text-lg transition-all flex items-center justify-center gap-3 shadow-2xl shadow-blue-500/40"
              >
                CRIAR MEU CHECKOUT AGORA
                <ArrowRight className="group-hover:translate-x-1 transition-transform" />
              </Link>
              <button className="w-full sm:w-auto px-8 py-5 border border-white/10 hover:bg-white/5 rounded-2xl font-bold text-lg transition-all flex items-center justify-center gap-3">
                <Play className="fill-white" size={18} /> Ver Demo
              </button>
            </div>
          </motion.div>

          <motion.div 
            initial={{ opacity: 0, scale: 0.8, y: 40 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ delay: 0.3, duration: 0.8 }}
            className="mt-20 relative mx-auto max-w-5xl"
          >
            <div className="rounded-3xl border border-white/10 p-2 bg-white/5 backdrop-blur-sm shadow-2xl">
              <img 
                src="https://picsum.photos/seed/dashboard/1600/900" 
                alt="Dashboard Preview" 
                className="rounded-2xl border border-white/5 grayscale brightness-75 hover:grayscale-0 transition-all duration-700"
              />
            </div>
            {/* Float Floating Stats */}
            <div className="absolute -bottom-10 -left-10 bg-white p-6 rounded-2xl hidden lg:block shadow-2xl animate-bounce-slow">
              <div className="flex items-center gap-4 text-black">
                <div className="p-3 bg-green-100 rounded-xl text-green-600">
                  <BarChart3 size={24} />
                </div>
                <div>
                  <p className="text-sm font-bold opacity-50 uppercase tracking-tighter">Vendas Hoje</p>
                  <p className="text-2xl font-black">R$ 12.450,00</p>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Features Grid */}
      <section id="features" className="py-32 bg-zinc-950">
        <div className="max-w-7xl mx-auto px-6">
          <div className="mb-20">
            <h2 className="text-4xl md:text-5xl font-black mb-6">Poder sem complexidade.</h2>
            <p className="text-gray-400 text-xl max-w-2xl">Tudo o que você precisa para escalar suas vendas e gerenciar seus pagamentos em um só lugar.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {[
              { icon: Zap, title: "PIX Instantâneo", desc: "Seus clientes pagam e recebem o acesso na hora. Sem esperas, sem complicação." },
              { icon: ShieldCheck, title: "Compra 100% Segura", desc: "Segurança de ponta a ponta com criptografia SSL 256 bits e selos de confiança." },
              { icon: Smartphone, title: "Mobile-First", desc: "Design totalmente otimizado para celulares, onde 90% das suas vendas acontecem." },
              { icon: BarChart3, title: "Pixels de Rastreamento", desc: "Facebook, TikTok e GA4 integrados para você saber exatamente de onde vem cada venda." },
              { icon: Layout, title: "Multi-Templates", desc: "Escolha entre diversos modelos de checkout que se adaptam ao seu tipo de produto." },
              { icon: Globe, title: "Fácil de Integrar", desc: "Redirecionamento pós-venda e back redirect para não perder nenhum clique." }
            ].map((f, i) => (
              <div 
                key={i} 
                className="p-10 rounded-3xl bg-zinc-900/50 border border-white/5 hover:border-blue-500/50 transition-all group"
              >
                <div className="w-14 h-14 bg-white/5 rounded-2xl flex items-center justify-center mb-6 group-hover:bg-blue-600 transition-colors">
                  <f.icon className="text-blue-500 group-hover:text-white" size={28} />
                </div>
                <h3 className="text-2xl font-bold mb-4">{f.title}</h3>
                <p className="text-gray-400 leading-relaxed font-medium">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Templates Section */}
      <section id="templates" className="py-32 overflow-hidden">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-20">
            <h2 className="text-5xl font-black mb-6 tracking-tighter uppercase italic">Vários Estilos, Uma Conversão Alta</h2>
            <p className="text-gray-400 text-xl max-w-2xl mx-auto">Modelos testados para cada tipo de nicho e negócio.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="group relative rounded-3xl overflow-hidden aspect-[4/5] border border-white/10">
              <img src="https://picsum.photos/seed/t1/800/1000" className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110 opacity-60" alt="" />
              <div className="absolute inset-x-0 bottom-0 p-8 bg-gradient-to-t from-black via-black/80 to-transparent">
                <h4 className="text-2xl font-bold mb-2 uppercase italic tracking-tighter">O CLÁSSICO</h4>
                <p className="text-gray-400 text-sm">Focado em escassez e urgência com contador regressivo.</p>
              </div>
            </div>
            <div className="group relative rounded-3xl overflow-hidden aspect-[4/5] border border-white/10 top-12">
              <img src="https://picsum.photos/seed/t2/800/1000" className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110 opacity-60" alt="" />
              <div className="absolute inset-x-0 bottom-0 p-8 bg-gradient-to-t from-black via-black/80 to-transparent">
                <h4 className="text-2xl font-bold mb-2 uppercase italic tracking-tighter rotate-1">MODERNO</h4>
                <p className="text-gray-400 text-sm">Limpo, focado na imagem do produto e credibilidade.</p>
              </div>
            </div>
            <div className="group relative rounded-3xl overflow-hidden aspect-[4/5] border border-white/10">
              <img src="https://picsum.photos/seed/t3/800/1000" className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110 opacity-60" alt="" />
              <div className="absolute inset-x-0 bottom-0 p-8 bg-gradient-to-t from-black via-black/80 to-transparent">
                <h4 className="text-2xl font-bold mb-2 uppercase italic tracking-tighter">MINIMAL</h4>
                <p className="text-gray-400 text-sm">O mais rápido de todos. Para compras por impulso.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Social Proof / Stats */}
      <section className="py-24 border-y border-white/10">
        <div className="max-w-7xl mx-auto px-6 grid grid-cols-2 lg:grid-cols-4 gap-12 text-center">
          <div>
            <p className="text-5xl font-black italic tracking-tighter mb-2">1.5M+</p>
            <p className="text-xs font-bold text-gray-500 uppercase tracking-widest">Transações</p>
          </div>
          <div>
            <p className="text-5xl font-black italic tracking-tighter mb-2">99.9%</p>
            <p className="text-xs font-bold text-gray-500 uppercase tracking-widest">Uptime</p>
          </div>
          <div>
            <p className="text-5xl font-black italic tracking-tighter mb-2">R$ 50M+</p>
            <p className="text-xs font-bold text-gray-500 uppercase tracking-widest">Processados</p>
          </div>
          <div>
            <p className="text-5xl font-black italic tracking-tighter mb-2">2k+</p>
            <p className="text-xs font-bold text-gray-500 uppercase tracking-widest">Produtores</p>
          </div>
        </div>
      </section>

      {/* CTA Footer Section */}
      <section className="py-40 relative overflow-hidden">
        <div className="absolute inset-0 bg-blue-600/10 pointer-events-none" />
        <div className="max-w-4xl mx-auto px-6 text-center relative z-10">
          <Users size={64} className="mx-auto text-blue-500 mb-10" />
          <h2 className="text-5xl md:text-7xl font-black mb-10 leading-tight tracking-tighter">PRONTO PARA ESCALAR SEU NEGÓCIO?</h2>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-6">
            <Link 
              to="/admin" 
              className="px-12 py-6 bg-white text-black rounded-2xl font-black text-xl hover:scale-105 active:scale-95 transition-all shadow-2xl"
            >
              CRIAR MINHA CONTA GRÁTIS
            </Link>
          </div>
          <p className="mt-8 text-gray-500 font-medium">Não pedimos cartão de crédito.</p>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-12 border-t border-white/5 bg-zinc-950 px-6">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-8">
          <div className="flex items-center gap-2">
            <Zap className="text-blue-600 fill-blue-600" size={24} />
            <span className="text-xl font-black tracking-tighter italic">FK CHECKOUT</span>
          </div>
          <p className="text-gray-500 text-sm">© 2026 FK Checkout. Todos os direitos reservados.</p>
          <div className="flex gap-8 text-sm font-medium text-gray-400">
            <a href="#" className="hover:text-white transition-colors">Termos</a>
            <a href="#" className="hover:text-white transition-colors">Privacidade</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
