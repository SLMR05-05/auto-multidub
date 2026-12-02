// Split narration into sentence-sized utterances. Chrome mobile truncates long
// speechSynthesis utterances (~15s), so keep each chunk under ~190 chars.
export const TTS_CHUNK_LIMIT = 190;

export function splitSpeech(text: string): string[] {
  const sentences = text.replace(/\s+/g, ' ').match(/[^.!?…]+[.!?…]*/g) ?? [text];
  const chunks: string[] = [];
  let current = '';
  for (const raw of sentences) {
    const sentence = raw.trim();
    if (!sentence) continue;
    if (sentence.length > TTS_CHUNK_LIMIT) {
      if (current) { chunks.push(current); current = ''; }
      for (let i = 0; i < sentence.length; i += TTS_CHUNK_LIMIT) {
        chunks.push(sentence.slice(i, i + TTS_CHUNK_LIMIT).trim());
      }
      continue;
    }
    if (current && (current + ' ' + sentence).length > TTS_CHUNK_LIMIT) {
      chunks.push(current);
      current = sentence;
    } else {
      current = current ? `${current} ${sentence}` : sentence;
    }
  }
  if (current) chunks.push(current);
  return chunks.filter(Boolean);
}
