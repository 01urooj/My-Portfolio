import { useEffect, useRef, useState } from "react";
import { Music2, VolumeX } from "lucide-react";

const midi = (n: number) => 440 * 2 ** ((n - 69) / 12);

// A modern, soft "corporate ambient" loop in D major: Dmaj9 - Aadd9 - Bm7 - G6/9 at 92 BPM.
const BPM = 92;
const BEAT = 60 / BPM;
const EIGHTH = BEAT / 2;
const bars = [
  { root: 38, pad: [50, 54, 57, 61, 64], arp: [62, 66, 69, 73] },
  { root: 33, pad: [49, 52, 57, 59, 64], arp: [61, 64, 69, 71] },
  { root: 35, pad: [47, 54, 57, 59, 62], arp: [59, 62, 66, 69] },
  { root: 31, pad: [47, 50, 54, 57, 62], arp: [55, 59, 62, 66] },
];
const arpPattern = [0, 1, 2, 3, 2, 3, 1, 2];
// A short bell motif that appears every other loop (null = rest).
const motif: (number | null)[][] = [
  [78, null, null, 76, null, null, 74, null],
  [null, null, 76, null, null, null, null, null],
  [74, null, null, 71, null, null, 69, null],
  [null, null, 71, null, 74, null, null, null],
];

class AmbientPulse {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private padBus: GainNode | null = null;
  private keys: GainNode | null = null;
  private drums: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  private interval = 0;
  private stopTimer = 0;
  private step = 0;
  private nextTime = 0;
  private running = false;

  async start() {
    if (!this.ctx) this.build();
    const ctx = this.ctx!;
    window.clearTimeout(this.stopTimer);
    await ctx.resume();
    this.running = true;
    const now = ctx.currentTime;
    this.master!.gain.cancelScheduledValues(now);
    this.master!.gain.setValueAtTime(this.master!.gain.value, now);
    this.master!.gain.linearRampToValueAtTime(0.5, now + 2.5);
    this.step = 0;
    this.nextTime = now + 0.1;
    window.clearInterval(this.interval);
    this.interval = window.setInterval(() => this.schedule(), 25);
  }

  stop() {
    this.running = false;
    window.clearInterval(this.interval);
    if (!this.ctx || !this.master) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    this.master.gain.cancelScheduledValues(now);
    this.master.gain.setValueAtTime(this.master.gain.value, now);
    this.master.gain.linearRampToValueAtTime(0, now + 1.5);
    this.stopTimer = window.setTimeout(() => { if (!this.running) ctx.suspend(); }, 1700);
  }

  dispose() {
    this.stop();
    window.clearTimeout(this.stopTimer);
    this.ctx?.close();
    this.ctx = null;
  }

  private build() {
    const ctx = new AudioContext();
    const master = ctx.createGain();
    master.gain.value = 0;
    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -18; compressor.knee.value = 14; compressor.ratio.value = 3;
    compressor.attack.value = 0.02; compressor.release.value = 0.3;
    const output = ctx.createGain(); output.gain.value = 1.7;
    master.connect(compressor).connect(output).connect(ctx.destination);

    // Spacious reverb generated in code, so no audio files are needed.
    const reverb = ctx.createConvolver();
    const length = Math.floor(ctx.sampleRate * 3.2);
    const impulse = ctx.createBuffer(2, length, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const data = impulse.getChannelData(c);
      for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length) ** 2.8;
    }
    reverb.buffer = impulse;
    const wet = ctx.createGain(); wet.gain.value = 0.45;
    reverb.connect(wet).connect(master);

    // Warm pad with a slowly moving filter and a gentle rhythmic "pump".
    const padFilter = ctx.createBiquadFilter();
    padFilter.type = "lowpass"; padFilter.frequency.value = 950; padFilter.Q.value = 0.5;
    const padLfo = ctx.createOscillator(); padLfo.frequency.value = 0.07;
    const padLfoDepth = ctx.createGain(); padLfoDepth.gain.value = 350;
    padLfo.connect(padLfoDepth).connect(padFilter.frequency); padLfo.start();
    const padBus = ctx.createGain();
    padBus.connect(padFilter);
    padFilter.connect(master); padFilter.connect(reverb);

    // Soft piano with a dotted echo for a modern, airy feel.
    const keys = ctx.createGain();
    const echo = ctx.createDelay(2); echo.delayTime.value = EIGHTH * 3;
    const feedback = ctx.createGain(); feedback.gain.value = 0.28;
    const echoTone = ctx.createBiquadFilter(); echoTone.type = "lowpass"; echoTone.frequency.value = 2400;
    const echoLevel = ctx.createGain(); echoLevel.gain.value = 0.35;
    keys.connect(master); keys.connect(reverb);
    keys.connect(echo); echo.connect(echoTone).connect(feedback).connect(echo);
    echoTone.connect(echoLevel).connect(master);

    const drums = ctx.createGain(); drums.gain.value = 0.7;
    drums.connect(master);

    const noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const nd = noise.getChannelData(0);
    for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;

