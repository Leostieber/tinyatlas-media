#!/bin/bash
# Installs the open-weight Kokoro TTS model (Apache-2.0) used for voiceovers. Files go to kit/tts/ (not committed).
# Uses the full-precision v1.1 export: better sound than int8, faster on CPU, and it reports phoneme timings.
set -e
KIT="$(cd "$(dirname "$0")" && pwd)"; mkdir -p "$KIT/tts"
pip install --break-system-packages -q "kokoro-onnx>=0.6.1" soundfile 2>&1 | grep -v -i "warning" || true
REL=https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.1
[ "$(stat -c %s "$KIT/tts/kokoro.onnx" 2>/dev/null)" = "325505369" ] || curl -sL -o "$KIT/tts/kokoro.onnx" $REL/kokoro-v1.0.onnx
[ -s "$KIT/tts/voices.bin" ] || curl -sL -o "$KIT/tts/voices.bin" $REL/voices-v1.0.bin
python3 -c "from kokoro_onnx import Kokoro; k=Kokoro('$KIT/tts/kokoro.onnx','$KIT/tts/voices.bin'); assert k.has_timings, 'model without timings'; print('voice model ok, timings:', k.has_timings)" 2>&1 | grep -v -i warn
# speech recogniser for the listening check (listen.py, qa3.py): NVIDIA Parakeet TDT 0.6B v2 (CC-BY-4.0), run offline via sherpa-onnx
pip install --break-system-packages -q speechmos librosa 2>&1 | grep -v -i "warning" || true
pip install --break-system-packages -q sherpa-onnx 2>&1 | grep -v -i "warning" || true
# The archive now ships the encoder weights as a separate file (encoder.int8.weights); without it the recogniser fails to load.
if [ ! -s "$KIT/tts/asr/tokens.txt" ] || { [ -n "$(cd "$KIT/tts/asr" && grep -l 'encoder.int8.weights' encoder.int8.onnx 2>/dev/null)" ] && [ ! -s "$KIT/tts/asr/encoder.int8.weights" ]; }; then
  A=sherpa-onnx-nemo-parakeet-tdt-0.6b-v2-int8; D="$(mktemp -d)"
  curl -sL -o "$D/a.tar.bz2" https://github.com/k2-fsa/sherpa-onnx/releases/download/asr-models/$A.tar.bz2 && tar xjf "$D/a.tar.bz2" -C "$D"
  mkdir -p "$KIT/tts/asr" && cp "$D/$A"/*.onnx "$D/$A"/tokens.txt "$KIT/tts/asr/" && { cp "$D/$A"/*.weights "$KIT/tts/asr/" 2>/dev/null || true; }; rm -rf "$D"
fi
python3 -c "import sys; sys.path.insert(0, '$KIT'); import listen; listen.recogniser()" >/dev/null 2>&1 || echo "WARNING: speech recogniser does not load – the listening check in qa3.py will fail"
[ -s "$KIT/tts/asr/tokens.txt" ] && echo "listening check ok"
# narrate3.py (Flexus Maximus): Supertonic 3 (MIT) and Pocket TTS (weights CC-BY-4.0, Kyutai); music_greek.py: tinysoundfont, make_sky.py: numba
pip install --break-system-packages -q --no-deps tinysoundfont 2>&1 | grep -v -i "warning" || true; pip install --break-system-packages -q numba 2>&1 | grep -v -i "warning" || true
for m in "super sherpa-onnx-supertonic-3-tts-int8-2026-05-11 voice.bin" "pocket sherpa-onnx-pocket-tts-2026-01-26 lm_main.onnx"; do set -- $m
  if [ ! -s "$KIT/tts/$1/$3" ]; then D="$(mktemp -d)"; curl -sL "https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/$2.tar.bz2" | tar xj -C "$D" && mkdir -p "$KIT/tts/$1" && cp "$D/$2"/*.onnx "$D/$2"/*.json "$KIT/tts/$1/" && { cp "$D/$2"/*.bin "$KIT/tts/$1/" 2>/dev/null || true; }; rm -rf "$D"; fi
done
[ -s "$KIT/tts/super/voice.bin" ] && echo "Flexus voices ok"
