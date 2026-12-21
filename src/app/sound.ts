let context: AudioContext | null = null

/** Korte toon na een antwoord, zoals in het prototype. Doet niets als geluid niet kan. */
export function beep(good: boolean): void {
  try {
    context ??= new AudioContext()
    const notes = good ? [660, 880] : [300, 220]
    notes.forEach((frequency, i) => {
      const osc = context!.createOscillator()
      const gain = context!.createGain()
      osc.type = good ? 'triangle' : 'sine'
      osc.frequency.value = frequency
      const t = context!.currentTime + i * 0.11
      gain.gain.setValueAtTime(0.0001, t)
      gain.gain.exponentialRampToValueAtTime(0.25, t + 0.02)
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.18)
      osc.connect(gain).connect(context!.destination)
      osc.start(t)
      osc.stop(t + 0.2)
    })
  } catch {
    // Geen geluid beschikbaar.
  }
}

/** Op de iPad mag geluid pas na een tik starten. */
export function unlockSound(): void {
  try {
    context ??= new AudioContext()
    void context.resume()
  } catch {
    // Geen geluid beschikbaar.
  }
}
