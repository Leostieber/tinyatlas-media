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
pip install --break-system-packages -q sherpa-onnx 2>&1 | grep -v -i "warning" || true
if [ ! -s "$KIT/tts/asr/tokens.txt" ]; then
  A=sherpa-onnx-nemo-parakeet-tdt-0.6b-v2-int8; D="$(mktemp -d)"
  curl -sL -o "$D/a.tar.bz2" https://github.com/k2-fsa/sherpa-onnx/releases/download/asr-models/$A.tar.bz2 && tar xjf "$D/a.tar.bz2" -C "$D"
  mkdir -p "$KIT/tts/asr" && cp "$D/$A"/{encoder.int8.onnx,decoder.int8.onnx,joiner.int8.onnx,tokens.txt} "$KIT/tts/asr/"; rm -rf "$D"
fi
[ -s "$KIT/tts/asr/tokens.txt" ] && echo "listening check ok"
