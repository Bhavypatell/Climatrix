import React, { useState, useEffect } from 'react';
import { INTRO_TEXT } from '../constants';
import { audioService } from '../services/audioService';
import { clsx } from 'clsx';

interface IntroSequenceProps {
  onComplete: () => void;
}

export const IntroSequence: React.FC<IntroSequenceProps> = ({ onComplete }) => {
  const [lineIndex, setLineIndex] = useState(0);
  const [charIndex, setCharIndex] = useState(0);
  const [glitchActive, setGlitchActive] = useState(false);

  // Random glitch trigger loop (Visual only)
  useEffect(() => {
    const interval = setInterval(() => {
      if (Math.random() > 0.7) {
        setGlitchActive(true);
        audioService.playGlitch(); // Play sound on glitch
        setTimeout(() => setGlitchActive(false), 200);
      }
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  // Main Sequencer Effect
  useEffect(() => {
    // 1. Check for completion
    if (lineIndex >= INTRO_TEXT.length) {
      // Small buffer before navigation
      const timeout = setTimeout(onComplete, 200);
      return () => clearTimeout(timeout);
    }

    const currentLine = INTRO_TEXT[lineIndex];

    // 2. Typing Logic
    if (charIndex < currentLine.length) {
      // Max speed typing: 0ms to 4ms (near instant)
      const speed = Math.random() * 4; 
      const timeout = setTimeout(() => {
        setCharIndex((prev) => prev + 1);
      }, speed);
      return () => clearTimeout(timeout);
    } 
    
    // 3. Line Complete Logic (Pause before next line)
    else {
      // Duration to keep the full line on screen (reading time)
      // Reduced to 400ms to increase urgency and pacing
      const readTime = 400; 
      const timeout = setTimeout(() => {
        setLineIndex((prev) => prev + 1);
        setCharIndex(0);
      }, readTime);
      return () => clearTimeout(timeout);
    }
  }, [charIndex, lineIndex, onComplete]);

  // Safe accessor for current line text
  const currentLine = lineIndex < INTRO_TEXT.length ? INTRO_TEXT[lineIndex] : "";
  const textToShow = currentLine.substring(0, charIndex);
  
  // Dynamic Styling based on content keywords
  const isError = currentLine.includes("FAILURE") || currentLine.includes("CRITICAL") || currentLine.includes("WITNESS") || currentLine.includes("EXTINCTION");

  return (
    <div 
      className="absolute inset-0 flex flex-col items-center justify-center z-50 bg-black cursor-pointer overflow-hidden font-mono select-none"
      onClick={onComplete}
    >
      <style>{`
        @keyframes glitch-skew {
          0% { transform: skew(0deg); }
          20% { transform: skew(-20deg); }
          40% { transform: skew(20deg); }
          60% { transform: skew(-5deg); }
          80% { transform: skew(5deg); }
          100% { transform: skew(0deg); }
        }
        .glitch-effect {
          animation: glitch-skew 0.3s cubic-bezier(0.25, 0.46, 0.45, 0.94) both infinite;
          color: white;
          text-shadow: 2px 0 #0ff, -2px 0 #f00;
        }
      `}</style>

      {/* Background Matrix/Static Noise */}
      <div className="absolute inset-0 opacity-20 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-gray-900 via-black to-black pointer-events-none"></div>
      
      {/* Centered Single Line Display */}
      <div className="relative z-10 w-full px-4 md:px-8 text-center min-h-[120px] flex items-center justify-center">
        {lineIndex < INTRO_TEXT.length && (
          <h2 className={clsx(
            "text-xl md:text-5xl font-['Orbitron'] tracking-[0.1em] leading-tight transition-all duration-100",
            isError 
              ? "text-red-500 font-bold drop-shadow-[0_0_20px_rgba(220,38,38,0.9)] scale-110" 
              : "text-cyan-400 drop-shadow-[0_0_10px_rgba(6,182,212,0.6)]",
            glitchActive ? "glitch-effect" : ""
          )}>
            {textToShow}
            <span className="inline-block w-2 h-6 md:w-4 md:h-12 bg-cyan-400 ml-3 animate-pulse align-middle shadow-[0_0_15px_cyan]"></span>
          </h2>
        )}
      </div>

      <div className="absolute bottom-10 text-cyan-900 text-[10px] md:text-xs uppercase animate-pulse tracking-[0.2em] md:tracking-[0.5em] text-center w-full">
        Click to Override Boot Sequence
      </div>
    </div>
  );
};