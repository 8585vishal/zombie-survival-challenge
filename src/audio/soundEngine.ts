import { Howl, Howler } from 'howler';
import { SurfaceType, WeaponId } from '../types/game';

function buildWavDataUri(samples: Float32Array, sampleRate = 22050): string {
  const numSamples = samples.length;
  const buffer = new ArrayBuffer(44 + numSamples * 2);
  const view = new DataView(buffer);

  const writeStr = (offset: number, s: string) => {
    for (let i = 0; i < s.length; i++) view.setUint8(offset + i, s.charCodeAt(i));
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + numSamples * 2, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, numSamples * 2, true);

  let idx = 44;
  for (let i = 0; i < numSamples; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(idx, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    idx += 2;
  }

  const bytes = new Uint8Array(buffer);
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return `data:audio/wav;base64,${btoa(binary)}`;
}

function synthTone(
  duration: number,
  fn: (t: number, i: number, sr: number) => number,
  sampleRate = 22050
): string {
  const len = Math.max(128, Math.floor(duration * sampleRate));
  const out = new Float32Array(len);
  const fade = Math.min(len / 4, Math.floor(0.005 * sampleRate));
  for (let i = 0; i < len; i++) {
    const t = i / len;
    const env = Math.min(i / Math.max(1, fade), (len - 1 - i) / Math.max(1, fade), 1);
    out[i] = fn(t, i, sampleRate) * env;
  }
  return buildWavDataUri(out, sampleRate);
}

class SoundEngine {
  private initialized = false;
  private musicVol = 0.45;
  private sfxVol = 0.75;
  private muted = false;
  private rainActive = false;

  private musicHowl: Howl | null = null;
  private windHowl: Howl | null = null;
  private rainHowl: Howl | null = null;
  private sfx: Record<string, Howl> = {};

  init() {
    if (this.initialized) return;
    this.initialized = true;

    try {
      const musicUri = synthTone(6.0, (t, i, sr) => {
        const drone = Math.sin(2 * Math.PI * 55 * (i / sr)) * 0.22 + Math.sin(2 * Math.PI * 82.4 * (i / sr)) * 0.14;
        const pulse = (0.5 + 0.5 * Math.sin(2 * Math.PI * 1.0 * t)) * Math.sin(2 * Math.PI * 110 * (i / sr)) * 0.08;
        const eerie = Math.sin(2 * Math.PI * 220 * (i / sr) + Math.sin(t * Math.PI * 4) * 1.5) * 0.04;
        return (drone + pulse + eerie) * 0.65;
      });

      let brown = 0;
      const windUri = synthTone(4.0, (t) => {
        brown = Math.max(-0.5, Math.min(0.5, brown * 0.985 + (Math.random() * 2 - 1) * 0.04));
        const gust = 0.55 + 0.45 * Math.sin(2 * Math.PI * t);
        return brown * gust * 0.55;
      });

      let rainLp = 0;
      const rainUri = synthTone(3.0, () => {
        const white = Math.random() * 2 - 1;
        rainLp = rainLp * 0.68 + white * 0.32;
        return rainLp * 0.38;
      });

      this.musicHowl = new Howl({ src: [musicUri], loop: true, volume: this.musicVol * 0.42 });
      this.windHowl = new Howl({ src: [windUri], loop: true, volume: this.sfxVol * 0.2 });
      this.rainHowl = new Howl({ src: [rainUri], loop: true, volume: 0 });

      this.sfx = {
        knife: new Howl({
          src: [synthTone(0.12, (t, i, sr) => Math.sin(2 * Math.PI * (650 - 450 * t) * (i / sr)) * 0.45 * (1 - t) + (Math.random() * 2 - 1) * 0.2 * (1 - t))],
          volume: this.sfxVol,
        }),
        pistol: new Howl({
          src: [synthTone(0.16, (t, i, sr) => ((Math.random() * 2 - 1) * 0.65 + Math.sin(2 * Math.PI * (240 - 180 * t) * (i / sr)) * 0.5) * Math.pow(1 - t, 2.2))],
          volume: this.sfxVol,
        }),
        shotgun: new Howl({
          src: [synthTone(0.28, (t, i, sr) => ((Math.random() * 2 - 1) * 0.8 + Math.sin(2 * Math.PI * (140 - 95 * t) * (i / sr)) * 0.65) * Math.pow(1 - t, 1.8))],
          volume: this.sfxVol,
        }),
        rifle: new Howl({
          src: [synthTone(0.11, (t, i, sr) => ((Math.random() * 2 - 1) * 0.55 + Math.sin(2 * Math.PI * (320 - 210 * t) * (i / sr)) * 0.45) * Math.pow(1 - t, 2.4))],
          volume: this.sfxVol,
        }),
        sniper: new Howl({
          src: [synthTone(0.36, (t, i, sr) => ((Math.random() * 2 - 1) * 0.85 + Math.sin(2 * Math.PI * (190 - 140 * t) * (i / sr)) * 0.7) * Math.pow(1 - t, 1.5))],
          volume: this.sfxVol,
        }),
        reload: new Howl({
          src: [synthTone(0.24, (t, i, sr) => (t < 0.35 || t > 0.65 ? Math.sin(2 * Math.PI * (t < 0.5 ? 620 : 880) * (i / sr)) * 0.35 : 0))],
          volume: this.sfxVol * 0.75,
        }),
        zombieGrowl: new Howl({
          src: [synthTone(0.46, (t, i, sr) => Math.sin(2 * Math.PI * (92 - 28 * t + Math.sin(t * 25) * 12) * (i / sr)) * 0.5 * (1 - t * 0.45))],
          volume: this.sfxVol * 0.65,
        }),
        zombieStep: new Howl({
          src: [synthTone(0.08, (t, i, sr) => Math.sin(2 * Math.PI * (78 - 30 * t) * (i / sr)) * 0.32 * (1 - t))],
          volume: this.sfxVol * 0.45,
        }),
        zombieHit: new Howl({
          src: [synthTone(0.1, (t, i, sr) => Math.sin(2 * Math.PI * (190 - 110 * t) * (i / sr)) * 0.55 * (1 - t))],
          volume: this.sfxVol * 0.7,
        }),
        playerHurt: new Howl({
          src: [synthTone(0.22, (t, i, sr) => (Math.sin(2 * Math.PI * (150 - 70 * t) * (i / sr)) + (Math.random() * 2 - 1) * 0.35) * 0.6 * (1 - t))],
          volume: this.sfxVol * 0.85,
        }),
        footstep: new Howl({
          src: [synthTone(0.07, (t) => (Math.random() * 2 - 1) * 0.25 * (1 - t))],
          volume: this.sfxVol * 0.4,
        }),
        step_asphalt: new Howl({
          src: [synthTone(0.065, (t, i, sr) => (Math.sin(2 * Math.PI * (155 - 80 * t) * (i / sr)) * 0.35 + (Math.random() * 2 - 1) * 0.3) * Math.pow(1 - t, 1.8))],
          volume: this.sfxVol * 0.42,
        }),
        step_concrete: new Howl({
          src: [synthTone(0.06, (t, i, sr) => (Math.sin(2 * Math.PI * (220 - 110 * t) * (i / sr)) * 0.4 + (Math.random() * 2 - 1) * 0.22) * Math.pow(1 - t, 2.0))],
          volume: this.sfxVol * 0.45,
        }),
        step_grass: new Howl({
          src: [synthTone(0.09, (t) => (Math.random() * 2 - 1) * 0.32 * Math.sin(t * Math.PI))],
          volume: this.sfxVol * 0.38,
        }),
        landThud: new Howl({
          src: [synthTone(0.14, (t, i, sr) => (Math.sin(2 * Math.PI * (85 - 45 * t) * (i / sr)) * 0.55 + (Math.random() * 2 - 1) * 0.28) * Math.pow(1 - t, 1.5))],
          volume: this.sfxVol * 0.65,
        }),
        dryFire: new Howl({
          src: [synthTone(0.045, (t, i, sr) => Math.sin(2 * Math.PI * 1450 * (i / sr)) * 0.28 * (1 - t))],
          volume: this.sfxVol * 0.6,
        }),
        shellClink: new Howl({
          src: [synthTone(0.07, (t, i, sr) => Math.sin(2 * Math.PI * (3400 - 400 * t) * (i / sr)) * 0.16 * Math.pow(1 - t, 2.2))],
          volume: this.sfxVol * 0.32,
        }),
        headshot: new Howl({
          src: [synthTone(0.11, (t, i, sr) => (Math.sin(2 * Math.PI * (1200 - 650 * t) * (i / sr)) * 0.42 + (Math.random() * 2 - 1) * 0.35) * (1 - t))],
          volume: this.sfxVol * 0.78,
        }),
        pickup: new Howl({
          src: [synthTone(0.18, (t, i, sr) => Math.sin(2 * Math.PI * (520 + 420 * t) * (i / sr)) * 0.4 * (1 - t * 0.5))],
          volume: this.sfxVol * 0.75,
        }),
        thunder: new Howl({
          src: [synthTone(1.4, (t, i, sr) => ((Math.random() * 2 - 1) * 0.7 + Math.sin(2 * Math.PI * (48 - 20 * t) * (i / sr)) * 0.5) * Math.pow(1 - t, 1.4))],
          volume: this.sfxVol * 0.7,
        }),
        distantScream: new Howl({
          src: [synthTone(0.85, (t, i, sr) => Math.sin(2 * Math.PI * (420 - 190 * t + Math.sin(t * 28) * 18) * (i / sr)) * 0.28 * Math.sin(t * Math.PI))],
          volume: this.sfxVol * 0.35,
        }),
        siren: new Howl({
          src: [synthTone(2.4, (t, i, sr) => Math.sin(2 * Math.PI * (440 + Math.sin(t * Math.PI * 2) * 180) * (i / sr)) * 0.34 * Math.sin(t * Math.PI))],
          volume: this.sfxVol * 0.48,
        }),
        radioStatic: new Howl({
          src: [synthTone(0.75, (t) => ((Math.random() * 2 - 1) * 0.35) * (t < 0.1 || t > 0.85 ? 0.2 : 1))],
          volume: this.sfxVol * 0.32,
        }),
        titleImpact: new Howl({
          src: [synthTone(1.1, (t, i, sr) => (Math.sin(2 * Math.PI * (72 - 36 * t) * (i / sr)) * 0.72 + (Math.random() * 2 - 1) * 0.25) * Math.pow(1 - t, 1.3))],
          volume: this.sfxVol * 0.75,
        }),
        uiClick: new Howl({
          src: [synthTone(0.04, (t, i, sr) => Math.sin(2 * Math.PI * 920 * (i / sr)) * 0.28 * (1 - t))],
          volume: this.sfxVol * 0.65,
        }),
        missionComplete: new Howl({
          src: [synthTone(0.55, (t, i, sr) => {
            const f = t < 0.33 ? 523.25 : t < 0.66 ? 659.25 : 783.99;
            return Math.sin(2 * Math.PI * f * (i / sr)) * 0.42 * (1 - t * 0.4);
          })],
          volume: this.sfxVol * 0.8,
        }),
      };

      // Configure 3D spatial panner attributes on world SFX
      for (const k of ['zombieGrowl', 'zombieStep', 'zombieHit', 'distantScream']) {
        this.sfx[k]?.pannerAttr({
          panningModel: 'HRTF',
          refDistance: 3,
          rolloffFactor: 1.2,
          distanceModel: 'inverse',
          maxDistance: 55,
        });
      }
    } catch {
      // Safe fallback
    }
  }

  updateListener(x: number, y: number, z: number, yaw: number) {
    try {
      Howler.pos(x, y, z);
      Howler.orientation(-Math.sin(yaw), 0, -Math.cos(yaw), 0, 1, 0);
    } catch {
      // Ignore if WebAudio spatial API unavailable
    }
  }

  setRainActive(active: boolean) {
    if (this.rainActive === active) return;
    this.rainActive = active;
    try {
      if (active) {
        if (this.rainHowl && !this.rainHowl.playing()) this.rainHowl.play();
        this.rainHowl?.volume(this.muted ? 0 : this.sfxVol * 0.28);
      } else {
        this.rainHowl?.volume(0);
      }
    } catch {
      // Ignore
    }
  }

  startAmbience() {
    this.init();
    try {
      if (this.musicHowl && !this.musicHowl.playing()) this.musicHowl.play();
      if (this.windHowl && !this.windHowl.playing()) this.windHowl.play();
    } catch {
      // Ignore
    }
  }

  resumeAudio() {
    try {
      if (Howler.ctx && Howler.ctx.state === 'suspended') {
        void Howler.ctx.resume();
      }
    } catch {
      // Ignore audio resume restrictions
    }
  }

  stopAmbience() {
    try {
      this.musicHowl?.stop();
      this.windHowl?.stop();
      this.rainHowl?.stop();
      this.rainActive = false;
    } catch {
      // Ignore
    }
  }

  setVolumes(music: number, sfx: number, muted: boolean) {
    this.musicVol = music;
    this.sfxVol = sfx;
    this.muted = muted;
    Howler.mute(muted);
    this.musicHowl?.volume(music * 0.42);
    this.windHowl?.volume(sfx * 0.2);
    this.rainHowl?.volume(this.rainActive && !muted ? sfx * 0.28 : 0);
    Object.entries(this.sfx).forEach(([k, h]) => {
      const mult = k === 'footstep' ? 0.4 : k === 'zombieStep' ? 0.45 : k === 'zombieGrowl' ? 0.65 : 0.85;
      h.volume(sfx * mult);
    });
  }

  playWeapon(weapon: WeaponId) {
    this.play(weapon);
  }

  playFootstep(surface: SurfaceType) {
    const key = surface === 'concrete' ? 'step_concrete' : surface === 'grass' ? 'step_grass' : 'step_asphalt';
    this.play(key);
  }

  playSpatial(key: string, x: number, y: number, z: number) {
    if (!this.initialized) this.init();
    if (this.muted) return;
    try {
      const h = this.sfx[key];
      if (h) {
        const id = h.play();
        h.pos(x, y, z, id);
        h.rate(0.92 + Math.random() * 0.16, id);
      }
    } catch {
      // Ignore
    }
  }

  play(key: string) {
    if (!this.initialized) this.init();
    if (this.muted) return;
    try {
      const h = this.sfx[key];
      if (h) {
        h.rate(0.94 + Math.random() * 0.12);
        h.play();
      }
    } catch {
      // Ignore
    }
  }
}

export const soundEngine = new SoundEngine();
