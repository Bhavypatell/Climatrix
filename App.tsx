
import React, { useState, useCallback, useEffect } from 'react';
import { Scene } from './components/Scene';
import { UI } from './components/UI';
import { IntroSequence } from './components/IntroSequence';
import { RealmSelector } from './components/RealmSelector';
import { RealmView } from './components/RealmView';
import { StartScreen } from './components/StartScreen';
import { useHandGesture } from './hooks/useHandGesture';
import { GamePhase, RealmData } from './types';
import { AnimatePresence, motion } from 'framer-motion';
import { audioService } from './services/audioService';

function App() {
  const { videoRef, gestureState, permissionGranted, error } = useHandGesture();
  // Start game on the Start Screen
  const [gamePhase, setGamePhase] = useState<GamePhase>('START_SCREEN');
  const [selectedRealm, setSelectedRealm] = useState<RealmData | null>(null);
  const [currentIntegrity, setCurrentIntegrity] = useState(100);

  // Manage Background Music based on Game Phase
  useEffect(() => {
    switch (gamePhase) {
      case 'START_SCREEN':
        audioService.playTheme('START');
        break;
      case 'INTRO':
        audioService.playTheme('INTRO');
        break;
      case 'SELECTION':
        audioService.playTheme('SELECTION');
        break;
      case 'TRANSITION':
        // Keep previous music (Selection) during transition for smoothness
        audioService.playTheme('SELECTION');
        break;
      case 'PLAYING':
        audioService.playTheme('GAMEPLAY');
        break;
    }
  }, [gamePhase]);

  const handleStartGame = useCallback(() => {
    setGamePhase('INTRO');
  }, []);

  const handleIntroComplete = useCallback(() => {
    setGamePhase('SELECTION');
  }, []);

  const handleRealmSelect = useCallback((realm: RealmData) => {
    setSelectedRealm(realm);
    setCurrentIntegrity(realm.integrity || 75); // Use realm specific integrity or default
    setGamePhase('TRANSITION');
    // Simulate loading/travel time
    setTimeout(() => {
      setGamePhase('PLAYING');
    }, 2500);
  }, []);

  const handleRestart = useCallback(() => {
    setGamePhase('START_SCREEN');
    setSelectedRealm(null);
    setCurrentIntegrity(100);
  }, []);

  // Determine if we are in a specific realm view (affects background)
  const isRealmActive = gamePhase === 'TRANSITION' || gamePhase === 'PLAYING' || gamePhase === 'GAME_OVER';

  // Only show Earth Scene during setup phases and transition
  // Remove Earth during PLAYING as requested
  const showEarthScene = gamePhase === 'START_SCREEN' || gamePhase === 'INTRO' || gamePhase === 'SELECTION' || gamePhase === 'TRANSITION';

  return (
    <div className="relative w-full h-screen bg-black overflow-hidden select-none font-sans touch-none">
      
      {/* Hidden Video Input for MediaPipe */}
      <video
        ref={videoRef}
        className="absolute top-0 left-0 w-[320px] h-[240px] opacity-0 pointer-events-none z-[-1]"
        playsInline
        muted
      />

      {/* Helper message if camera not active yet */}
      {!permissionGranted && (
        <div className="absolute inset-0 flex items-center justify-center z-50 bg-black text-cyan-500 font-mono p-4">
          <div className="text-center max-w-lg border border-cyan-900/50 bg-black/90 p-8 rounded-lg backdrop-blur shadow-[0_0_50px_rgba(0,0,0,0.8)]">
            {error ? (
              <>
                <div className="text-red-500 text-5xl mb-6">⚠️</div>
                <h2 className="mb-4 text-2xl text-red-400 font-bold tracking-widest font-['Orbitron']">SENSOR ERROR</h2>
                <p className="text-gray-300 mb-8 leading-relaxed font-['Rajdhani'] text-lg border-l-2 border-red-900 pl-4">{error}</p>
                <div className="text-xs text-gray-500 mb-6 uppercase tracking-wider">
                   Action Required: Check browser permissions
                </div>
                <button 
                  onClick={() => window.location.reload()}
                  className="px-8 py-3 bg-red-900/20 border border-red-500 text-red-400 hover:bg-red-900/40 transition-all uppercase text-sm tracking-[0.2em] font-bold"
                >
                  Reload System
                </button>
              </>
            ) : (
              <>
                 <div className="w-16 h-16 border-4 border-cyan-500/30 border-t-cyan-500 rounded-full animate-spin mx-auto mb-8"></div>
                 <h2 className="mb-4 text-2xl font-bold tracking-widest font-['Orbitron']">INITIALIZING SENSORS</h2>
                 <p className="text-gray-400 font-['Rajdhani'] text-lg">
                   Requesting neural link (Camera Access)...<br/>
                   <span className="text-sm text-gray-600 mt-2 block">Please click 'Allow' in your browser pop-up.</span>
                 </p>
              </>
            )}
          </div>
        </div>
      )}

      {/* REALM BACKGROUND IMAGE LAYER */}
      {/* This sits behind the Scene but on top of the base black background. */}
      <div 
        className="absolute inset-0 z-0 transition-opacity duration-[2000ms] ease-in-out"
        style={{ opacity: isRealmActive ? 1 : 0 }}
      >
        {selectedRealm && (
          <>
            <img 
              src={selectedRealm.backgroundImage} 
              alt="" 
              className="w-full h-full object-cover opacity-80"
            />
            {/* Cinematic overlays for reading text - LIGHTER */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-black/60"></div>
            <div className="absolute inset-0 bg-black/10 backdrop-blur-[1px]"></div>
          </>
        )}
      </div>

      {/* 3D SCENE LAYER */}
      {showEarthScene && (
        <div className="absolute inset-0 z-10 transition-opacity duration-1000">
           <Scene 
              gestureState={gestureState} 
              integrity={currentIntegrity} 
              mode={isRealmActive ? 'REALM' : 'SPACE'}
           />
        </div>
      )}

      {/* FOREGROUND UI LAYERS (Z > 10) */}
      
      {/* 1. START SCREEN */}
      {gamePhase === 'START_SCREEN' && permissionGranted && (
        <StartScreen gestureState={gestureState} onStart={handleStartGame} />
      )}

      {/* 2. INTRO OVERLAY */}
      {gamePhase === 'INTRO' && (
        <IntroSequence onComplete={handleIntroComplete} />
      )}

      {/* 3. REALM SELECTION MENU */}
      {gamePhase === 'SELECTION' && (
        <RealmSelector gestureState={gestureState} onSelect={handleRealmSelect} />
      )}

      {/* 4. TRANSITION EFFECT */}
      <AnimatePresence>
        {gamePhase === 'TRANSITION' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-50 bg-black flex flex-col items-center justify-center pointer-events-none"
          >
             <h1 className="text-4xl md:text-6xl font-black text-cyan-500 font-['Orbitron'] animate-pulse tracking-widest text-center px-4">
               ENTERING {selectedRealm?.name}
             </h1>
             <div className="mt-4 w-48 md:w-64 h-2 bg-gray-900 rounded-full overflow-hidden">
               <div className="h-full bg-cyan-500 animate-[width_2s_ease-out_forwards]" style={{ width: '100%' }}></div>
             </div>
             <p className="mt-4 font-mono text-cyan-500/50">Simulating Local Atmosphere...</p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 5. PLAYING / REALM VIEW */}
      {gamePhase === 'PLAYING' && selectedRealm && (
        <RealmView 
          realm={selectedRealm} 
          gestureState={gestureState} 
          integrity={currentIntegrity}
          onIntegrityChange={setCurrentIntegrity}
          onRestart={handleRestart}
        />
      )}

      {/* UI OVERLAY (HUD) */}
      <UI gestureState={gestureState} gamePhase={gamePhase} onRestart={handleRestart} />
      
      {/* Cinematic Vignette Overlay - LIGHTER */}
      <div className="absolute inset-0 pointer-events-none bg-gradient-to-t from-black/60 via-transparent to-black/60 z-20 mix-blend-multiply"></div>
      {/* Scanline effect - KEPT SUBTLE */}
      <div className="absolute inset-0 pointer-events-none z-50 bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.1)_50%),linear-gradient(90deg,rgba(255,0,0,0.03),rgba(0,255,0,0.01),rgba(0,0,255,0.03))] bg-[length:100%_2px,3px_100%] pointer-events-none opacity-20"></div>
    </div>
  );
}

export default App;
