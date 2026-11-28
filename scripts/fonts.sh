#!/bin/sh
# Builds the web fonts in public/fonts from the brand pack in brand/fonts/web.
# Pins the axes the style guide uses (Noto Serif Display Light 300–400, width 100;
# Archivo SemiExpanded = width 112.5, weight 400–500) and subsets to Latin.
# Needs: pip install fonttools brotli
set -e
cd "$(dirname "$0")/.."
T=$(mktemp -d)
U="U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+2074,U+20AC,U+2122,U+2190-2193,U+2212,U+2215,U+FEFF,U+FFFD,U+00D7"
F="kern,liga,calt,tnum,lnum,onum,ccmp,locl,mark,mkmk"
fonttools varLib.instancer "brand/fonts/web/NotoSerifDisplay[wdth,wght].ttf" wdth=100 wght=300:400 -o "$T/a.ttf" -q
fonttools varLib.instancer "brand/fonts/web/NotoSerifDisplay-Italic[wdth,wght].ttf" wdth=100 wght=300:400 -o "$T/b.ttf" -q
fonttools varLib.instancer "brand/fonts/web/Archivo[wdth,wght].ttf" wdth=112.5 wght=400:500 -o "$T/c.ttf" -q
fonttools varLib.instancer "brand/fonts/web/Archivo-Italic[wdth,wght].ttf" wdth=112.5 wght=400:500 -o "$T/d.ttf" -q
mkdir -p public/fonts
pyftsubset "$T/a.ttf" --unicodes="$U" --layout-features="$F" --flavor=woff2 --output-file=public/fonts/NotoSerifDisplay-Light.woff2
pyftsubset "$T/b.ttf" --unicodes="$U" --layout-features="$F" --flavor=woff2 --output-file=public/fonts/NotoSerifDisplay-LightItalic.woff2
pyftsubset "$T/c.ttf" --unicodes="$U" --layout-features="$F" --flavor=woff2 --output-file=public/fonts/ArchivoSemiExpanded.woff2
pyftsubset "$T/d.ttf" --unicodes="$U" --layout-features="$F" --flavor=woff2 --output-file=public/fonts/ArchivoSemiExpanded-Italic.woff2
rm -rf "$T"
ls -la public/fonts
