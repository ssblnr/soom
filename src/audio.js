/**
 * Zero-dependency Web Audio API procedural ASMR + Lo-fi BGM sound engine.
 * Synthesizes rooftop breeze, rain patter, rolling ocean waves, mellow Lo-fi
 * electric piano chords, lighter flint & flame, ember crackle, exhale & chimes.
 */
export function createAudioEngine(initialSettings) {
  let ctx = null;
  let unlocked = false;
  let muted = Boolean(initialSettings.muted);
  let ambientVol = initialSettings.ambientVolume ?? 0.65;
  let sfxVol = initialSettings.sfxVolume ?? 0.8;
  let bgmEnabled = Boolean(initialSettings.bgmEnabled);
  let bgmChannel = initialSettings.bgmChannel || 'jazz'; // 'jazz' | 'piano' | 'citypop'
  let bgmVol = initialSettings.bgmVolume ?? 0.45;
  let currentMood = 'sunset';

  let masterGain = null;
  let ambientBus = null;
  let sfxBus = null;
  let bgmBus = null;

  let windGain = null;
  let rainGain = null;
  let oceanGain = null;
  let pinkBuffer = null;
  let whiteBuffer = null;

  // Active inhale nodes
  let inhaleNodes = null;
  let crackleTimer = null;

  // 3-Channel Procedural Lo-fi Radio Sequencer
  let bgmTimer = null;
  let bgmStep = 0;
  const RADIO_CHANNELS = {
    jazz: {
      intervalMs: 3400,
      filterHz: 880,
      chords: [
        [174.61, 220.0, 261.63, 329.63], // Fmaj7
        [164.81, 196.0, 246.94, 293.66], // Em7
        [146.83, 174.61, 220.0, 261.63], // Dm7
        [130.81, 196.0, 246.94, 293.66], // Cmaj9
        [174.61, 220.0, 261.63, 329.63],
        [174.61, 207.65, 261.63, 311.13], // Fm7
        [164.81, 196.0, 246.94, 293.66],
        [110.0, 164.81, 196.0, 293.66],
      ],
      topNotes: [523.25, 587.33, 659.25, 783.99, 440.0],
      arpeggio: false,
    },
    piano: {
      intervalMs: 3100,
      filterHz: 1120,
      chords: [
        [146.83, 220.0, 261.63, 329.63], // Dm9
        [116.54, 174.61, 220.0, 261.63], // Bbmaj7
        [196.0, 233.08, 293.66, 349.23], // Gm7
        [110.0, 164.81, 220.0, 261.63],  // Am7
      ],
      topNotes: [440.0, 523.25, 587.33, 659.25],
      arpeggio: true,
    },
    citypop: {
      intervalMs: 2500,
      filterHz: 1350,
      chords: [
        [196.0, 246.94, 293.66, 369.99], // Gmaj7
        [185.0, 220.0, 277.18, 329.63],  // F#m7
        [164.81, 196.0, 246.94, 293.66], // Em7
        [146.83, 220.0, 277.18, 329.63], // Dmaj9
      ],
      topNotes: [587.33, 659.25, 739.99, 880.0],
      arpeggio: false,
    },
  };

  function createNoiseBuffers(audioCtx) {
    const length = audioCtx.sampleRate * 3;

    const wBuf = audioCtx.createBuffer(1, length, audioCtx.sampleRate);
    const wData = wBuf.getChannelData(0);
    for (let i = 0; i < length; i++) {
      wData[i] = Math.random() * 2 - 1;
    }

    const pBuf = audioCtx.createBuffer(1, length, audioCtx.sampleRate);
    const pData = pBuf.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      pData[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.045;
      b6 = white * 0.115926;
    }

    return { white: wBuf, pink: pBuf };
  }

  function playLofiChord() {
    if (!ctx || !bgmBus || !bgmEnabled) return;
    const ch = RADIO_CHANNELS[bgmChannel] || RADIO_CHANNELS.jazz;
    const now = ctx.currentTime;
    const chord = ch.chords[bgmStep % ch.chords.length];
    const chordFilter = ctx.createBiquadFilter();
    chordFilter.type = 'lowpass';
    chordFilter.frequency.value = ch.filterHz;
    chordFilter.Q.value = 0.7;
    chordFilter.connect(bgmBus);

    const strumStep = ch.arpeggio ? 0.24 : 0.042;
    const decaySec = ch.intervalMs / 1000 + 0.25;

    chord.forEach((freq, idx) => {
      const start = now + idx * strumStep + Math.random() * 0.015;
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      osc1.type = 'sine';
      osc2.type = 'triangle';
      const detune = (Math.random() - 0.5) * 6;
      osc1.frequency.value = freq;
      osc2.frequency.value = freq * 2;
      osc1.detune.value = detune;
      osc2.detune.value = -detune;

      const g1 = ctx.createGain();
      const g2 = ctx.createGain();
      g1.gain.setValueAtTime(0.0008, start);
      g1.gain.linearRampToValueAtTime(0.085, start + 0.08);
      g1.gain.exponentialRampToValueAtTime(0.001, start + decaySec);

      g2.gain.setValueAtTime(0.0005, start);
      g2.gain.linearRampToValueAtTime(bgmChannel === 'citypop' ? 0.028 : 0.016, start + 0.06);
      g2.gain.exponentialRampToValueAtTime(0.0006, start + decaySec * 0.55);

      osc1.connect(g1);
      osc2.connect(g2);
      g1.connect(chordFilter);
      g2.connect(chordFilter);

      osc1.start(start);
      osc2.start(start);
      osc1.stop(start + decaySec + 0.15);
      osc2.stop(start + decaySec * 0.65);
    });

    if (bgmStep % 2 === 1) {
      const melFreq = ch.topNotes[Math.floor(Math.random() * ch.topNotes.length)];
      const mStart = now + ch.intervalMs / 2400;
      const mOsc = ctx.createOscillator();
      mOsc.type = 'sine';
      mOsc.frequency.value = melFreq;
      const mGain = ctx.createGain();
      mGain.gain.setValueAtTime(0.0005, mStart);
      mGain.gain.linearRampToValueAtTime(0.045, mStart + 0.06);
      mGain.gain.exponentialRampToValueAtTime(0.0006, mStart + 1.8);
      mOsc.connect(mGain);
      mGain.connect(chordFilter);
      mOsc.start(mStart);
      mOsc.stop(mStart + 1.9);
    }

    bgmStep += 1;
  }

  function syncBgmLoop() {
    if (bgmTimer) {
      clearInterval(bgmTimer);
      bgmTimer = null;
    }
    if (ctx && bgmEnabled) {
      const ch = RADIO_CHANNELS[bgmChannel] || RADIO_CHANNELS.jazz;
      playLofiChord();
      bgmTimer = setInterval(playLofiChord, ch.intervalMs);
    }
  }

  function init() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      unlocked = true;
      return;
    }

    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    ctx = new AudioCtx();
    unlocked = true;

    const buffers = createNoiseBuffers(ctx);
    pinkBuffer = buffers.pink;
    whiteBuffer = buffers.white;

    masterGain = ctx.createGain();
    masterGain.gain.value = muted ? 0 : 1;
    masterGain.connect(ctx.destination);

    ambientBus = ctx.createGain();
    ambientBus.gain.value = ambientVol;
    ambientBus.connect(masterGain);

    sfxBus = ctx.createGain();
    sfxBus.gain.value = sfxVol;
    sfxBus.connect(masterGain);

    bgmBus = ctx.createGain();
    bgmBus.gain.value = bgmEnabled ? bgmVol : 0.0001;
    bgmBus.connect(masterGain);

    // --- Rooftop Evening Wind Bed ---
    const windSrc = ctx.createBufferSource();
    windSrc.buffer = pinkBuffer;
    windSrc.loop = true;

    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'lowpass';
    windFilter.frequency.value = 340;
    windFilter.Q.value = 1.4;

    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.11;
    const lfoDepth = ctx.createGain();
    lfoDepth.gain.value = 135;
    lfo.connect(lfoDepth);
    lfoDepth.connect(windFilter.frequency);
    lfo.start();

    windGain = ctx.createGain();
    windGain.gain.value = 0.42;

    windSrc.connect(windFilter);
    windFilter.connect(windGain);
    windGain.connect(ambientBus);
    windSrc.start();

    // --- Rain Ambience Layer ---
    const rainSrc = ctx.createBufferSource();
    rainSrc.buffer = pinkBuffer;
    rainSrc.loop = true;

    const rainBP = ctx.createBiquadFilter();
    rainBP.type = 'bandpass';
    rainBP.frequency.value = 1350;
    rainBP.Q.value = 0.65;

    const rainLP = ctx.createBiquadFilter();
    rainLP.type = 'lowpass';
    rainLP.frequency.value = 3800;

    rainGain = ctx.createGain();
    rainGain.gain.value = currentMood === 'rainy' ? 0.55 : 0.0001;

    rainSrc.connect(rainBP);
    rainBP.connect(rainLP);
    rainLP.connect(rainGain);
    rainGain.connect(ambientBus);
    rainSrc.start();

    // --- Rolling Ocean Waves Layer (for dawn ocean mood) ---
    const oceanSrc = ctx.createBufferSource();
    oceanSrc.buffer = pinkBuffer;
    oceanSrc.loop = true;

    const oceanFilter = ctx.createBiquadFilter();
    oceanFilter.type = 'lowpass';
    oceanFilter.frequency.value = 460;
    oceanFilter.Q.value = 0.9;

    const waveLfo = ctx.createOscillator();
    waveLfo.frequency.value = 0.14; // ~7-second calm rolling wave cycle
    const waveFreqDepth = ctx.createGain();
    waveFreqDepth.gain.value = 260;
    waveLfo.connect(waveFreqDepth);
    waveFreqDepth.connect(oceanFilter.frequency);

    const waveSwell = ctx.createGain();
    waveSwell.gain.value = 0.48;
    const waveAmpDepth = ctx.createGain();
    waveAmpDepth.gain.value = 0.28;
    waveLfo.connect(waveAmpDepth);
    waveAmpDepth.connect(waveSwell.gain);
    waveLfo.start();

    oceanGain = ctx.createGain();
    oceanGain.gain.value = currentMood === 'ocean' ? 0.72 : 0.0001;

    oceanSrc.connect(oceanFilter);
    oceanFilter.connect(waveSwell);
    waveSwell.connect(oceanGain);
    oceanGain.connect(ambientBus);
    oceanSrc.start();

    applyMoodMix();
    if (bgmEnabled) syncBgmLoop();
  }

  function applyMoodMix() {
    if (!ctx || !windGain || !rainGain || !oceanGain) return;
    const now = ctx.currentTime;
    if (currentMood === 'rainy') {
      windGain.gain.setTargetAtTime(0.3, now, 0.45);
      rainGain.gain.setTargetAtTime(0.62, now, 0.45);
      oceanGain.gain.setTargetAtTime(0.0001, now, 0.45);
    } else if (currentMood === 'ocean') {
      windGain.gain.setTargetAtTime(0.24, now, 0.45);
      rainGain.gain.setTargetAtTime(0.0001, now, 0.45);
      oceanGain.gain.setTargetAtTime(0.75, now, 0.45);
    } else if (currentMood === 'snow') {
      windGain.gain.setTargetAtTime(0.28, now, 0.45);
      rainGain.gain.setTargetAtTime(0.0001, now, 0.45);
      oceanGain.gain.setTargetAtTime(0.0001, now, 0.45);
    } else if (currentMood === 'night') {
      windGain.gain.setTargetAtTime(0.34, now, 0.45);
      rainGain.gain.setTargetAtTime(0.0001, now, 0.45);
      oceanGain.gain.setTargetAtTime(0.0001, now, 0.45);
    } else {
      windGain.gain.setTargetAtTime(0.45, now, 0.45);
      rainGain.gain.setTargetAtTime(0.0001, now, 0.45);
      oceanGain.gain.setTargetAtTime(0.0001, now, 0.45);
    }
  }

  function setMood(mood) {
    currentMood = mood;
    applyMoodMix();
  }

  function setMuted(isMuted) {
    muted = isMuted;
    if (ctx && masterGain) {
      masterGain.gain.setTargetAtTime(muted ? 0 : 1, ctx.currentTime, 0.08);
    }
  }

  function setAmbientVolume(v) {
    ambientVol = v;
    if (ctx && ambientBus) {
      ambientBus.gain.setTargetAtTime(ambientVol, ctx.currentTime, 0.08);
    }
  }

  function setSfxVolume(v) {
    sfxVol = v;
    if (ctx && sfxBus) {
      sfxBus.gain.setTargetAtTime(sfxVol, ctx.currentTime, 0.08);
    }
  }

  function setBgmEnabled(enabled) {
    bgmEnabled = Boolean(enabled);
    if (ctx && bgmBus) {
      bgmBus.gain.setTargetAtTime(bgmEnabled ? bgmVol : 0.0001, ctx.currentTime, 0.25);
      syncBgmLoop();
    }
  }

  function setBgmChannel(channel) {
    if (RADIO_CHANNELS[channel]) {
      bgmChannel = channel;
      bgmStep = 0;
      if (ctx && bgmEnabled) syncBgmLoop();
    }
  }

  function setBgmVolume(v) {
    bgmVol = v;
    if (ctx && bgmBus && bgmEnabled) {
      bgmBus.gain.setTargetAtTime(bgmVol, ctx.currentTime, 0.08);
    }
  }

  function playLighter() {
    init();
    if (!ctx || !sfxBus) return;
    const now = ctx.currentTime;

    const spark = ctx.createBufferSource();
    spark.buffer = whiteBuffer;
    const sparkFilter = ctx.createBiquadFilter();
    sparkFilter.type = 'bandpass';
    sparkFilter.frequency.value = 3800;
    sparkFilter.Q.value = 2.2;
    const sparkGain = ctx.createGain();
    sparkGain.gain.setValueAtTime(0.001, now);
    sparkGain.gain.exponentialRampToValueAtTime(0.38, now + 0.008);
    sparkGain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);

    spark.connect(sparkFilter);
    sparkFilter.connect(sparkGain);
    sparkGain.connect(sfxBus);
    spark.start(now);
    spark.stop(now + 0.06);

    const flame = ctx.createBufferSource();
    flame.buffer = pinkBuffer;
    const flameFilter = ctx.createBiquadFilter();
    flameFilter.type = 'bandpass';
    flameFilter.frequency.setValueAtTime(520, now + 0.04);
    flameFilter.frequency.exponentialRampToValueAtTime(220, now + 0.34);
    flameFilter.Q.value = 1.0;

    const flameGain = ctx.createGain();
    flameGain.gain.setValueAtTime(0.001, now + 0.035);
    flameGain.gain.linearRampToValueAtTime(0.55, now + 0.09);
    flameGain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);

    flame.connect(flameFilter);
    flameFilter.connect(flameGain);
    flameGain.connect(sfxBus);
    flame.start(now + 0.03);
    flame.stop(now + 0.38);
  }

  function triggerEmberPop() {
    if (!ctx || !sfxBus || !inhaleNodes) return;
    const now = ctx.currentTime;
    const pop = ctx.createBufferSource();
    pop.buffer = whiteBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 2200 + Math.random() * 2400;
    bp.Q.value = 3.2;

    const g = ctx.createGain();
    const peak = 0.04 + Math.random() * 0.09;
    g.gain.setValueAtTime(0.001, now);
    g.gain.exponentialRampToValueAtTime(peak, now + 0.005);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.025 + Math.random() * 0.02);

    pop.connect(bp);
    bp.connect(g);
    g.connect(sfxBus);
    pop.start(now);
    pop.stop(now + 0.06);
  }

  function startInhale(itemType = 'classic') {
    init();
    if (!ctx || !sfxBus) return;
    stopInhale();

    const isQuiet = itemType === 'coffee' || itemType === 'lollipop';
    const isVape = itemType === 'vape';
    const isCigar = itemType === 'cigar';

    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = pinkBuffer;
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    if (isVape) {
      filter.frequency.setValueAtTime(1600, now);
      filter.frequency.linearRampToValueAtTime(2200, now + 2.2);
      filter.Q.value = 1.4;
    } else if (isCigar) {
      filter.frequency.setValueAtTime(640, now);
      filter.frequency.linearRampToValueAtTime(920, now + 2.2);
      filter.Q.value = 1.0;
    } else {
      filter.frequency.setValueAtTime(isQuiet ? 540 : 880, now);
      filter.frequency.linearRampToValueAtTime(isQuiet ? 420 : 1250, now + 2.2);
      filter.Q.value = isQuiet ? 1.8 : 1.1;
    }

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(isQuiet ? 0.14 : isVape ? 0.2 : 0.24, now + 0.25);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(sfxBus);
    src.start(now);

    inhaleNodes = { src, gain };

    if (!isQuiet && !isVape) {
      const schedulePop = () => {
        if (!inhaleNodes) return;
        triggerEmberPop();
        crackleTimer = setTimeout(schedulePop, 45 + Math.random() * 75);
      };
      crackleTimer = setTimeout(schedulePop, 70);
    }
  }

  function stopInhale() {
    if (crackleTimer) {
      clearTimeout(crackleTimer);
      crackleTimer = null;
    }
    if (!inhaleNodes || !ctx) {
      inhaleNodes = null;
      return;
    }
    const { src, gain } = inhaleNodes;
    inhaleNodes = null;
    const now = ctx.currentTime;
    try {
      gain.gain.cancelScheduledValues(now);
      gain.gain.setTargetAtTime(0.0001, now, 0.06);
      src.stop(now + 0.22);
    } catch {
      // ignore
    }
  }

  function playExhale(strength = 1) {
    init();
    if (!ctx || !sfxBus) return;
    const now = ctx.currentTime;
    const dur = 1.0 + strength * 0.75;

    const src = ctx.createBufferSource();
    src.buffer = pinkBuffer;
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(760, now);
    filter.frequency.exponentialRampToValueAtTime(240, now + dur);
    filter.Q.value = 0.9;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.28 * Math.max(0.45, strength), now + 0.18);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(sfxBus);
    src.start(now);
    src.stop(now + dur + 0.05);
  }

  function playAshTap() {
    init();
    if (!ctx || !sfxBus) return;
    const now = ctx.currentTime;

    [580, 1140].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.85, now + 0.08);

      const g = ctx.createGain();
      g.gain.setValueAtTime(i === 0 ? 0.14 : 0.06, now);
      g.gain.exponentialRampToValueAtTime(0.0008, now + 0.09);

      osc.connect(g);
      g.connect(sfxBus);
      osc.start(now);
      osc.stop(now + 0.1);
    });
  }

  // Cute gentle pop when clicking a companion to say hi
  function playGreetPop() {
    init();
    if (!ctx || !sfxBus) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(640, now + 0.09);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.11, now + 0.015);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(g);
    g.connect(sfxBus);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  // Cute soft meow when petting the rooftop bench cat
  function playCatMeow() {
    init();
    if (!ctx || !sfxBus) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(760, now + 0.08);
    osc.frequency.exponentialRampToValueAtTime(490, now + 0.28);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 1400;

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.11, now + 0.04);
    g.gain.exponentialRampToValueAtTime(0.0008, now + 0.3);

    osc.connect(filter);
    filter.connect(g);
    g.connect(sfxBus);
    osc.start(now);
    osc.stop(now + 0.32);
  }

  // Refreshing '톡!' menthol capsule snap + icy chime
  function playCapsulePop() {
    init();
    if (!ctx || !sfxBus) return;
    const now = ctx.currentTime;

    const snap = ctx.createOscillator();
    snap.type = 'triangle';
    snap.frequency.setValueAtTime(1450, now);
    snap.frequency.exponentialRampToValueAtTime(320, now + 0.045);
    const sg = ctx.createGain();
    sg.gain.setValueAtTime(0.28, now);
    sg.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
    snap.connect(sg);
    sg.connect(sfxBus);
    snap.start(now);
    snap.stop(now + 0.06);

    [1174.66, 1567.98].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const g = ctx.createGain();
      const t = now + 0.03 + i * 0.05;
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.08, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0008, t + 0.35);
      osc.connect(g);
      g.connect(sfxBus);
      osc.start(t);
      osc.stop(t + 0.38);
    });
  }

  // Cute sweet sparkle chime for lollipop
  function playSweetSparkle() {
    init();
    if (!ctx || !sfxBus) return;
    const now = ctx.currentTime;
    [880, 1108.73, 1318.51].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const g = ctx.createGain();
      const t = now + i * 0.06;
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.07, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0008, t + 0.4);
      osc.connect(g);
      g.connect(sfxBus);
      osc.start(t);
      osc.stop(t + 0.42);
    });
  }

  // Cheerful clink sound for coffee cheers!
  function playCheersClink() {
    init();
    if (!ctx || !sfxBus) return;
    const now = ctx.currentTime;
    [1380, 2120].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const g = ctx.createGain();
      g.gain.setValueAtTime(i === 0 ? 0.14 : 0.07, now);
      g.gain.exponentialRampToValueAtTime(0.0008, now + 0.28);
      osc.connect(g);
      g.connect(sfxBus);
      osc.start(now);
      osc.stop(now + 0.3);
    });
  }

  // Ashtray toss goal chime (scales slightly with combo!)
  function playTossGoal(combo = 1) {
    init();
    if (!ctx || !sfxBus) return;
    const now = ctx.currentTime;
    const boost = Math.min(combo - 1, 6) * 0.06;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.value = freq * (1 + boost);
      const g = ctx.createGain();
      const t = now + idx * 0.055;
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.11, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0008, t + 0.42);
      osc.connect(g);
      g.connect(sfxBus);
      osc.start(t);
      osc.stop(t + 0.45);
    });
  }

  // Soft comical bounce when missing the ashtray rim
  function playTossMiss() {
    init();
    if (!ctx || !sfxBus) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(360, now);
    osc.frequency.exponentialRampToValueAtTime(175, now + 0.16);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.12, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(g);
    g.connect(sfxBus);
    osc.start(now);
    osc.stop(now + 0.2);
  }

  function playFinishChime() {
    init();
    if (!ctx || !sfxBus) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99];

    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;

      const g = ctx.createGain();
      const t = now + idx * 0.11;
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.11, t + 0.025);
      g.gain.exponentialRampToValueAtTime(0.0008, t + 0.85);

      osc.connect(g);
      g.connect(sfxBus);
      osc.start(t);
      osc.stop(t + 0.9);
    });
  }

  // Calm bell chime for 5-minute break timer completion
  function playTimerBell() {
    init();
    if (!ctx || !sfxBus) return;
    const now = ctx.currentTime;
    const notes = [587.33, 880.0]; // D5 -> A5
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const g = ctx.createGain();
      const t = now + idx * 0.22;
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.14, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0006, t + 1.4);
      osc.connect(g);
      g.connect(sfxBus);
      osc.start(t);
      osc.stop(t + 1.5);
    });
  }

  return {
    unlock: init,
    isUnlocked: () => unlocked,
    setMood,
    setMuted,
    setAmbientVolume,
    setSfxVolume,
    setBgmEnabled,
    setBgmChannel,
    setBgmVolume,
    playLighter,
    startInhale,
    stopInhale,
    playExhale,
    playAshTap,
    playGreetPop,
    playCatMeow,
    playCapsulePop,
    playSweetSparkle,
    playCheersClink,
    playTossGoal,
    playTossMiss,
    playFinishChime,
    playTimerBell,
  };
}
