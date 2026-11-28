"""Depth map for a Story lens-stop scene (docs/04 §1), with Depth Anything V2 Small.

    python3 -m venv .venv && . .venv/bin/activate
    pip install -r scripts/depth/requirements.txt
    python scripts/depth/depth.py assets-src/ref/image/image-01-dawn.jpg dawn

Writes public/assets/gen/depth/<name>.png: 16-bit greyscale, 0 = near, 65535 = far, 1024 px on the
long side. The Story module uses it in place of the fallback shapes in
public/assets/gen/story/<name>-depth.png once you point data-ak-depth at it (src/render/home.ts).
CPU is fine: about 10 s per image. Needs network access to huggingface.co for the first run.
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from transformers import pipeline

MODEL = "depth-anything/Depth-Anything-V2-Small-hf"
ROOT = Path(__file__).resolve().parents[2]


def main(src: str, name: str) -> None:
    image = Image.open(src).convert("RGB")
    estimator = pipeline("depth-estimation", model=MODEL, device="cpu")
    # The model returns relative inverse depth: larger = nearer.
    inv = np.asarray(estimator(image)["predicted_depth"], dtype=np.float32).squeeze()
    lo, hi = np.percentile(inv, 1), np.percentile(inv, 99)
    near = np.clip((inv - lo) / max(hi - lo, 1e-6), 0, 1)
    far = 1.0 - near  # 0 near, 1 far, as the shader expects
    out = Image.fromarray((far * 65535).astype(np.uint16))
    w, h = image.size
    scale = 1024 / max(w, h)
    out = out.resize((round(w * scale), round(h * scale)), Image.BICUBIC)
    dest = ROOT / "public/assets/gen/depth" / f"{name}.png"
    dest.parent.mkdir(parents=True, exist_ok=True)
    out.save(dest)
    print(f"wrote {dest.relative_to(ROOT)}")


if __name__ == "__main__":
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    main(sys.argv[1], sys.argv[2])
