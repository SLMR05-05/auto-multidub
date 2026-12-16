"""Local speech-to-text via faster-whisper. Usage: stt_transcribe.py <audio_path> [lang] [model]"""
import os
import sys

def main() -> int:
    if len(sys.argv) < 2:
        print("usage: stt_transcribe.py <audio_path> [lang] [model]", file=sys.stderr)
        return 2
    audio_path = sys.argv[1]
    lang = sys.argv[2] if len(sys.argv) > 2 and sys.argv[2] != "auto" else None
    model_name = sys.argv[3] if len(sys.argv) > 3 else os.environ.get("APP_STT_MODEL", "base")
    from faster_whisper import WhisperModel
    model = WhisperModel(model_name, device="cpu", compute_type="int8")
    # Decode manually: faster-whisper's bundled decoder breaks with newer PyAV builds.
    import av
    import numpy as np
    resampler = av.audio.resampler.AudioResampler(format="fltp", layout="mono", rate=16000)
    chunks = []
    with av.open(audio_path) as container:
        for frame in container.decode(audio=0):
            for resampled in resampler.resample(frame):
                chunks.append(resampled.to_ndarray().reshape(-1))
        for resampled in resampler.resample(None):
            chunks.append(resampled.to_ndarray().reshape(-1))
    audio = np.concatenate(chunks).astype(np.float32) if chunks else np.zeros(0, dtype=np.float32)
    segments, _info = model.transcribe(audio, language=lang, beam_size=1)
    text = "".join(segment.text for segment in segments).strip()
    sys.stdout.reconfigure(encoding="utf-8")
    sys.stdout.write(text)
    return 0

if __name__ == "__main__":
    raise SystemExit(main())
