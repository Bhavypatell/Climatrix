
import React, { useState, useEffect, useRef } from 'react';
import { REALMS } from '../constants';
import { RealmData, GestureState, GestureType } from '../types';
import { audioService } from '../services/audioService';
import { clsx } from 'clsx';
import { motion } from 'framer-motion';

interface RealmSelectorProps {
  gestureState: GestureState;
  onSelect: (realm: RealmData) => void;
}

export const RealmSelector: React.FC<RealmSelectorProps> = ({ gestureState, onSelect }) => {
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);

  // Hover & Selection Logic
  useEffect(() => {
    if (!gestureState.isDetected) {
        setHoveredId(null);
        setProgress(0);
        return;
    }

    const { x, y } = gestureState.position;
    const elements = document.elementsFromPoint(x * window.innerWidth, y * window.innerHeight);
    const realmElement = elements.find(el => el.hasAttribute('data-realm-id'));
    
    if (realmElement) {
      const id = realmElement.getAttribute('data-realm-id');
      if (id !== hoveredId) {
        setHoveredId(id);
        setProgress(0);
        audioService.playHover(); // Sound Effect
      }
    } else {
      setHoveredId(null);
      setProgress(0);
    }
  }, [gestureState.position, gestureState.isDetected, hoveredId]);

  const handleSelect = (realm: RealmData) => {
    audioService.playSelect();
    onSelect(realm);
  };

  // Dwell Selection Timer
  useEffect(() => {
    if (!hoveredId) return;

    let interval: number;
    // Slowed down selection: ~2s selection time (0.8 increment per 16ms)
    const DWELL_INCREMENT = 0.8; 

    if (gestureState.type === GestureType.THUMBS_UP) {
      const realm = REALMS.find(r => r.id === hoveredId);
      if (realm) handleSelect(realm);
    } else {
      interval = window.setInterval(() => {
        setProgress((prev) => {
          if (prev >= 100) {
            const realm = REALMS.find(r => r.id === hoveredId);
            if (realm) handleSelect(realm);
            return 100;
          }
          return prev + DWELL_INCREMENT;
        });
      }, 16);
    }

    return () => clearInterval(interval);
  }, [hoveredId, gestureState.type, onSelect]);

  return (
    <div 
        ref={containerRef}
        className="absolute inset-0 flex flex-col items-center justify-start z-40 px-2 pt-28 pb-4 md:px-8 md:pt-36 pointer-events-auto overflow-hidden h-full"
    >
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm pointer-events-none -z-10" />
      
      <motion.div 
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center mb-2 md:mb-6 relative flex-none"
      >
        <h2 className="text-cyan-400 font-['Orbitron'] text-lg md:text-3xl lg:text-4xl font-black tracking-[0.2em] md:tracking-[0.4em] mb-2 drop-shadow-[0_0_20px_rgba(0,255,255,0.4)]">
          SELECT OPERATIONAL ZONE
        </h2>
        <div className="h-0.5 w-full bg-gradient-to-r from-transparent via-cyan-500 to-transparent shadow-[0_0_15px_cyan]"></div>
      </motion.div>
      
      <div className="flex-1 w-full max-w-[1600px] min-h-0">
        <div className="grid grid-cols-1 grid-rows-4 md:grid-cols-2 md:grid-rows-2 lg:grid-cols-4 lg:grid-rows-1 gap-2 md:gap-4 h-full">
          {REALMS.map((realm, index) => {
              const isHovered = hoveredId === realm.id;
              return (
                <motion.div
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: index * 0.1 }}
                  key={realm.id}
                  data-realm-id={realm.id}
                  onClick={() => handleSelect(realm)}
                  className={clsx(
                    "relative w-full h-full border transition-all duration-300 cursor-pointer overflow-hidden bg-gray-800/50 group flex flex-col",
                    isHovered 
                      ? "border-cyan-300 scale-[1.02] z-10 shadow-[0_0_50px_rgba(0,255,255,0.4)] ring-1 ring-cyan-300/60" 
                      : "border-cyan-700/50 opacity-90 grayscale-[0.1]"
                  )}
                >
                  <div className="absolute inset-0 z-[-1]">
                      <img 
                        src={realm.backgroundImage} 
                        alt={realm.name} 
                        className={clsx("w-full h-full object-cover transition-all duration-500", isHovered ? "scale-110 saturate-150" : "scale-100 saturate-100")} 
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
                  </div>

                  <div className="mt-auto p-3 md:p-4 flex flex-col items-center text-center bg-gradient-to-t from-black via-black/80 to-transparent w-full">
                    <h3 className={clsx(
                      "font-['Orbitron'] font-black text-sm md:text-xl mb-1 tracking-widest transition-all duration-200",
                      isHovered ? "text-white drop-shadow-[0_0_10px_rgba(0,255,255,0.8)]" : "text-cyan-300/90"
                    )}>
                      {realm.name}
                    </h3>
                    <p className="hidden sm:block text-[9px] md:text-[10px] font-mono text-cyan-100/70 uppercase tracking-[0.1em] leading-tight mb-2 h-auto overflow-hidden line-clamp-2">
                      {realm.description}
                    </p>
                    
                    <div className="w-full space-y-1">
                      <div className="flex justify-between text-[8px] font-mono text-cyan-400/60 uppercase tracking-widest">
                        <span>Sync</span>
                        <span>{isHovered ? Math.floor(progress) : 0}%</span>
                      </div>
                      <div className="w-full h-0.5 bg-cyan-800/40 relative overflow-hidden">
                          {isHovered && (
                               <div 
                                  className="absolute inset-y-0 left-0 bg-cyan-400 shadow-[0_0_10px_cyan] transition-all duration-75 ease-linear" 
                                  style={{ width: `${progress}%` }} 
                               />
                          )}
                      </div>
                    </div>
                  </div>

                  <div className="absolute top-2 left-2 w-3 h-3 md:w-4 md:h-4 border-t border-l border-cyan-400/30 group-hover:border-cyan-300/80 transition-colors"></div>
                  <div className="absolute top-2 right-2 w-3 h-3 md:w-4 md:h-4 border-t border-r border-cyan-400/30 group-hover:border-cyan-300/80 transition-colors"></div>
                </motion.div>
              );
          })}
        </div>
      </div>
    </div>
  );
};
