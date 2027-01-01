"""The gallery's pictures (my-wed/src/static/thumbs/*.jpg) as smaller WebP files for the site: src/site/thumbs."""
from pathlib import Path

from PIL import Image

here = Path(__file__).parent
for jpg in sorted((here / "../my-wed/src/static/thumbs").glob("*.jpg")):
    Image.open(jpg).convert("RGB").save(here / "src/site/thumbs" / f"{jpg.stem}.webp", quality=74, method=6)
