
import React, { useState, useEffect, useRef } from 'react';
import { RealmData, GestureState, GestureType, Scenario } from '../types';
import { generateInitialScenario, generateNextScenario } from '../services/aiService';
import { audioService } from '../services/audioService';
import { motion, AnimatePresence } from 'framer-motion';
import { clsx } from 'clsx';

interface RealmViewProps {
  realm: RealmData;
  gestureState: GestureState;
  integrity: number;
  onIntegrityChange: (newIntegrity: number) => void;
  onRestart: () => void;
}

const AshParticles = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    let animationFrameId: number;
    let particles: Array<{x: number, y: number, speed: number, size: number, color: string, alpha: number, swayOffset: number}> = [];
    
    const resize = () => {
      if (!canvas) return;
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', resize);
    resize();
    
    const createParticle = (y?: number) => ({
       x: Math.random() * canvas.width,
       y: y ?? canvas.height + Math.random() * 20,
       speed: 3.5 + Math.random() * 5.5, // Faster falling ash
       size: 2 + Math.random() * 4,
       color: Math.random() > 0.6 ? '255, 69, 0' : '255, 160, 0', 
       alpha: 0.6 + Math.random() * 0.4,
       swayOffset: Math.random() * 100
    });
    
    for(let i=0; i<200; i++) {
        particles.push(createParticle(Math.random() * canvas.height));
    }
    
    const render = () => {
        if (!ctx || !canvas) return;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        particles.forEach((p, i) => {
            if (!p) return;
            p.y -= p.speed;
            p.x += Math.sin((p.y + p.swayOffset) * 0.01) * 0.5;
            p.alpha -= 0.004;

            if (p.y < -10 || p.alpha <= 0) {
                particles[i] = createParticle();
            }
            
            const currentP = particles[i];
            if (currentP) {
                ctx.fillStyle = `rgba(${currentP.color}, ${currentP.alpha})`;
                ctx.fillRect(currentP.x, currentP.y, currentP.size, currentP.size);
            }
        });
        
        animationFrameId = requestAnimationFrame(render);
    };
    
    render();
    
    return () => {
        window.removeEventListener('resize', resize);
        cancelAnimationFrame(animationFrameId);
    };
  }, []);

  return <canvas ref={canvasRef} className="absolute inset-0 pointer-events-none z-20 mix-blend-screen" />;
};

const BloomParticles = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    let animationFrameId: number;
    let particles: Array<{
      x: number, 
      y: number, 
      speedY: number, 
      swayOffset: number,
      size: number, 
      color: string, 
      alpha: number
    }> = [];
    
    const resize = () => {
      if (!canvas) return;
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', resize);
    resize();
    
    const createParticle = (y?: number) => {
        const colors = ['255, 255, 255', '255, 215, 0', '144, 238, 144', '255, 182, 193']; 
        return {
            x: Math.random() * canvas.width,
            y: y ?? canvas.height + Math.random() * 20,
            speedY: 0.5 + Math.random() * 1.5,
            swayOffset: Math.random() * Math.PI * 2,
            size: 2 + Math.random() * 6,
            color: colors[Math.floor(Math.random() * colors.length)],
            alpha: 0.2 + Math.random() * 0.6
        };
    };
    
    for(let i=0; i<150; i++) {
        particles.push(createParticle(Math.random() * canvas.height));
    }
    
    const render = () => {
        if (!ctx || !canvas) return;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        particles.forEach((p, i) => {
            if (!p) return;
            p.y -= p.speedY; 
            p.x += Math.sin(p.swayOffset + (Date.now() * 0.001)) * 0.5;
            p.alpha -= 0.002;

            if (p.y < -20 || p.alpha <= 0) {
                particles[i] = createParticle(canvas.height + 20);
            }
            
            const currentP = particles[i];
            if (currentP) {
                ctx.beginPath();
                ctx.fillStyle = `rgba(${currentP.color}, ${currentP.alpha})`;
                ctx.arc(currentP.x, currentP.y, currentP.size, 0, Math.PI * 2);
                ctx.fill();
            }
        });
        
        animationFrameId = requestAnimationFrame(render);
    };
    
    render();
    
    return () => {
        window.removeEventListener('resize', resize);
        cancelAnimationFrame(animationFrameId);
    };
  }, []);

  return <canvas ref={canvasRef} className="absolute inset-0 pointer-events-none z-20 mix-blend-plus-lighter" />;
};

