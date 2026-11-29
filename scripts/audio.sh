#!/usr/bin/env bash
# Six hour loops (docs/04 §3): seamless loop (2 s crossfade of the tail into the head),
# -16 LUFS, .opus (primary) and .m4a (Safari). Sources in assets-src/audio/<hour>.mp3.
#   npm run audio
set -euo pipefail
cd "$(dirname "$0")/.."
X=2.5
for src in assets-src/audio/*.mp3; do
  h=$(basename "$src" .mp3)
  tmp=$(mktemp -d)
  ffmpeg -v error -y -i "$src" -af "silenceremove=start_periods=1:start_threshold=-50dB,areverse,silenceremove=start_periods=1:start_threshold=-50dB,areverse" -ar 48000 -ac 2 "$tmp/t.wav"
  L=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$tmp/t.wav")
  ffmpeg -v error -y -i "$tmp/t.wav" -filter_complex "
    [0]asplit=3[a][b][c];
    [a]atrim=0:$X,asetpts=N/SR/TB,afade=t=in:d=$X:curve=qsin[head];
    [b]atrim=$(echo "$L - $X" | bc):$L,asetpts=N/SR/TB,afade=t=out:d=$X:curve=qsin[tail];
    [head][tail]amix=inputs=2:normalize=0[join];
    [c]atrim=$X:$(echo "$L - $X" | bc),asetpts=N/SR/TB[mid];
    [join][mid]concat=n=2:v=0:a=1,loudnorm=I=-16:TP=-1.5:LRA=11[out]" -map "[out]" -ar 48000 "$tmp/loop.wav"
  ffmpeg -v error -y -i "$tmp/loop.wav" -c:a libopus -b:a 96k "public/audio/$h.opus"
  ffmpeg -v error -y -i "$tmp/loop.wav" -c:a aac -b:a 128k -movflags +faststart "public/audio/$h.m4a"
  rm -rf "$tmp"
  echo "✓ $h ($(printf %.0f "$L") s)"
done