    this.ctx = ctx; this.master = master; this.padBus = padBus; this.keys = keys; this.drums = drums; this.noise = noise;
  }

  private schedule() {
    if (!this.running || !this.ctx) return;
    while (this.nextTime < this.ctx.currentTime + 0.15) {
      this.playStep(this.step, this.nextTime);
      this.nextTime += EIGHTH;
      this.step++;
    }
  }

  private playStep(step: number, time: number) {
    const pos = step % 8;
    const barIndex = Math.floor(step / 8) % bars.length;
    const bar = bars[barIndex];
    const loop = Math.floor(step / 32);

    if (pos === 0) { this.pad(bar.pad, time, BEAT * 4); this.sub(bar.root, time, BEAT * 3.8); }
    if (pos % 2 === 0) this.pump(time);
    if (loop > 0 && (pos === 0 || pos === 4)) this.kick(time);
    if (loop > 0) this.shaker(time, pos % 2 === 1 ? 0.03 : 0.016);
    this.piano(bar.arp[arpPattern[pos]], time, pos === 0 ? 0.075 : 0.055, 1.4);
    const bell = motif[barIndex][pos];
    if (bell && loop % 2 === 1) this.bell(bell, time);
  }

  private pad(notes: number[], time: number, length: number) {
    const ctx = this.ctx!;
    notes.forEach((note) => {
      [-7, 7].forEach((detune) => {
        const osc = ctx.createOscillator(); osc.type = "sawtooth";
        osc.frequency.value = midi(note); osc.detune.value = detune;
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.0001, time);
        gain.gain.exponentialRampToValueAtTime(0.012, time + 1.2);
        gain.gain.setValueAtTime(0.012, time + length - 0.3);
        gain.gain.exponentialRampToValueAtTime(0.0001, time + length + 1.2);
        osc.connect(gain).connect(this.padBus!);
        osc.start(time); osc.stop(time + length + 1.3);
      });
    });
  }

  // Ducks the pad on every beat for a smooth, modern pulse.
  private pump(time: number) {
    const g = this.padBus!.gain;
    g.setValueAtTime(0.5, time);
    g.linearRampToValueAtTime(1, time + BEAT * 0.45);
  }

  private piano(note: number, time: number, level: number, length: number) {
    const ctx = this.ctx!;
    const filter = ctx.createBiquadFilter(); filter.type = "lowpass"; filter.frequency.value = 2600;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(level, time + 0.008);
    gain.gain.exponentialRampToValueAtTime(level * 0.3, time + 0.35);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + length);
    filter.connect(gain).connect(this.keys!);
    [[1, "triangle", 1], [2, "sine", 0.3], [3, "sine", 0.08]].forEach(([ratio, type, amount]) => {
      const osc = ctx.createOscillator(); osc.type = type as OscillatorType;
      osc.frequency.value = midi(note) * (ratio as number);
      const partial = ctx.createGain(); partial.gain.value = amount as number;
      osc.connect(partial).connect(filter);
      osc.start(time); osc.stop(time + length + 0.05);
    });
  }

  private bell(note: number, time: number) {
    const ctx = this.ctx!;
    [[1, 0.06], [2.76, 0.012]].forEach(([ratio, level]) => {
      const osc = ctx.createOscillator(); osc.type = "sine"; osc.frequency.value = midi(note) * ratio;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.exponentialRampToValueAtTime(level, time + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + 2.2);
      osc.connect(gain).connect(this.keys!);
      osc.start(time); osc.stop(time + 2.3);
    });
  }

  private sub(note: number, time: number, length: number) {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator(); osc.type = "sine"; osc.frequency.value = midi(note + 12);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(0.16, time + 0.15);
    gain.gain.setValueAtTime(0.16, time + length - 0.4);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + length);
    osc.connect(gain).connect(this.master!);
    osc.start(time); osc.stop(time + length + 0.05);
  }

  private kick(time: number) {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator(); osc.type = "sine";
    osc.frequency.setValueAtTime(95, time);
    osc.frequency.exponentialRampToValueAtTime(42, time + 0.16);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(0.32, time + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.34);
    osc.connect(gain).connect(this.drums!);
    osc.start(time); osc.stop(time + 0.36);
  }

  private shaker(time: number, level: number) {
    const ctx = this.ctx!;
    const src = ctx.createBufferSource(); src.buffer = this.noise;
    const filter = ctx.createBiquadFilter(); filter.type = "highpass"; filter.frequency.value = 7500;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(level, time + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.07);
    src.connect(filter).connect(gain).connect(this.drums!);
    src.start(time, Math.random() * 0.5); src.stop(time + 0.09);
  }
}

export default function MusicToggle({ compact = false }: { compact?: boolean }) {
  const engine = useRef<AmbientPulse | null>(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => () => engine.current?.dispose(), []);

  const toggle = async () => {
    if (!engine.current) engine.current = new AmbientPulse();
    if (playing) {
      engine.current.stop();
      setPlaying(false);
    } else {
      try {
        await engine.current.start();
        setPlaying(true);
      } catch {
        setPlaying(false);
      }
    }
  };

  return (
    <button
      type="button"
      className={`music-toggle ${playing ? "is-playing" : ""} ${compact ? "compact" : ""}`}
      onClick={toggle}
      aria-pressed={playing}
      aria-label={playing ? "Pause music" : "Play music"}
      title={playing ? "Pause music" : "Play music"}
    >
      <span className="music-icon">{playing ? <Music2 size={15} /> : <VolumeX size={15} />}</span>
      <span className="eq" aria-hidden="true"><i /><i /><i /><i /></span>
      {!compact && <span className="music-label">{playing ? "Playing" : "Music"}</span>}
    </button>
  );
}