export const RealmView: React.FC<RealmViewProps> = ({ realm, gestureState, integrity, onIntegrityChange, onRestart }) => {
  const [currentScenario, setCurrentScenario] = useState<Scenario | null>(null);
  const [loading, setLoading] = useState(true);
  const [hoveredOptionId, setHoveredOptionId] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  
  const [outcomeMessage, setOutcomeMessage] = useState<string | null>(null);
  const [lastChange, setLastChange] = useState<number>(0);
  
  const [timeLeft, setTimeLeft] = useState(100);
  const [isTimedOut, setIsTimedOut] = useState(false);

  useEffect(() => {
    if (integrity <= 0) {
       audioService.playTheme('FAILURE');
    } else if (integrity >= 100) {
       audioService.playTheme('SUCCESS');
    }
  }, [integrity]);

  useEffect(() => {
    const loadStart = async () => {
      try {
        const scenario = await generateInitialScenario(realm.name);
        setCurrentScenario(scenario);
        setLoading(false);
        setTimeLeft(100);
      } catch (e) {
        console.error(e);
      }
    };
    loadStart();
  }, [realm.name]);

  useEffect(() => {
    if (loading || outcomeMessage || integrity <= 0 || integrity >= 100 || !currentScenario) return;

    const duration = 30000; 
    const intervalTime = 100;
    const step = 100 / (duration / intervalTime);

    const timerId = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 0) {
          clearInterval(timerId);
          setIsTimedOut(true);
          return 0;
        }
        if (prev < 25 && Math.random() > 0.8) {
             audioService.playWarning();
        }
        return prev - step;
      });
    }, intervalTime);

    return () => clearInterval(timerId);
  }, [loading, outcomeMessage, integrity, currentScenario]);

  useEffect(() => {
    if (isTimedOut && currentScenario && !outcomeMessage) {
       const worstOption = [...currentScenario.options].sort((a, b) => a.integrityChange - b.integrityChange)[0];
       handleSelect(worstOption.id);
       setIsTimedOut(false);
       audioService.playTheme('FAILURE'); 
    }
  }, [isTimedOut, currentScenario, outcomeMessage]);

  useEffect(() => {
    if (!gestureState.isDetected) {
        setHoveredOptionId(null);
        setProgress(0);
        return;
    }

    const { x, y } = gestureState.position;
    const elements = document.elementsFromPoint(x * window.innerWidth, y * window.innerHeight);

    if (integrity <= 0 || integrity >= 100) {
       const btn = elements.find(el => el.hasAttribute('data-reboot-btn'));
       if (btn) {
         setHoveredOptionId('REBOOT');
         if (hoveredOptionId !== 'REBOOT') audioService.playHover();
       } else {
         setHoveredOptionId(null);
         setProgress(0);
       }
       return;
    }

    if (loading || outcomeMessage) return;

    const optionElement = elements.find(el => el.hasAttribute('data-option-id'));
    if (optionElement) {
      const id = optionElement.getAttribute('data-option-id');
      if (id !== hoveredOptionId) {
          setHoveredOptionId(id);
          setProgress(0);
          audioService.playHover();
      }
    } else {
      setHoveredOptionId(null);
      setProgress(0);
    }
  }, [gestureState.position, gestureState.isDetected, loading, outcomeMessage, integrity, hoveredOptionId]);

  useEffect(() => {
    if (!hoveredOptionId) return;
    const isGameOver = integrity <= 0 || integrity >= 100;
    if (!isGameOver && (loading || outcomeMessage)) return;

    let interval: number;
    const isReboot = hoveredOptionId === 'REBOOT';
    
    // Slowed down selection: ~2s for options (0.8), ~2.6s for reboot (0.6)
    const DWELL_INCREMENT = isReboot ? 0.6 : 0.8; 

    if (gestureState.type === GestureType.THUMBS_UP) {
      handleSelect(hoveredOptionId);
    } else {
      interval = window.setInterval(() => {
        setProgress((prev) => {
          if (prev >= 100) {
            handleSelect(hoveredOptionId);
            return 100;
          }
          return prev + DWELL_INCREMENT; 
        });
      }, 16);
    }

    return () => clearInterval(interval);
  }, [hoveredOptionId, gestureState.type, loading, outcomeMessage, integrity]);

  const handleSelect = async (id: string) => {
    if (id === 'REBOOT') {
        audioService.playSelect();
        onRestart();
        return;
    }

    if (!currentScenario) return;
    
    const option = currentScenario.options.find(opt => opt.id === id);
    if (!option) return;

    audioService.playSelect(); 
    setHoveredOptionId(null);
    setProgress(0);
    
    const newIntegrity = Math.max(0, Math.min(100, integrity + option.integrityChange));
    const effectiveChange = newIntegrity - integrity;

    setLastChange(effectiveChange);
    setOutcomeMessage(isTimedOut ? "DECISION FORCED. SYSTEM COMPROMISED." : option.narrativeOutcome);
    
    onIntegrityChange(newIntegrity);

    if (newIntegrity <= 0 || newIntegrity >= 100) return;

    try {
      const waitTime = new Promise(r => setTimeout(r, 50));
      const scenarioPromise = generateNextScenario(realm.name, currentScenario.text, option.text);
      const [_, nextScenario] = await Promise.all([waitTime, scenarioPromise]);
      
      setCurrentScenario(nextScenario);
      setOutcomeMessage(null);
      setTimeLeft(100); 
    } catch (e) {
      console.error(e);
      setOutcomeMessage(null);
    }
  };

  if (integrity <= 0) {
    return (
      <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-black/80 overflow-hidden pointer-events-auto select-none p-4">
        <AshParticles />
        <svg className="absolute w-0 h-0"><defs><filter id="fire-effect" x="-50%" y="-50%" width="200%" height="200%"><feTurbulence type="fractalNoise" baseFrequency="0.01 0.05" numOctaves="4" seed="5"><animate attributeName="baseFrequency" dur="2s" values="0.01 0.05; 0.01 0.1; 0.01 0.05" repeatCount="indefinite" /></feTurbulence><feDisplacementMap in="SourceGraphic" scale="20" xChannelSelector="R" yChannelSelector="G" /></filter></defs></svg>
        <div className="absolute inset-0 bg-gradient-to-t from-red-900/40 via-black/80 to-black/80 opacity-90"></div>
        <div className="relative z-30 text-center space-y-8 flex flex-col items-center max-w-full">
            <div className="relative inline-block p-4 scale-75 md:scale-100">
                <h1 className="relative z-20 text-5xl md:text-8xl font-black font-['Orbitron'] tracking-[0.2em] uppercase text-gray-950 drop-shadow-[0_4px_0_rgba(100,0,0,1)]">SYSTEM<br/>FAILED</h1>
                <h1 className="absolute inset-0 z-20 text-5xl md:text-8xl font-black font-['Orbitron'] tracking-[0.2em] uppercase text-transparent bg-clip-text bg-gradient-to-t from-yellow-300 via-red-600 to-gray-900 mix-blend-overlay p-4">SYSTEM<br/>FAILED</h1>
                <h1 className="absolute inset-0 z-10 text-5xl md:text-8xl font-black font-['Orbitron'] tracking-[0.2em] uppercase text-red-500/80 p-4" style={{ filter: 'url(#fire-effect)', transform: 'translateY(-5px) scale(1.02)' }}>SYSTEM<br/>FAILED</h1>
            </div>
            <p className="text-red-500 font-mono text-lg md:text-2xl tracking-[0.4em] uppercase animate-pulse drop-shadow-[0_0_15px_red] font-bold">PLANETARY STABILITY LOST</p>
            <div data-reboot-btn onClick={onRestart} className={clsx("mt-4 relative group cursor-pointer px-8 py-4 border-2 border-red-500 bg-red-950/20 backdrop-blur-xl overflow-hidden transition-all duration-700", hoveredOptionId === 'REBOOT' ? "scale-105 shadow-[0_0_60px_red]" : "opacity-80 hover:opacity-100")}>
              <span className="relative z-10 text-lg md:text-2xl font-['Orbitron'] text-red-100 font-black tracking-[0.3em] uppercase">HARD REBOOT</span>
              {hoveredOptionId === 'REBOOT' && (<div className="absolute inset-0 bg-red-600 transition-all duration-100 ease-linear origin-left mix-blend-overlay" style={{ width: `${progress}%` }}></div>)}
            </div>
        </div>
      </div>
    );
  }

  if (integrity >= 100) {
    return (
      <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-black/80 overflow-hidden pointer-events-auto select-none p-4">
        <BloomParticles />
        <div className="absolute inset-0 bg-gradient-to-t from-emerald-900/40 via-green-950/20 to-black/80 opacity-90"></div>
        <div className="relative z-30 text-center space-y-8 flex flex-col items-center max-w-full">
            <div className="relative inline-block p-4 scale-75 md:scale-100">
                <h1 className="relative z-20 text-5xl md:text-8xl font-black font-['Orbitron'] tracking-[0.2em] uppercase text-emerald-100 drop-shadow-[0_0_25px_rgba(52,211,153,0.8)]">SYSTEM<br/>RESTORED</h1>
                <h1 className="absolute inset-0 z-10 text-5xl md:text-8xl font-black font-['Orbitron'] tracking-[0.2em] uppercase text-transparent bg-clip-text bg-gradient-to-t from-green-300 via-emerald-500 to-teal-900 mix-blend-overlay p-4">SYSTEM<br/>RESTORED</h1>
            </div>
            <p className="text-emerald-400 font-mono text-lg md:text-2xl tracking-[0.4em] uppercase animate-pulse drop-shadow-[0_0_15px_emerald] font-bold">BIOSPHERE STABILIZED</p>
            <div data-reboot-btn onClick={onRestart} className={clsx("mt-4 relative group cursor-pointer px-8 py-4 border-2 border-emerald-500 bg-emerald-950/20 backdrop-blur-xl overflow-hidden transition-all duration-700", hoveredOptionId === 'REBOOT' ? "scale-105 shadow-[0_0_60px_emerald]" : "opacity-80 hover:opacity-100")}>
              <span className="relative z-10 text-lg md:text-2xl font-['Orbitron'] text-emerald-100 font-black tracking-[0.3em] uppercase">NEW SIMULATION</span>
              {hoveredOptionId === 'REBOOT' && (<div className="absolute inset-0 bg-emerald-600 transition-all duration-100 ease-linear origin-left mix-blend-overlay" style={{ width: `${progress}%` }}></div>)}
            </div>
        </div>
      </div>
    );
  }

  return (
    <div className="absolute inset-0 z-30 flex flex-col items-center justify-start pt-20 md:pt-24 pb-4 px-2 md:px-6 text-white h-full overflow-hidden">
      <div className="flex-none w-full max-w-xl mb-2 md:mb-4 relative h-1.5 bg-gray-800 rounded-full overflow-hidden backdrop-blur-sm border border-gray-700">
        <div className={clsx("absolute top-0 left-0 h-full transition-all duration-1000 ease-out shadow-[0_0_10px_currentColor]", integrity > 60 ? "bg-emerald-400 text-emerald-400" : integrity > 30 ? "bg-yellow-400 text-yellow-400" : "bg-red-500 text-red-500")} style={{ width: `${integrity}%` }} />
         <div className={clsx("absolute top-0 h-full transition-all duration-300", lastChange < 0 ? "bg-red-500 animate-pulse" : "bg-white")} style={{ left: `${Math.min(integrity, integrity - lastChange)}%`, width: `${Math.abs(lastChange)}%`, opacity: outcomeMessage ? 1 : 0 }} />
      </div>

      <div className="flex-1 w-full max-w-6xl relative min-h-0 flex flex-col">
        <AnimatePresence mode="wait">
          {loading && !outcomeMessage ? (
             <motion.div key="loader" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} className="text-center w-full mt-12">
               <div className="inline-block w-12 h-12 border-t-2 border-cyan-400 border-r-2 border-r-transparent rounded-full animate-spin mb-4"></div>
               <p className="font-mono text-cyan-400 animate-pulse uppercase tracking-[0.3em] text-sm font-bold">Syncing Decision Matrix...</p>
             </motion.div>
          ) : outcomeMessage ? (
             <motion.div 
               key="outcome"
               initial={{ opacity: 0, scale: 1.05 }} 
               animate={{ opacity: 1, scale: 1 }} 
               exit={{ opacity: 0, scale: 0.9 }}
               transition={{ duration: 0.2 }}
               className="absolute inset-0 z-50 flex items-center justify-center bg-black/10 backdrop-blur-sm px-4"
             >
                <div className={clsx(
                    "relative max-w-3xl w-full p-0.5 border-y-[4px] bg-black/40 backdrop-blur-xl flex flex-col items-center text-center overflow-hidden shadow-2xl",
                    lastChange < 0 ? "border-red-600" : "border-emerald-500"
                )}>
                    <div className={clsx(
                        "w-full py-4 font-['Orbitron'] font-black text-xl md:text-3xl tracking-[0.3em] uppercase mb-4",
                        lastChange < 0 ? "bg-red-950/60 text-red-500 animate-pulse" : "bg-emerald-950/60 text-emerald-400"
                    )}>
                        {lastChange < 0 ? "CRITICAL FRACTURE" : "INTEGRITY BOOST"}
                    </div>
                    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="px-6 md:px-10 pb-8">
                         <p className={clsx("text-xl md:text-4xl font-['Rajdhani'] font-black leading-tight italic", lastChange < 0 ? "text-red-100" : "text-emerald-100")}>"{outcomeMessage}"</p>
                         <div className={clsx("mt-8 inline-block px-6 py-2 border font-mono text-xl md:text-2xl tracking-widest font-black uppercase", lastChange < 0 ? "border-red-500 text-red-500 shadow-[0_0_15px_red]" : "border-emerald-500 text-emerald-500 shadow-[0_0_15px_emerald]")}>DELTA {lastChange > 0 ? '+' : ''}{lastChange}%</div>
                    </motion.div>
                    <div className="w-full bg-transparent border-t border-gray-700 p-3 font-mono text-[8px] md:text-[10px] text-cyan-400/80 flex justify-center items-center gap-2">
                        <span className="animate-pulse tracking-[0.3em] font-bold">CALCULATING NEXT TIPPING POINT...</span>
                        <div className="w-8 h-1 bg-cyan-800/50 relative overflow-hidden"><div className="absolute inset-0 bg-cyan-400 animate-slide-right"></div></div>
                    </div>
                </div>
             </motion.div>
          ) : currentScenario ? (
             <motion.div key="scenario" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }} className="w-full h-full flex flex-col gap-2 md:gap-4">
                <div className="flex-none w-full h-1 bg-gray-700 relative overflow-hidden">
                    <div 
                        className={clsx("h-full transition-all duration-100 ease-linear", timeLeft < 30 ? "bg-red-600 shadow-[0_0_15px_red]" : "bg-cyan-500 shadow-[0_0_10px_cyan]")} 
                        style={{ width: `${timeLeft}%` }}
                    />
                </div>
                <div className="flex-none bg-black/60 border-y border-cyan-500/30 py-3 md:py-6 px-4 md:px-12 text-center backdrop-blur-lg relative shadow-xl">
                  <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-black border border-cyan-500/50 px-3 py-0.5 text-[8px] font-mono text-cyan-300 tracking-[0.3em] font-bold uppercase">
                      {timeLeft < 30 ? <span className="text-red-500 animate-pulse">CRITICAL DECISION REQUIRED</span> : "Incident Log #9912"}
                  </div>
                  <p className="font-['Rajdhani'] text-lg md:text-2xl lg:text-3xl leading-snug text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.8)] font-bold italic">
                    {currentScenario.text}
                  </p>
                </div>
                <div className="flex-1 w-full grid grid-cols-1 grid-rows-4 md:grid-cols-2 md:grid-rows-2 gap-2 md:gap-4 min-h-0">
                  {currentScenario.options.map((opt, idx) => {
                    const isHovered = hoveredOptionId === opt.id;
                    const letters = ['A', 'B', 'C', 'D'];
                    return (
                      <div
                        key={opt.id}
                        data-option-id={opt.id}
                        onClick={() => handleSelect(opt.id)}
                        className={clsx(
                          "relative p-3 md:p-5 border transition-all duration-200 cursor-pointer h-full flex items-center bg-gray-800/50 backdrop-blur-md group",
                          isHovered 
                            ? "border-cyan-300 bg-cyan-900/30 scale-[1.02] z-10 shadow-[0_0_30px_rgba(0,255,255,0.25)]" 
                            : "border-gray-700/60 opacity-90 hover:opacity-100"
                        )}
                      >
                        <div className={clsx("mr-3 md:mr-5 text-xl md:text-4xl font-black font-['Orbitron'] transition-colors duration-200", isHovered ? "text-cyan-300" : "text-gray-300")}>{letters[idx]}</div>
                        <p className={clsx("font-['Rajdhani'] font-bold text-base md:text-xl leading-tight uppercase tracking-wide transition-all duration-200", isHovered ? "text-white" : "text-gray-200")}>{opt.text}</p>
                        {isHovered && (<div className="absolute bottom-0 left-0 h-1 bg-cyan-400 transition-all duration-75 ease-linear shadow-[0_0_10px_cyan]" style={{ width: `${progress}%` }} />)}
                      </div>
                    );
                  })}
                </div>
             </motion.div>
          ) : null}
        </AnimatePresence>
      </div>
    </div>
  );
};
