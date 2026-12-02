import assert from 'node:assert/strict';
import { splitSpeech, TTS_CHUNK_LIMIT } from './ttsChunk.ts';

const short = 'Xin chào quý khách. Đây là Bến Nhà Rồng!';
assert.deepEqual(splitSpeech(short), [short]);

const long = 'Một câu rất dài không có dấu chấm ' + 'từ '.repeat(120);
const longChunks = splitSpeech(long);
assert.ok(longChunks.length > 1, 'long text must be split');
assert.ok(longChunks.every((c) => c.length <= TTS_CHUNK_LIMIT), 'each chunk <= limit');

const multi = 'Câu một. Câu hai! Câu ba?';
const multiChunks = splitSpeech(multi);
assert.equal(multiChunks.join(' ').replace(/\s+/g, ' ').trim(), multi);

assert.deepEqual(splitSpeech('   '), []);

console.log('[PASS] ttsChunk: split, limit, join, empty');
