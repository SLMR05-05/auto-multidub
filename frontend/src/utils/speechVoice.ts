// Voices may arrive asynchronously on the first visit.
export async function findVoice(locale: string) {
  const synth = window.speechSynthesis;
  const normalize = (tag: string) => tag.replaceAll('_', '-').toLowerCase();
  const target = normalize(locale);
  function match() {
    const voices = synth.getVoices();
    return voices.find(v => normalize(v.lang) === target)
      ?? voices.find(v => normalize(v.lang).split('-')[0] === target.split('-')[0]);
  }
  const voice = match();
  if (voice) return voice;
  return new Promise<SpeechSynthesisVoice | undefined>(resolve => {
    function finish() {
      window.clearTimeout(timeout);
      synth.removeEventListener('voiceschanged', changed);
      resolve(match());
    }
    function changed() { if (match()) finish(); }
    const timeout = window.setTimeout(finish, 1500);
    synth.addEventListener('voiceschanged', changed);
  });
}
