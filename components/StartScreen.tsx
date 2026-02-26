
import React, { useState, useEffect } from 'react';
import { GestureState, GestureType } from '../types';
import { audioService } from '../services/audioService';
import { clsx } from 'clsx';

interface StartScreenProps {
  gestureState: GestureState;
  onStart: () => void;
}

export const StartScreen: React.FC<StartScreenProps> = ({ gestureState, onStart }) => {
  const [isHovered, setIsHovered] = useState(false);
  const [progress, setProgress] = useState(0);
  
  // Audio state
  const [isAudioReady, setIsAudioReady] = useState(audioService.isReady);
  const [isBooting, setIsBooting] = useState(false);

  // Poll for audio readiness and attempt autoplay
  useEffect(() => {
    // 1. Try to start immediately (works if user has interacted with domain before)
    audioService.playTheme('START');
    if (audioService.isReady) setIsAudioReady(true);

    // 2. Global "Unlock" Listener
    const unlockAudio = () => {
       if (!audioService.isReady) {
         audioService.resume();
         audioService.playTheme('START'); 
         setIsAudioReady(true);
       }
    };

    window.addEventListener('click', unlockAudio);
    window.addEventListener('keydown', unlockAudio);
    window.addEventListener('touchstart', unlockAudio);

    return () => {
      window.removeEventListener('click', unlockAudio);
      window.removeEventListener('keydown', unlockAudio);
      window.removeEventListener('touchstart', unlockAudio);
    };
  }, []);

  // Gesture Interaction Logic
  useEffect(() => {
    if (isBooting) return; 

    if (!gestureState.isDetected) {
      setIsHovered(false);
      setProgress(0);
      return;
    }

    const { x, y } = gestureState.position;
    const elements = document.elementsFromPoint(x * window.innerWidth, y * window.innerHeight);
    const button = elements.find(el => el.hasAttribute('data-start-btn'));
    
    if (button) {
      if (!isHovered && isAudioReady) audioService.playHover();
      setIsHovered(true);
    } else {
      setIsHovered(false);
      setProgress(0);
    }
  }, [gestureState.position, gestureState.isDetected, isHovered, isAudioReady, isBooting]);

  const handleInteraction = () => {
    if (isBooting) return;

    if (!isAudioReady) {
        audioService.initialize();
        audioService.playTheme('START');
        audioService.playSelect();
        setIsAudioReady(true);
    } else {
        audioService.playSelect();
        setIsBooting(true);
        
        setTimeout(() => {
            onStart();
        }, 2000);
    }
  };

  useEffect(() => {
    if (!isHovered || isBooting) return;

    let interval: number;
    // Slowed down selection: ~2s selection time (0.8 increment per 16ms)
    const DWELL_INCREMENT = 0.8; 

    if (gestureState.type === GestureType.THUMBS_UP) {
      handleInteraction();
    } else {
      interval = window.setInterval(() => {
        setProgress((prev) => {
          if (prev >= 100) {
            handleInteraction();
            return 100;
          }
          return prev + DWELL_INCREMENT; 
        });
      }, 16);
    }

    return () => clearInterval(interval);
  }, [isHovered, gestureState.type, onStart, isAudioReady, isBooting]);

  return (
    <div className="absolute inset-0 z-40 flex flex-col items-center justify-center pointer-events-none p-4 bg-black/20 backdrop-blur-[1px]">
      
      <div className="text-center mb-12 md:mb-20 space-y-4 md:space-y-6 transform transition-all duration-1000">
        <h1 className="text-[14vw] md:text-[10vw] lg:text-[140px] font-black italic tracking-[0.1em] font-['Orbitron'] text-white drop-shadow-[0_0_40px_rgba(0,255,255,0.8)] animate-pulse">
          CLIMATRIX
        </h1>
        <p className="text-cyan-300 font-mono tracking-[0.3em] md:tracking-[0.5em] text-[3vw] md:text-2xl uppercase border-y border-cyan-400/40 py-2 inline-block">
          {isBooting ? "ESTABLISHING NEURAL UPLINK..." : "PLANETARY SIMULATION ENGINE"}
        </p>
      </div>

      <div 
        data-start-btn
        onClick={handleInteraction}
        className={clsx(
          "pointer-events-auto relative group w-72 md:w-[500px] h-20 md:h-32 flex items-center justify-center border-2 backdrop-blur-xl transition-all duration-300 cursor-pointer overflow-hidden rounded-sm",
          isBooting 
            ? "border-emerald-500 bg-emerald-900/40 scale-105"
            : isHovered 
                ? "border-cyan-300 scale-105 shadow-[0_0_60px_rgba(0,255,255,0.6)] bg-cyan-900/30" 
                : "border-cyan-600/40 bg-black/40 opacity-90"
        )}
      >
        <div className="relative z-10 flex flex-col items-center gap-1 w-full px-4">
          <span className={clsx(
            "font-['Orbitron'] font-black text-xl md:text-4xl tracking-[0.3em] transition-colors duration-300 text-center w-full mr-[-0.3em]",
            isBooting ? "text-emerald-400 animate-pulse" : isHovered ? "text-white" : "text-cyan-400/80"
          )}>
            {isBooting ? "ACCESSING..." : isAudioReady ? "BOOT SIMULATION" : "INITIALIZE SYSTEM"}
          </span>
          <span className="text-[9px] md:text-[10px] font-mono text-cyan-300/60 uppercase tracking-[0.5em] text-center w-full mr-[-0.5em]">
             {isBooting ? "Loading Assets" : isAudioReady ? "Standby Mode" : "Audio/Visual Check Required"}
          </span>
        </div>

        {!isBooting && (
            <div 
                className="absolute inset-0 bg-cyan-400/30 transition-all duration-75 ease-linear origin-left" 
                style={{ transform: `scaleX(${progress / 100})` }} 
            />
        )}
        
        {isBooting && (
             <div 
                className="absolute inset-0 bg-emerald-500/30 animate-[slide-right_2s_ease-out_forwards]"
                style={{ width: '100%' }}
             />
        )}
        
        {isHovered && !isBooting && (
          <div className="absolute inset-0 border-[4px] border-cyan-400/20 animate-[pulse_2s_infinite]"></div>
        )}
      </div>

      <div className="mt-12 text-cyan-400/50 font-mono text-[9px] md:text-xs uppercase tracking-[0.3em] md:tracking-[0.5em] text-center max-w-lg leading-relaxed">
        {isAudioReady 
            ? "Hand Interaction Enabled | Thumbs Up to Confirm" 
            : "System Offline. Click ANYWHERE to Initialize Audio Drivers."}
      </div>
    </div>
  );
};
