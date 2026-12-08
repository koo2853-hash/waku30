// ============================================================================
// POCKET STRIDE 30 — 8-Bit Web Audio Chiptune SFX Engine
// ============================================================================
(function (global) {
  'use strict';

  let ctx = null;
  let enabled = true;

  function ensureCtx() {
    if (!enabled) return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function tone(freq, startOffset, duration, type, volume) {
    const ac = ensureCtx();
    if (!ac) return;
    const now = ac.currentTime + (startOffset || 0);
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type || 'square';
    osc.frequency.setValueAtTime(freq, now);

    const vol = volume !== undefined ? volume : 0.06;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  const SFX = {
    isEnabled: () => enabled,
    setEnabled: (v) => { enabled = !!v; },

    beep() {
      tone(880, 0, 0.06, 'square', 0.05);
    },
    confirm() {
      tone(660, 0, 0.055, 'square', 0.05);
      tone(990, 0.055, 0.09, 'square', 0.06);
    },
    cancel() {
      tone(440, 0, 0.06, 'square', 0.05);
      tone(310, 0.06, 0.09, 'square', 0.05);
    },
    pet() {
      tone(784, 0, 0.06, 'triangle', 0.08);
      tone(1046, 0.06, 0.07, 'triangle', 0.08);
      tone(1318, 0.13, 0.12, 'triangle', 0.09);
    },
    eat() {
      tone(380, 0, 0.06, 'square', 0.05);
      tone(520, 0.09, 0.06, 'square', 0.05);
      tone(420, 0.18, 0.06, 'square', 0.05);
      tone(640, 0.27, 0.09, 'square', 0.06);
    },
    clean() {
      const notes = [523, 659, 784, 1046, 1318];
      notes.forEach((n, i) => tone(n, i * 0.05, 0.08, 'triangle', 0.07));
    },
    poop() {
      tone(260, 0, 0.08, 'sawtooth', 0.05);
      tone(180, 0.08, 0.14, 'sawtooth', 0.05);
    },
    sticker() {
      tone(988, 0, 0.04, 'triangle', 0.07);
      tone(1480, 0.04, 0.08, 'triangle', 0.07);
    },
    coin() {
      tone(988, 0, 0.06, 'square', 0.05);
      tone(1319, 0.06, 0.16, 'square', 0.06);
    },
    gachaCrank() {
      [280, 340, 400, 480, 560].forEach((n, i) => tone(n, i * 0.07, 0.06, 'square', 0.05));
    },
    gachaWin(rarity) {
      if (rarity === 'SSR' || rarity === 'SR') {
        const notes = [523, 659, 784, 1046, 988, 1046, 1319, 1568];
        notes.forEach((n, i) => tone(n, i * 0.075, 0.14, 'square', 0.06));
      } else {
        [523, 659, 784, 1046].forEach((n, i) => tone(n, i * 0.07, 0.1, 'square', 0.05));
      }
    },
    evolveBuild() {
      const seq = [330, 392, 330, 440, 392, 494, 440, 587, 523, 659, 587, 784];
      seq.forEach((n, i) => tone(n, i * 0.11, 0.09, 'square', 0.055));
    },
    evolveFanfare() {
      const seq = [
        [523, 0, 0.1],
        [659, 0.11, 0.1],
        [784, 0.22, 0.1],
        [1046, 0.34, 0.22],
        [988, 0.58, 0.1],
        [1046, 0.7, 0.42],
      ];
      seq.forEach(([f, t, d]) => tone(f, t, d, 'square', 0.065));
    },
    darkEvolve() {
      const seq = [294, 277, 262, 233, 196, 147];
      seq.forEach((n, i) => tone(n, i * 0.14, 0.16, 'sawtooth', 0.06));
    },
    fail() {
      tone(330, 0, 0.12, 'sawtooth', 0.05);
      tone(247, 0.13, 0.2, 'sawtooth', 0.05);
    },
  };

  global.PocketSFX = SFX;
})(window);
