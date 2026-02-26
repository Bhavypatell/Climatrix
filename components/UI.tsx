
import React, { useState, useEffect } from 'react';
import { GestureState, GestureType, GamePhase } from '../types';
import { audioService } from '../services/audioService';
import { clsx } from 'clsx';

interface UIProps {
  gestureState: GestureState;
  gamePhase: GamePhase;
  onRestart: () => void;
}

export const UI: React.FC<UIProps> = ({ gestureState, gamePhase, onRestart }) => {
  const { isDetected, type, position } = gestureState;

  const [isResetHovered, setIsResetHovered] = useState(false);
  const [resetProgress, setResetProgress] = useState(0);

  const isHidden = gamePhase === 'INTRO' || gamePhase === 'TRANSITION';
  const showHUD = gamePhase !== 'START_SCREEN';
  const showAbortButton = showHUD && gamePhase !== 'SELECTION';

  useEffect(() => {
    if (isHidden || !showAbortButton || !isDetected) {
      setIsResetHovered(false);
      setResetProgress(0);
      return;
    }

    const { x, y } = position;
    const elements = document.elementsFromPoint(x * window.innerWidth, y * window.innerHeight);
    const button = elements.find(el => el.hasAttribute('data-reset-btn'));
    
    if (button) {
      if (!isResetHovered) audioService.playWarning(); 
      setIsResetHovered(true);
    } else {
      setIsResetHovered(false);
      setResetProgress(0);
    }
  }, [position, isDetected, showAbortButton, isHidden, isResetHovered]);

  useEffect(() => {
    if (isHidden || !isResetHovered) return;

    let interval: number;
    // Slowed down Abort: ~1.6s selection time (1.0 increment per 16ms)
    const DWELL_INCREMENT = 1.0; 

    if (type === GestureType.THUMBS_UP) {
      onRestart();
      audioService.playSelect();
    } else {
      interval = window.setInterval(() => {
        setResetProgress((prev) => {
          if (prev >= 100) {
            onRestart();
            audioService.playSelect();
            return 100;
          }
          return prev + DWELL_INCREMENT; 
        });
      }, 16);
    }

    return () => clearInterval(interval);
  }, [isResetHovered, type, onRestart, isHidden]);

  if (isHidden) return null;

  return (
    <div className="absolute inset-0 pointer-events-none z-[60] flex flex-col justify-between p-4 md:p-8">
      <style>{`
        @keyframes glitch-subtle-ui {
          0%, 100% { 
            text-shadow: 1px 0 rgba(0, 255, 255, 0.4), -1px 0 rgba(255, 0, 0, 0.4);
            transform: translate(0);
            opacity: 1;
          }
          40% {
             text-shadow: 2px 0 rgba(0, 255, 255, 0.2), -2px 0 rgba(255, 0, 0, 0.2);
          }
          50% {
            opacity: 0.95;
          }
          96% {
            transform: skew(0deg);
            text-shadow: 1px 0 rgba(0, 255, 255, 0.4), -1px 0 rgba(255, 0, 0, 0.4);
          }
          98% {
            transform: skew(-2deg);
            text-shadow: 3px 0 rgba(0, 255, 255, 0.6), -3px 0 rgba(255, 0, 0, 0.6);
          }
        }
        .logo-glitch-ui {
          animation: glitch-subtle-ui 5s infinite;
          backface-visibility: hidden;
        }
      `}</style>
      
      {isDetected && (
        <div 
          className="absolute z-[100] transform -translate-x-1/2 -translate-y-1/2 pointer-events-none transition-all duration-150 ease-out"
          style={{ 
            left: `${gestureState.position.x * 100}%`, 
            top: `${gestureState.position.y * 100}%` 
          }}
        >
          <div className={clsx(
            "relative flex items-center justify-center transition-all duration-300",
            type === GestureType.THUMBS_UP ? "w-6 h-6" : type === GestureType.CLOSED_FIST ? "w-8 h-8" : "w-10 h-10"
          )}>
            <div className={clsx(
              "absolute inset-0 border-2 rounded-full opacity-80 transition-all duration-300",
              type === GestureType.THUMBS_UP ? "border-green-400 scale-125 bg-green-400/20" : 
              type === GestureType.CLOSED_FIST ? "border-yellow-400 scale-90 bg-yellow-400/20 border-dashed" :
              "border-cyan-400/50"
            )} />
            
            {type === GestureType.CLOSED_FIST ? (
                 <div className="text-yellow-400 scale-75">
                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M18 9h-2V7c0-1.1-.9-2-2-2h-1c-1.1 0-2 .9-2 2v2H9V7c0-1.1-.9-2-2-2H6c-1.1 0-2 .9-2 2v2h-1c-1.1 0-2 .9-2 2H.5C.2 11 0 11.2 0 11.5v4c0 3.3 2.7 6 6 6h9c3.3 0 6-2.7 6-6v-4c0-.3-.2-.5-.5-.5h-2.5V9z"/></svg>
                 </div>
            ) : (
                <div className={clsx(
                  "w-1.5 h-1.5 rounded-full shadow-[0_0_15px_white] transition-colors",
                  type === GestureType.THUMBS_UP ? "bg-green-400" : "bg-white"
                )} />
            )}

            {type === GestureType.THUMBS_UP && (
               <div className="absolute inset-0 border-4 border-green-400 rounded-full animate-ping opacity-50" />
            )}
          </div>
          
          <div className={clsx(
              "absolute top-8 left-1/2 -translate-x-1/2 text-[10px] font-mono whitespace-nowrap uppercase tracking-widest font-bold",
              type === GestureType.CLOSED_FIST ? "text-yellow-400" : "text-cyan-400"
            )}>
            {type === GestureType.THUMBS_UP ? "EXECUTING" : type === GestureType.CLOSED_FIST ? "GRIPPING" : "TRACKING"}
          </div>
        </div>
      )}

      {showHUD ? (
        <header className="flex justify-between items-start pointer-events-auto relative w-full">
          <div className="max-w-[50%]">
            <h1 className="logo-glitch-ui text-xl md:text-5xl italic font-black text-white font-['Orbitron'] tracking-widest drop-shadow-[0_0_20px_rgba(0,255,255,0.6)] border-b-2 border-cyan-400/40 pb-2 pr-12 inline-block">
              CLIMATRIX
            </h1>
            <p className="text-cyan-200 font-mono text-xs md:text-sm mt-2 tracking-[0.2em] uppercase hidden md:block">
              {gamePhase === 'SELECTION' ? 'Global Overseer' : 'Simulation Mode'}
            </p>
          </div>

          {showAbortButton && (
            <div 
                data-reset-btn
                onClick={onRestart} 
                className={clsx(
                  "absolute left-1/2 -translate-x-1/2 top-0 cursor-pointer border-x-2 border-b-2 px-6 py-3 transition-all duration-500 backdrop-blur-md overflow-hidden group min-w-[120px] text-center",
                  isResetHovered 
                    ? "border-red-500 bg-red-950/40 shadow-[0_0_30px_rgba(220,38,38,0.4)]" 
                    : "border-cyan-800/60 bg-black/60 text-cyan-400"
                )}
              >
                <span className={clsx(
                  "font-mono text-xs md:text-sm font-black tracking-[0.3em] z-10 relative transition-colors",
                  isResetHovered ? "text-red-400" : "text-cyan-400"
                )}>
                  ABORT
                </span>
                
                {isResetHovered && (
                  <div 
                    className="absolute inset-0 bg-red-500/30 transition-all duration-75 ease-linear origin-left" 
                    style={{ transform: `scaleX(${resetProgress / 100})` }} 
                  />
                )}
              </div>
          )}
          
          <div className="flex flex-col items-end gap-4 pointer-events-none">
            <div className="text-right">
              <div className="flex items-center gap-3 justify-end">
                <div className={clsx("w-3 h-3 rounded-full transition-all duration-300", isDetected ? "bg-green-500 shadow-[0_0_15px_#22c55e]" : "bg-red-500 shadow-[0_0_10px_red]")} />
                <span className="text-[10px] md:text-xs font-mono text-cyan-50 uppercase font-bold tracking-widest">
                  {isDetected ? "Biometric Link Online" : "Link Severed"}
                </span>
              </div>
            </div>
          </div>
        </header>
      ) : <div />}

      {showHUD && (
        <footer className="grid grid-cols-1 md:grid-cols-3 items-end gap-6 pointer-events-none">
          <div className="text-[10px] font-mono text-cyan-400/50 hidden md:block">
            KERNEL_REV: 1.0.2-ALPHA<br/>
            COORD: {position.x.toFixed(3)}, {position.y.toFixed(3)}
          </div>
          <div className="flex flex-col items-center gap-4">
          </div>
          <div className="text-right text-[10px] text-cyan-400/60 uppercase tracking-[0.2em] hidden md:block">
             Neural Engine 3.0<br/>Decentralized Overwatch
          </div>
        </footer>
      )}
    </div>
  );
};
