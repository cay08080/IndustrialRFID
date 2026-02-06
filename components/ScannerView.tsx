
import React, { useState, useEffect, useRef } from 'react';
import { identifyTagFromImage } from '../services/geminiService';

interface ScannerViewProps {
  onTagsFound: (bundleData: any) => void;
}

const ScannerView: React.FC<ScannerViewProps> = ({ onTagsFound }) => {
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [lastScan, setLastScan] = useState<any>(null);
  const [autoScanEnabled, setAutoScanEnabled] = useState(true);
  const [showSuccessFlash, setShowSuccessFlash] = useState(false);
  
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const lastProcessedTime = useRef<number>(0);

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { 
          facingMode: 'environment', 
          width: { ideal: 1920 },
          height: { ideal: 1080 }
        } 
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        setIsCameraActive(true);
      }
    } catch (err) {
      alert("Erro ao acessar câmera industrial. Verifique as permissões.");
    }
  };

  useEffect(() => {
    let frameId: number;
    const processLoop = async () => {
      if (isCameraActive && autoScanEnabled && !isProcessing) {
        const now = Date.now();
        if (now - lastProcessedTime.current > 3000) {
          lastProcessedTime.current = now;
          await captureAndScan(true);
        }
      }
      frameId = requestAnimationFrame(processLoop);
    };
    if (isCameraActive) frameId = requestAnimationFrame(processLoop);
    return () => cancelAnimationFrame(frameId);
  }, [isCameraActive, autoScanEnabled, isProcessing]);

  const captureAndScan = async (isAuto = false) => {
    if (!videoRef.current || !canvasRef.current || isProcessing) return;

    setIsProcessing(true);
    const context = canvasRef.current.getContext('2d');
    if (context) {
      canvasRef.current.width = videoRef.current.videoWidth;
      canvasRef.current.height = videoRef.current.videoHeight;
      context.drawImage(videoRef.current, 0, 0);
      
      const base64Image = canvasRef.current.toDataURL('image/jpeg', 0.8).split(',')[1];
      
      const result = await identifyTagFromImage(base64Image);
      if (result && result.found) {
        setLastScan(result);
        onTagsFound(result);
        setShowSuccessFlash(true);
        setTimeout(() => setShowSuccessFlash(false), 500);
        if ('vibrate' in navigator) navigator.vibrate([100, 50, 100]);
      }
    }
    setIsProcessing(false);
  };

  const stopCamera = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach(track => track.stop());
      setIsCameraActive(false);
    }
  };

  return (
    <div className="flex flex-col h-full space-y-4 pb-24 animate-in fade-in">
      <div className={`relative flex-1 bg-zinc-950 rounded-[2.5rem] overflow-hidden border-2 transition-colors duration-300 shadow-2xl min-h-[450px] ${showSuccessFlash ? 'border-emerald-500 shadow-emerald-500/20' : 'border-zinc-800'}`}>
        {!isCameraActive ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center space-y-6 p-10 text-center">
            <div className="w-24 h-24 bg-amber-500/10 rounded-3xl flex items-center justify-center border border-amber-500/20 rotate-6">
              <i className="fa-solid fa-tag text-4xl text-amber-500"></i>
            </div>
            <div className="space-y-2">
              <h3 className="text-white font-black text-2xl tracking-tighter">LEITOR GERDAU</h3>
              <p className="text-zinc-500 text-xs px-6 font-medium leading-relaxed">
                Aponte para a etiqueta amarela Gerdau. O sistema identificará ID, Perfil e Peso automaticamente.
              </p>
            </div>
            <button 
              onClick={startCamera}
              className="w-full py-5 bg-amber-500 text-black font-black rounded-2xl shadow-xl shadow-amber-500/20 active:scale-95 transition-all"
            >
              INICIAR COLETA
            </button>
          </div>
        ) : (
          <>
            <video ref={videoRef} autoPlay playsInline className="w-full h-full object-cover contrast-125" />
            
            <div className="absolute inset-0 pointer-events-none">
              {/* Mira Etiqueta Gerdau */}
              <div className="absolute inset-0 flex items-center justify-center">
                <div className={`w-[280px] h-[450px] border-2 rounded-[2rem] relative transition-all duration-300 ${isProcessing ? 'border-amber-500 scale-105' : 'border-white/30'}`}>
                  {/* Cantos Reforçados */}
                  <div className="absolute -top-1 -left-1 w-12 h-12 border-t-8 border-l-8 border-amber-500 rounded-tl-3xl"></div>
                  <div className="absolute -top-1 -right-1 w-12 h-12 border-t-8 border-r-8 border-amber-500 rounded-tr-3xl"></div>
                  <div className="absolute -bottom-1 -left-1 w-12 h-12 border-b-8 border-l-8 border-amber-500 rounded-bl-3xl"></div>
                  <div className="absolute -bottom-1 -right-1 w-12 h-12 border-b-8 border-r-8 border-amber-500 rounded-br-3xl"></div>
                  
                  {isProcessing && (
                    <div className="absolute inset-0 flex items-center justify-center bg-black/20 backdrop-blur-[2px]">
                       <div className="bg-amber-500 text-black px-4 py-1.5 rounded-full text-[10px] font-black tracking-widest animate-pulse">
                         PROCESSANDO GERDAU...
                       </div>
                    </div>
                  )}

                  <div className="absolute top-1/2 left-0 right-0 h-0.5 bg-amber-500/30 animate-[scan_2s_infinite]"></div>
                </div>
              </div>

              {/* Status HUD */}
              <div className="absolute bottom-10 left-0 right-0 px-10">
                <div className="bg-zinc-900/90 backdrop-blur-xl p-4 rounded-3xl border border-white/10 flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="w-2 h-2 bg-emerald-500 rounded-full animate-ping"></div>
                    <span className="text-[10px] font-black text-white uppercase tracking-widest">IA Gerdau Online</span>
                  </div>
                  <span className="text-[9px] font-bold text-zinc-500">1920x1080px</span>
                </div>
              </div>
            </div>

            <button 
              onClick={stopCamera} 
              className="absolute top-8 right-8 w-12 h-12 bg-black/60 backdrop-blur-md rounded-2xl flex items-center justify-center text-white border border-white/10 active:scale-90"
            >
              <i className="fa-solid fa-xmark"></i>
            </button>
          </>
        )}
        <canvas ref={canvasRef} className="hidden" />
      </div>

      {/* Painel de Resultados Gerdau */}
      <div className="bg-zinc-900 p-6 rounded-[2.5rem] border border-zinc-800 shadow-2xl">
        {lastScan ? (
          <div className="space-y-4 animate-in slide-in-from-bottom-4 duration-300">
             <div className="flex justify-between items-center">
               <h4 className="text-[10px] font-black text-amber-500 uppercase tracking-[0.2em]">Material Identificado</h4>
               <div className="bg-emerald-500/20 text-emerald-400 text-[8px] px-2 py-0.5 rounded-full font-black">VALIDADO</div>
             </div>
             
             <div className="grid grid-cols-2 gap-4">
               <div className="bg-zinc-950 p-4 rounded-2xl border border-zinc-800 space-y-1">
                 <p className="text-[9px] text-zinc-500 font-bold uppercase">ID Gerdau</p>
                 <p className="text-sm font-mono font-bold text-white">{lastScan.id}</p>
               </div>
               <div className="bg-zinc-950 p-4 rounded-2xl border border-zinc-800 space-y-1">
                 <p className="text-[9px] text-zinc-500 font-bold uppercase">Peso (Líquido)</p>
                 <p className="text-sm font-bold text-white">{lastScan.weight} kg</p>
               </div>
               <div className="bg-zinc-950 p-4 rounded-2xl border border-zinc-800 space-y-1 col-span-2">
                 <p className="text-[9px] text-zinc-500 font-bold uppercase">Perfil / Norma</p>
                 <p className="text-sm font-bold text-white">{lastScan.material} | {lastScan.standard}</p>
               </div>
             </div>
          </div>
        ) : (
          <div className="py-8 flex flex-col items-center justify-center space-y-3 opacity-30">
            <i className="fa-solid fa-hand-pointer text-2xl text-zinc-600"></i>
            <p className="text-zinc-500 text-[10px] font-black uppercase tracking-widest text-center">
              Posicione a etiqueta amarela<br/>dentro da moldura central
            </p>
          </div>
        )}
      </div>

      <style>{`
        @keyframes scan {
          0% { top: 10%; opacity: 0; }
          50% { opacity: 1; }
          100% { top: 90%; opacity: 0; }
        }
      `}</style>
    </div>
  );
};

export default ScannerView;
