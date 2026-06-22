export function useSpeech() {
  function speak(...parts: string[]) {
    if (!('speechSynthesis' in window)) return
    window.speechSynthesis.cancel()
    const u = new SpeechSynthesisUtterance(parts.join(' '))
    u.lang = 'de-DE'
    u.rate = 0.95
    window.speechSynthesis.speak(u)
  }

  function stop() {
    window.speechSynthesis?.cancel()
  }

  return { speak, stop }
}
