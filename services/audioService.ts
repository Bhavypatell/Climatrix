
type ThemeType = 'START' | 'INTRO' | 'SELECTION' | 'GAMEPLAY' | 'SUCCESS' | 'FAILURE';

class AudioService {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  
  // Track management
  private currentThemeNodes: AudioNode[] = [];
  private currentThemeGain: GainNode | null = null;
  private currentThemeType: ThemeType | null = null;

  constructor() {}

  initialize() {
    if (!this.ctx) {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      this.ctx = new AudioContextClass();
      
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.5;
      this.masterGain.connect(this.ctx.destination);
    }
    
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {
        // Expected behavior if no user interaction yet
      });
    }
  }

  // New helper to unlock audio context on generic interactions
  resume() {
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().then(() => {
        // If we were supposed to be playing something but it was suspended, 
        // ensuring the theme is playing might be needed, 
        // but typically the nodes continue once resumed.
      });
    }
  }

  get isReady() {
    return this.ctx !== null && this.ctx.state === 'running';
  }

  playTheme(theme: ThemeType) {
    if (!this.ctx) this.initialize();
    if (!this.ctx || !this.masterGain) return;
    
    // If context is suspended, we still schedule the nodes; 
    // they will start audible playback the moment the context resumes.

    if (this.currentThemeType === theme) return;

    // Success, Failure, and Start (Restart) should cut through immediately.
    const isImmediate = theme === 'SUCCESS' || theme === 'FAILURE' || theme === 'START';
    
    // Stop previous theme
    this.stopCurrentTheme(isImmediate ? 0.5 : 2.0);
    this.currentThemeType = theme;

    const themeGain = this.ctx.createGain();
    themeGain.gain.value = 0; 
    themeGain.connect(this.masterGain);
    this.currentThemeGain = themeGain;

    const t = this.ctx.currentTime;
    
    const fadeDuration = isImmediate ? 0.5 : 2.0; 
    const targetVol = (theme === 'SUCCESS' || theme === 'FAILURE') ? 0.8 : 0.6;

    themeGain.gain.setTargetAtTime(targetVol, t, fadeDuration / 3);

    switch (theme) {
        case 'START': this.createStartTheme(themeGain); break;
        case 'INTRO': this.createIntroTheme(themeGain); break;
        case 'SELECTION': this.createSelectionTheme(themeGain); break;
        case 'GAMEPLAY': this.createGameplayTheme(themeGain); break;
        case 'SUCCESS': this.createSuccessTheme(themeGain); break;
        case 'FAILURE': this.createFailureTheme(themeGain); break;
    }
  }

  stopCurrentTheme(duration: number = 2.0) {
    if (this.currentThemeGain && this.ctx) {
        const t = this.ctx.currentTime;
        const oldGain = this.currentThemeGain;
        const oldNodes = [...this.currentThemeNodes];
        
        oldGain.gain.cancelScheduledValues(t);
        oldGain.gain.setValueAtTime(oldGain.gain.value, t);
        oldGain.gain.linearRampToValueAtTime(0, t + duration);

        setTimeout(() => {
            oldNodes.forEach(n => {
                try { n.disconnect(); (n as any).stop?.(); } catch(e){}
            });
            oldGain.disconnect();
        }, duration * 1000 + 100);
    }

    this.currentThemeNodes = [];
    this.currentThemeGain = null;
    this.currentThemeType = null;
  }

  // --- THEME GENERATORS ---

  // START: Dark, Intense, Scary Atmosphere (No high pitch)
  private createStartTheme(output: GainNode) {
    const t = this.ctx!.currentTime;
    
    // 1. Dark Sub-Bass Drone (Sawtooth filtered)
    // Provides the heavy, menacing bottom end.
    const droneOsc = this.ctx!.createOscillator();
    droneOsc.type = 'sawtooth';
    droneOsc.frequency.setValueAtTime(35, t); // Deep Low C (~35Hz)
    droneOsc.start(t);

    const droneFilter = this.ctx!.createBiquadFilter();
    droneFilter.type = 'lowpass';
    droneFilter.frequency.setValueAtTime(90, t); // Cut off high frequencies for darkness
    droneFilter.Q.value = 1;

    const droneGain = this.ctx!.createGain();
    droneGain.gain.value = 0.5;

    droneOsc.connect(droneFilter);
    droneFilter.connect(droneGain);
    droneGain.connect(output);
    this.currentThemeNodes.push(droneOsc, droneFilter, droneGain);

    // 2. Unsettling Tension Cluster (Lower Mid-range)
    // Two sine/triangle waves close in frequency create a slow, throbbing "beat" frequency.
    const tension1 = this.ctx!.createOscillator();
    tension1.type = 'triangle';
    tension1.frequency.setValueAtTime(75, t); // D#2
    tension1.start(t);

    const tension2 = this.ctx!.createOscillator();
    tension2.type = 'triangle';
    tension2.frequency.setValueAtTime(78, t); // D#2 detuned (Creating a ~3Hz beat)
    tension2.start(t);

    const tensionGain = this.ctx!.createGain();
    tensionGain.gain.value = 0.15; // Subtle but present

    // Panning to create space
    const panner = this.ctx!.createStereoPanner();
    const panLfo = this.ctx!.createOscillator();
    panLfo.frequency.value = 0.1; // Slow pan
    panLfo.start(t);
    const panAmp = this.ctx!.createGain();
    panAmp.gain.value = 0.5;
    
    panLfo.connect(panAmp);
    panAmp.connect(panner.pan);

    tension1.connect(panner);
    tension2.connect(panner);
    panner.connect(tensionGain);
    tensionGain.connect(output);
    
    this.currentThemeNodes.push(tension1, tension2, tensionGain, panner, panLfo, panAmp);

    // 3. "The Abyss" - Filtered Noise Texture
    // Replaces the high pitched ping with a low, rumbling wind.
    const bufferSize = this.ctx!.sampleRate * 2;
    const buffer = this.ctx!.createBuffer(1, bufferSize, this.ctx!.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1; // White noise
    }
    
    const noise = this.ctx!.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;
    noise.playbackRate.value = 0.4; // Pitch down for darker texture
    noise.start(t);

    const noiseFilter = this.ctx!.createBiquadFilter();
    noiseFilter.type = 'lowpass';
    noiseFilter.frequency.setValueAtTime(150, t); // Very low rumble

    const noiseGain = this.ctx!.createGain();
    noiseGain.gain.value = 0.25;

    // Slow volume swell for the noise
    const noiseLfo = this.ctx!.createOscillator();
    noiseLfo.frequency.value = 0.05; // 20 second cycle
    noiseLfo.start(t);
    const noiseLfoGain = this.ctx!.createGain();
    noiseLfoGain.gain.value = 0.1; // Modulate volume slightly

    noise.connect(noiseFilter);
    noiseFilter.connect(noiseGain);
    noiseGain.connect(output);
    
    this.currentThemeNodes.push(noise, noiseFilter, noiseGain, noiseLfo, noiseLfoGain);
  }

  // INTRO: Glitchy, High Tension
  private createIntroTheme(output: GainNode) {
    const t = this.ctx!.currentTime;

    const osc1 = this.ctx!.createOscillator();
    osc1.type = 'sawtooth';
    osc1.frequency.value = 800;
    osc1.start(t);

    const gain1 = this.ctx!.createGain();
    gain1.gain.value = 0.05;

    const filter = this.ctx!.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 2000;
    
    const lfo = this.ctx!.createOscillator();
    lfo.type = 'square';
    lfo.frequency.value = 8;
    lfo.start(t);
    
    const lfoGain = this.ctx!.createGain();
    lfoGain.gain.value = 500;

    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);

    osc1.connect(filter);
    filter.connect(gain1);
    gain1.connect(output);

    const sub = this.ctx!.createOscillator();
    sub.type = 'sawtooth';
    sub.frequency.value = 40;
    sub.start(t);
    const subGain = this.ctx!.createGain();
    subGain.gain.value = 0.2;
    sub.connect(subGain);
    subGain.connect(output);

    this.currentThemeNodes.push(osc1, gain1, filter, lfo, lfoGain, sub, subGain);
  }

  // SELECTION: Ethereal, Vast
  private createSelectionTheme(output: GainNode) {
    const t = this.ctx!.currentTime;
    
    const freqs = [220, 261.63, 329.63, 392]; 
    
    freqs.forEach((f, i) => {
        const osc = this.ctx!.createOscillator();
        osc.type = 'sine';
        osc.frequency.value = f;
        osc.start(t);
        
        const pan = this.ctx!.createStereoPanner();
        pan.pan.value = (Math.random() * 2) - 1;

        const gain = this.ctx!.createGain();
        gain.gain.value = 0.1;

        const lfo = this.ctx!.createOscillator();
        lfo.frequency.value = 0.1 + (Math.random() * 0.1);
        lfo.start(t);
        const lfoG = this.ctx!.createGain();
        lfoG.gain.value = 0.05;
        lfo.connect(lfoG);
        lfoG.connect(gain.gain);

        osc.connect(pan);
        pan.connect(gain);
        gain.connect(output);
        
        this.currentThemeNodes.push(osc, pan, gain, lfo, lfoG);
    });
  }

  // GAMEPLAY: "Dark Industrial" - Heavy, Thrilling
  private createGameplayTheme(output: GainNode) {
    const t = this.ctx!.currentTime;

    // 1. The "Reese" Bass Drone
    const osc1 = this.ctx!.createOscillator();
    osc1.type = 'sawtooth';
    osc1.frequency.value = 35;
    osc1.start(t);

    const osc2 = this.ctx!.createOscillator();
    osc2.type = 'sawtooth';
    osc2.frequency.value = 35.5; 
    osc2.start(t);

    const filter = this.ctx!.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 120;
    filter.Q.value = 2;

    const lfo = this.ctx!.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.value = 0.15; 
    lfo.start(t);
    const lfoG = this.ctx!.createGain();
    lfoG.gain.value = 40;
    lfo.connect(lfoG);
    lfoG.connect(filter.frequency);

    const gainBass = this.ctx!.createGain();
    gainBass.gain.value = 0.5;

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(gainBass);
    gainBass.connect(output);

    // 2. The "Sub-Thud" (Cinematic Heartbeat)
    const thudOsc = this.ctx!.createOscillator();
    thudOsc.type = 'square';
    thudOsc.frequency.value = 0.6;
    thudOsc.start(t);
    
    const thudGain = this.ctx!.createGain();
    thudGain.gain.value = 50;

    const impactSrc = this.ctx!.createOscillator();
    impactSrc.type = 'sine';
    impactSrc.frequency.value = 50;
    impactSrc.start(t);
    
    const impactFilter = this.ctx!.createBiquadFilter();
    impactFilter.type = 'lowpass';
    impactFilter.frequency.value = 0;
    
    const impactOutGain = this.ctx!.createGain();
    impactOutGain.gain.value = 0.8;

    thudOsc.connect(thudGain);
    thudGain.connect(impactFilter.frequency);
    
    impactSrc.connect(impactFilter);
    impactFilter.connect(impactOutGain);
    impactOutGain.connect(output);

    this.currentThemeNodes.push(osc1, osc2, filter, lfo, lfoG, gainBass, thudOsc, thudGain, impactSrc, impactFilter, impactOutGain);
  }

  // SUCCESS: Triumphant, Bright, Immediate
  private createSuccessTheme(output: GainNode) {
    const t = this.ctx!.currentTime;
    
    // 1. Initial Chime Swell
    const swell = this.ctx!.createOscillator();
    swell.type = 'triangle';
    swell.frequency.setValueAtTime(523.25, t); // C5
    swell.frequency.linearRampToValueAtTime(1046.50, t + 0.5); // C6 sweep
    swell.start(t);
    const swellGain = this.ctx!.createGain();
    swellGain.gain.setValueAtTime(0.3, t);
    swellGain.gain.exponentialRampToValueAtTime(0.001, t + 1);
    swell.connect(swellGain);
    swellGain.connect(output);

    // 2. Majestic Chord
    const freqs = [130.81, 261.63, 329.63, 392.00, 523.25, 659.25]; // C3, C4, E4, G4, C5, E5
    
    freqs.forEach((f, i) => {
        const osc = this.ctx!.createOscillator();
        osc.type = i === 0 ? 'sawtooth' : 'triangle'; 
        osc.frequency.value = f;
        osc.start(t);
        
        const gain = this.ctx!.createGain();
        gain.gain.setValueAtTime(0, t);
        gain.gain.linearRampToValueAtTime(0.15, t + 0.1); 
        
        osc.connect(gain);
        gain.connect(output);
        this.currentThemeNodes.push(osc, gain);
    });
    this.currentThemeNodes.push(swell, swellGain);
  }

  // FAILURE: Terrifying, Collapsing, Immediate
  private createFailureTheme(output: GainNode) {
    const t = this.ctx!.currentTime;
    
    // 1. "Power Down" Drop
    [50, 52, 72].forEach(freq => {
        const osc = this.ctx!.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, t);
        osc.frequency.exponentialRampToValueAtTime(10, t + 3); // Deep drop
        osc.start(t);
        
        const gain = this.ctx!.createGain();
        gain.gain.setValueAtTime(0.3, t);
        gain.gain.linearRampToValueAtTime(0, t + 4);
        
        const filter = this.ctx!.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(1000, t);
        filter.frequency.linearRampToValueAtTime(50, t + 3);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(output);
        this.currentThemeNodes.push(osc, gain, filter);
    });

    // 2. Static/Noise Blast
    const bufferSize = this.ctx!.sampleRate * 2;
    const buffer = this.ctx!.createBuffer(1, bufferSize, this.ctx!.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
    
    const noise = this.ctx!.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;
    noise.start(t);
    
    const noiseGain = this.ctx!.createGain();
    noiseGain.gain.setValueAtTime(0.4, t);
    noiseGain.gain.exponentialRampToValueAtTime(0.01, t + 2);

    noise.connect(noiseGain);
    noiseGain.connect(output);

    this.currentThemeNodes.push(noise, noiseGain);
  }

  // --- ONE SHOT SFX ---
  
  playHover() {
    if (!this.ctx || !this.masterGain) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(800, t);
    osc.frequency.exponentialRampToValueAtTime(1200, t + 0.05);
    gain.gain.setValueAtTime(0.1, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.05);
  }

  playSelect() {
    if (!this.ctx || !this.masterGain) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(150, t);
    osc.frequency.exponentialRampToValueAtTime(40, t + 0.3);
    gain.gain.setValueAtTime(0.5, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
    const sub = this.ctx.createOscillator();
    const subGain = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(60, t);
    sub.frequency.exponentialRampToValueAtTime(10, t + 0.5);
    subGain.gain.setValueAtTime(0.8, t);
    subGain.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
    osc.connect(gain);
    sub.connect(subGain);
    gain.connect(this.masterGain);
    subGain.connect(this.masterGain);
    osc.start(t);
    sub.start(t);
    osc.stop(t + 0.5);
    sub.stop(t + 0.5);
  }

  playGlitch() {
    if (!this.ctx || !this.masterGain) return;
    const bufferSize = this.ctx.sampleRate * 0.1;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    const gain = this.ctx.createGain();
    noise.playbackRate.value = 0.5 + Math.random() * 1.5;
    gain.gain.value = 0.15;
    noise.connect(gain);
    gain.connect(this.masterGain);
    noise.start();
  }

  playWarning() {
    if (!this.ctx || !this.masterGain) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(200, t);
    osc.frequency.linearRampToValueAtTime(220, t + 0.1);
    gain.gain.setValueAtTime(0.1, t);
    gain.gain.linearRampToValueAtTime(0, t + 0.1);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.1);
  }
  
  // Legacy stubs
  startAmbience() {}
  stopAmbience() {}
  playSuccess() { this.playTheme('SUCCESS'); } 
  playFailure() { this.playTheme('FAILURE'); } 
}

export const audioService = new AudioService();
