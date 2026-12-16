// Voices may arrive asynchronously on the first visit; Chrome also needs
// repeated getVoices() calls before the list populates.
export async function findVoice(locale: string) {
  const synth = window.speechSynthesis;
  const normalize = (tag: string) => tag.replaceAll('_', '-').toLowerCase();
  const target = normalize(locale);
  const match = () => {
    const voices = synth.getVoices();
    return voices.find((v) => normalize(v.lang) === target)
      ?? voices.find((v) => normalize(v.lang).split('-')[0] === target.split('-')[0]);
  };
  const deadline = Date.now() + 8000;
  let voice = match();
  while (!voice && Date.now() < deadline) {
    await new Promise((resolve) => setTimeout(resolve, 250));
    voice = match();
  }
  return voice;
}
