#!/bin/bash
# Installs the open-weight Kokoro TTS model (Apache-2.0) used for voiceovers. Files go to kit/tts/ (not committed).
set -e
KIT="$(cd "$(dirname "$0")" && pwd)"; mkdir -p "$KIT/tts"
pip install --break-system-packages -q kokoro-onnx soundfile
[ -s "$KIT/tts/kokoro.onnx" ] || curl -sL -o "$KIT/tts/kokoro.onnx" https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/kokoro-v1.0.int8.onnx
[ -s "$KIT/tts/voices.bin" ] || curl -sL -o "$KIT/tts/voices.bin" https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/voices-v1.0.bin
ls -la "$KIT/tts"
