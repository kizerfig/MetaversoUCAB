/**
 * Pequeño sintetizador de efectos retro con Web Audio API (cero archivos de audio externos).
 * Mantiene el mismo estilo ligero del motorAudioPixel de Biblioteca.
 */
class MotorAudioKits {
  private ctx: AudioContext | null = null;

  private obtenerContexto(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private tono(
    frecuenciaInicio: number,
    frecuenciaFin: number,
    duracion: number,
    tipo: OscillatorType,
    volumen = 0.08,
    retraso = 0
  ): void {
    const ctx = this.obtenerContexto();
    if (!ctx) return;

    const ahora = ctx.currentTime + retraso;
    const osc = ctx.createOscillator();
    const gan = ctx.createGain();
    osc.type = tipo;
    osc.frequency.setValueAtTime(frecuenciaInicio, ahora);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, frecuenciaFin), ahora + duracion);

    gan.gain.setValueAtTime(0.001, ahora);
    gan.gain.linearRampToValueAtTime(volumen, ahora + 0.015);
    gan.gain.exponentialRampToValueAtTime(0.001, ahora + duracion);

    osc.connect(gan);
    gan.connect(ctx.destination);
    osc.start(ahora);
    osc.stop(ahora + duracion + 0.02);
  }

  public agarrar(): void {
    this.tono(320, 520, 0.08, 'triangle', 0.07);
  }

  public acierto(): void {
    this.tono(523, 659, 0.11, 'square', 0.045, 0);
    this.tono(659, 784, 0.14, 'square', 0.045, 0.08);
  }

  public error(): void {
    this.tono(210, 130, 0.18, 'sawtooth', 0.05);
  }

  public cajaCerrada(): void {
    this.tono(440, 554, 0.1, 'triangle', 0.075, 0);
    this.tono(554, 659, 0.1, 'triangle', 0.075, 0.08);
    this.tono(659, 880, 0.22, 'triangle', 0.085, 0.16);
  }

  public victoria(): void {
    this.tono(523, 523, 0.1, 'square', 0.04, 0);
    this.tono(659, 659, 0.1, 'square', 0.04, 0.1);
    this.tono(784, 784, 0.12, 'square', 0.04, 0.2);
    this.tono(1046, 1046, 0.3, 'square', 0.05, 0.32);
  }
}

export const audioKits = new MotorAudioKits();
