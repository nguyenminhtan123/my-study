"""The small pictures of the lists (src/art/small) from src/art: run after a picture is added or changed."""
from pathlib import Path

from PIL import Image

art = Path(__file__).parent / "src/art"
for f in sorted(art.glob("*.webp")):
    Image.open(f).convert("RGB").resize((400, 533), Image.LANCZOS).save(art / "small" / f.name, quality=70, method=6)
