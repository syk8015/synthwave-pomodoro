// Procedural Web Audio API sound synthesis engine for space ambiance
// No audio files required - generated in real-time in the browser.

class SynthwaveAmbiance {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.droneGain = null;
    this.rainGain = null;
    
    // Audio Nodes
    this.droneOsc1 = null;
    this.droneOsc2 = null;
    this.droneLfo = null;
    this.rainSource = null;
    
    this.isInitialized = false;
    this.isPlaying = false;
    
    // Current volume settings (0 to 1)
    this.droneVolume = 0.3;
    this.rainVolume = 0.4;
  }

  // Initialize Audio Context on first user gesture
  init() {
    if (this.isInitialized) return;
    
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AudioContextClass();
    
    // Master Gain Node
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.setValueAtTime(0, this.ctx.currentTime); // start silent
    this.masterGain.connect(this.ctx.destination);
    
    // Sub Gain Nodes
    this.droneGain = this.ctx.createGain();
    this.droneGain.gain.setValueAtTime(this.droneVolume, this.ctx.currentTime);
    this.droneGain.connect(this.masterGain);
    
    this.rainGain = this.ctx.createGain();
    this.rainGain.gain.setValueAtTime(this.rainVolume, this.ctx.currentTime);
    this.rainGain.connect(this.masterGain);
    
    // Build Generators
    this.setupCosmicDrone();
    this.setupSpaceRain();
    
    this.isInitialized = true;
  }

  // Generate 2 seconds of high quality Pink Noise
  createPinkNoiseBuffer() {
    const bufferSize = 2 * this.ctx.sampleRate;
    const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    
    let b0 = 0.0, b1 = 0.0, b2 = 0.0, b3 = 0.0, b4 = 0.0, b5 = 0.0, b6 = 0.0;
    
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      
      output[i] = b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362;
      output[i] *= 0.11; // gain compensation
      b6 = white * 0.115926;
    }
    
    return noiseBuffer;
  }

  setupSpaceRain() {
    const noiseBuffer = this.createPinkNoiseBuffer();
    this.rainSource = this.ctx.createBufferSource();
    this.rainSource.buffer = noiseBuffer;
    this.rainSource.loop = true;
    
    // Create a Bandpass filter to make it sound more like wind/rain in outer space
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(650, this.ctx.currentTime);
    filter.Q.setValueAtTime(0.6, this.ctx.currentTime);
    
    // Add LFO to modulate filter frequency slightly (like gusts of wind)
    const windLfo = this.ctx.createOscillator();
    windLfo.frequency.setValueAtTime(0.05, this.ctx.currentTime); // very slow 20s cycle
    
    const windLfoGain = this.ctx.createGain();
    windLfoGain.gain.setValueAtTime(150, this.ctx.currentTime); // oscillate by +/-150Hz
    
    windLfo.connect(windLfoGain);
    windLfoGain.connect(filter.frequency);
    
    // Connections
    this.rainSource.connect(filter);
    filter.connect(this.rainGain);
    
    // Start LFO
    windLfo.start();
  }

  setupCosmicDrone() {
    // 2 Detuned oscillators for a thick, retro synth sound
    this.droneOsc1 = this.ctx.createOscillator();
    this.droneOsc1.type = 'sawtooth';
    this.droneOsc1.frequency.setValueAtTime(55.00, this.ctx.currentTime); // A1 note
    this.droneOsc1.detune.setValueAtTime(-8, this.ctx.currentTime); // detune down 8 cents
    
    this.droneOsc2 = this.ctx.createOscillator();
    this.droneOsc2.type = 'triangle';
    this.droneOsc2.frequency.setValueAtTime(82.41, this.ctx.currentTime); // E2 note (perfect fifth above A1)
    this.droneOsc2.detune.setValueAtTime(8, this.ctx.currentTime);  // detune up 8 cents

    // Lowpass filter to keep it deep and warm, removing harsh highs
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(180, this.ctx.currentTime);
    filter.Q.setValueAtTime(3.5, this.ctx.currentTime);

    // LFO to create a slow sweeping/washing filter modulation
    this.droneLfo = this.ctx.createOscillator();
    this.droneLfo.type = 'sine';
    this.droneLfo.frequency.setValueAtTime(0.08, this.ctx.currentTime); // 12.5s cycle

    const lfoGain = this.ctx.createGain();
    lfoGain.gain.setValueAtTime(80, this.ctx.currentTime); // modulate filter by +/-80Hz

    this.droneLfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);

    // Connections
    this.droneOsc1.connect(filter);
    this.droneOsc2.connect(filter);
    filter.connect(this.droneGain);

    // Start oscillators & LFO
    this.droneOsc1.start();
    this.droneOsc2.start();
    this.droneLfo.start();
  }

  start() {
    this.init();
    
    if (this.isPlaying) return;
    
    // Resume context if suspended (browser security)
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    
    // Start rain source buffer if it hasn't been started
    try {
      this.rainSource.start(0);
    } catch (e) {
      // If already started, we just need to fade in master gain
    }
    
    // Fade in master gain to avoid pops/clicks
    this.masterGain.gain.linearRampToValueAtTime(1.0, this.ctx.currentTime + 1.2);
    this.isPlaying = true;
  }

  stop() {
    if (!this.isPlaying) return;
    
    // Fade out master gain smoothly
    this.masterGain.gain.linearRampToValueAtTime(0.0, this.ctx.currentTime + 0.8);
    
    setTimeout(() => {
      if (!this.isPlaying && this.ctx) {
        this.ctx.suspend();
      }
    }, 900);
    
    this.isPlaying = false;
  }

  toggle() {
    if (this.isPlaying) {
      this.stop();
    } else {
      this.start();
    }
    return this.isPlaying;
  }

  setDroneVolume(value) {
    // value expected: 0 to 100
    this.droneVolume = value / 100;
    if (this.droneGain && this.ctx) {
      this.droneGain.gain.linearRampToValueAtTime(this.droneVolume, this.ctx.currentTime + 0.1);
    }
  }

  setRainVolume(value) {
    // value expected: 0 to 100
    this.rainVolume = value / 100;
    if (this.rainGain && this.ctx) {
      this.rainGain.gain.linearRampToValueAtTime(this.rainVolume, this.ctx.currentTime + 0.1);
    }
  }

  playAlarm() {
    this.init();
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    const now = this.ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6 (arpeggio)
    notes.forEach((freq, index) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now + index * 0.12);
      
      gain.gain.setValueAtTime(0, now + index * 0.12);
      gain.gain.linearRampToValueAtTime(0.12, now + index * 0.12 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + index * 0.12 + 0.35);
      
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1200, now + index * 0.12);
      filter.frequency.exponentialRampToValueAtTime(150, now + index * 0.12 + 0.3);
      
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      
      osc.start(now + index * 0.12);
      osc.stop(now + index * 0.12 + 0.35);
    });
  }
}

export const ambianceSynth = new SynthwaveAmbiance();
