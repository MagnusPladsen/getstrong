export const REST_FINISHED_EVENT = 'rest-finished'

const BEEP_FREQUENCY_HZ = 880
const BEEP_DURATION_SEC = 0.15
const BEEP_GAP_SEC = 0.1

let audioContext: AudioContext | undefined

function getAudioContext(): AudioContext {
  audioContext ??= new AudioContext()
  return audioContext
}

function resumeContext(context: AudioContext) {
  void context.resume().catch(() => undefined)
}

export function unlockRestAudio(): void {
  try {
    const context = getAudioContext()
    // Runs on every tap: once sound is unlocked there is nothing left to do, so the tap is not held up.
    if (context.state === 'running') return
    resumeContext(context)
    const source = context.createBufferSource()
    source.buffer = context.createBuffer(1, 1, context.sampleRate)
    source.connect(context.destination)
    source.start()
  } catch {
    // Audio is unavailable; the alert falls back to vibration and flash.
  }
}

function playBeep(context: AudioContext, startTime: number) {
  const oscillator = context.createOscillator()
  oscillator.frequency.value = BEEP_FREQUENCY_HZ
  oscillator.connect(context.destination)
  oscillator.start(startTime)
  oscillator.stop(startTime + BEEP_DURATION_SEC)
}

function playTones() {
  try {
    const context = getAudioContext()
    resumeContext(context)
    playBeep(context, context.currentTime)
    playBeep(context, context.currentTime + BEEP_DURATION_SEC + BEEP_GAP_SEC)
  } catch {
    // Audio is unavailable or blocked; vibration and flash still run.
  }
}

function vibrate() {
  try {
    navigator.vibrate?.([200, 100, 200])
  } catch {
    // Vibration is unsupported (iOS).
  }
}

export function playRestAlert(): void {
  playTones()
  vibrate()
  window.dispatchEvent(new Event(REST_FINISHED_EVENT))
}
