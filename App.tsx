
import React, { useState, useEffect, useMemo } from 'react';
import { HashRouter as Router, Routes, Route, Link, useLocation } from 'react-router-dom';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { Bundle, BundleStatus, InventoryStats } from './types';
import { MOCK_BUNDLES } from './constants';
import StatusBadge from './components/StatusBadge';
import ScannerView from './components/ScannerView';
import { analyzeInventory } from './services/geminiService';

const Dashboard: React.FC<{ bundles: Bundle[], stats: InventoryStats, aiSummary: string }> = ({ bundles, stats, aiSummary }) => {
  const chartData = useMemo(() => [
    { name: 'Pátio', count: stats.inYard, color: '#3B82F6' },
    { name: 'Carga', count: stats.loading, color: '#F59E0B' },
    { name: 'Enviado', count: stats.shipped, color: '#10B981' },
  ], [stats]);

  return (
    <div className="space-y-6 pb-24">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Total Fardos', value: stats.total, icon: 'fa-cubes', color: 'text-zinc-400' },
          { label: 'No Pátio', value: stats.inYard, icon: 'fa-warehouse', color: 'text-blue-400' },
          { label: 'Carregando', value: stats.loading, icon: 'fa-truck-ramp-box', color: 'text-amber-400' },
          { label: 'Expedido', value: stats.shipped, icon: 'fa-truck-fast', color: 'text-emerald-400' },
        ].map((s, idx) => (
          <div key={idx} className="bg-zinc-900 p-4 rounded-2xl border border-zinc-800">
            <div className="flex justify-between items-start mb-1">
              <span className="text-[9px] uppercase font-bold text-zinc-500">{s.label}</span>
              <i className={`fa-solid ${s.icon} ${s.color} text-xs`}></i>
            </div>
            <p className="text-xl font-bold">{s.value}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-zinc-900 p-6 rounded-2xl border border-zinc-800 h-64">
          <h3 className="text-xs font-bold uppercase mb-4 text-zinc-400">Fluxo de Expedição</h3>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData}>
              <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#71717a', fontSize: 10}} />
              <Tooltip cursor={{fill: 'transparent'}} contentStyle={{backgroundColor: '#000', border: 'none', borderRadius: '8px'}} />
              <Bar dataKey="count" radius={[4, 4, 0, 0]} barSize={30}>
                {chartData.map((entry, index) => <Cell key={index} fill={entry.color} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-gradient-to-br from-amber-500/10 to-zinc-900 p-6 rounded-2xl border border-amber-500/20">
          <div className="flex items-center space-x-2 mb-3">
             <i className="fa-solid fa-brain text-amber-500 text-xs"></i>
             <h3 className="text-xs font-bold uppercase text-amber-500">Inteligência de Pátio</h3>
          </div>
          <p className="text-xs leading-relaxed text-zinc-300 font-medium">
            {aiSummary || "Sincronizando dados com a nuvem..."}
          </p>
        </div>
      </div>

      <div className="bg-zinc-900 rounded-2xl border border-zinc-800 overflow-hidden shadow-2xl">
        <div className="p-4 border-b border-zinc-800 bg-zinc-900/50 flex justify-between items-center">
          <h3 className="text-xs font-bold uppercase text-zinc-400">Log de Coleta em Tempo Real</h3>
          <div className="flex space-x-1">
             <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse"></div>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="text-zinc-500 bg-zinc-950 uppercase font-bold">
              <tr>
                <th className="px-6 py-3">ID Gerdau</th>
                <th className="px-6 py-3">Peso</th>
                <th className="px-6 py-3">Status</th>
                <th className="px-6 py-3 text-right">Captura</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800">
              {bundles.slice(0, 10).map((b) => (
                <tr key={b.id} className="hover:bg-zinc-800/40 transition-colors">
                  <td className="px-6 py-4 font-mono font-bold text-amber-500">{b.id}</td>
                  <td className="px-6 py-4 text-zinc-300">{b.weight} kg</td>
                  <td className="px-6 py-4"><StatusBadge status={b.status} /></td>
                  <td className="px-6 py-4 text-right text-zinc-500 text-[10px]">
                    {new Date(b.lastSeen).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

function AppContent() {
  const [bundles, setBundles] = useState<Bundle[]>(MOCK_BUNDLES);
  const [aiSummary, setAiSummary] = useState<string>('');
  const [isSyncing, setIsSyncing] = useState(false);
  const location = useLocation();
  const [buffer, setBuffer] = useState('');

  const stats: InventoryStats = useMemo(() => ({
    total: bundles.length,
    inYard: bundles.filter(b => b.status === BundleStatus.YARD).length,
    loading: bundles.filter(b => b.status === BundleStatus.LOADING).length,
    shipped: bundles.filter(b => b.status === BundleStatus.SHIPPED).length,
  }), [bundles]);

  useEffect(() => {
    analyzeInventory(bundles).then(setAiSummary);
  }, [bundles.length]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter') {
        if (buffer.length > 5) {
          handleNewScan({ id: buffer, material: 'Scanner Externo', weight: 0 });
          setBuffer('');
        }
      } else if (e.key.length === 1) {
        setBuffer(prev => prev + e.key);
      }
      setTimeout(() => setBuffer(''), 3000);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [buffer]);

  const handleNewScan = (data: any) => {
    setIsSyncing(true);
    const newBundle: Bundle = {
      id: data.id,
      epc: data.epc || 'N/A',
      weight: data.weight || 0,
      material: data.material || 'Perfil Gerdau',
      profile: data.material,
      standard: data.standard,
      length: data.length || '12m',
      status: BundleStatus.YARD,
      lastSeen: new Date().toISOString()
    };

    setBundles(prev => {
      const exists = prev.find(b => b.id === data.id);
      if (exists) return prev.map(b => b.id === data.id ? { ...b, lastSeen: new Date().toISOString() } : b);
      return [newBundle, ...prev];
    });
    
    setTimeout(() => setIsSyncing(false), 800);
  };

  return (
    <div className="min-h-screen max-w-lg mx-auto px-4 pt-6 pb-24 relative overflow-x-hidden">
      {isSyncing && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 bg-amber-500 text-black px-6 py-2 rounded-full text-[10px] font-black shadow-2xl flex items-center space-x-2 animate-in zoom-in-50">
          <i className="fa-solid fa-cloud-upload animate-bounce"></i>
          <span>ENVIANDO PARA O ERP GERDAU...</span>
        </div>
      )}

      <nav className="flex items-center justify-between mb-8">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-amber-500 rounded-2xl flex items-center justify-center shadow-xl shadow-amber-500/20">
            <i className="fa-solid fa-industry text-black text-xl"></i>
          </div>
          <div>
            <h1 className="text-lg font-black tracking-tighter text-white">GERDAU <span className="text-amber-500">UHF</span></h1>
            <p className="text-[8px] text-zinc-500 font-black uppercase tracking-[0.2em]">Coletor Visão + RFID</p>
          </div>
        </div>
        <div className="flex items-center space-x-2">
           <div className="bg-emerald-500/10 px-2 py-1 rounded-lg border border-emerald-500/20 flex items-center space-x-1">
              <div className="w-1 h-1 bg-emerald-500 rounded-full"></div>
              <span className="text-[9px] font-bold text-emerald-500 uppercase">ONLINE</span>
           </div>
        </div>
      </nav>

      <main>
        <Routes>
          <Route path="/" element={<Dashboard bundles={bundles} stats={stats} aiSummary={aiSummary} />} />
          <Route path="/scanner" element={<ScannerView onTagsFound={handleNewScan} />} />
          <Route path="/inventory" element={<div className="p-10 text-center text-zinc-600 italic">Pesquisa de fardos em breve.</div>} />
        </Routes>
      </main>

      <div className="fixed bottom-6 left-4 right-4 z-40">
        <div className="bg-zinc-900/90 backdrop-blur-2xl border border-zinc-800 rounded-[2.5rem] p-2 flex items-center justify-between shadow-2xl">
          <Link to="/" className={`flex flex-col items-center p-3 rounded-2xl flex-1 transition-all ${location.pathname === '/' ? 'text-amber-500 bg-amber-500/5' : 'text-zinc-500'}`}>
            <i className="fa-solid fa-gauge-high text-lg"></i>
            <span className="text-[8px] font-black uppercase mt-1 tracking-widest">Painel</span>
          </Link>
          
          <Link to="/scanner" className="relative -top-8">
            <div className={`w-16 h-16 rounded-full flex items-center justify-center shadow-2xl transition-all border-4 border-zinc-950 ${location.pathname === '/scanner' ? 'bg-amber-500 text-black scale-110' : 'bg-zinc-800 text-zinc-400'}`}>
              <i className="fa-solid fa-expand text-2xl"></i>
            </div>
          </Link>

          <Link to="/inventory" className={`flex flex-col items-center p-3 rounded-2xl flex-1 transition-all ${location.pathname === '/inventory' ? 'text-amber-500 bg-amber-500/5' : 'text-zinc-500'}`}>
            <i className="fa-solid fa-list-ul text-lg"></i>
            <span className="text-[8px] font-black uppercase mt-1 tracking-widest">Estoque</span>
          </Link>
        </div>
      </div>
    </div>
  );
}

const App: React.FC = () => (
  <Router>
    <AppContent />
  </Router>
);

export default App;
