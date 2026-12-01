"""Create the browser slope overlay from the USGS Mars 2020 CTX slope GeoTIFF.

Requires rasterio and numpy. Download the source referenced below first.
"""
import base64
import hashlib
import json
import math
import sys
from pathlib import Path

import numpy as np
import rasterio
from rasterio.enums import Resampling

SOURCE_URL = "https://planetarymaps.usgs.gov/mosaic/mars2020_landing_site_dtm/J03_045994_1986_J03_046060_1986_20m_slope_20m.tif"
OUTPUT = Path("public/data")


def main():
    source = Path(sys.argv[1])
    OUTPUT.mkdir(parents=True, exist_ok=True)
    with rasterio.open(source) as raster:
        height = math.ceil(raster.height / 4)
        width = math.ceil(raster.width / 4)
        values = raster.read(1, out_shape=(height, width), resampling=Resampling.nearest)
        valid = np.isfinite(values) & (values >= 0) & (values <= 90)
        # 255 is no-data; other bytes hold slope in quarter-degree units.
        grid = np.full((height, width), 255, dtype=np.uint8)
        grid[valid] = np.minimum(np.rint(values[valid] * 4), 254).astype(np.uint8)
        (OUTPUT / "jezero-slope.b64").write_text(base64.b64encode(grid.tobytes()).decode("ascii"))

        radius = 3396190
        rad_to_deg = 180 / math.pi
        bounds = raster.bounds
        metadata = {
            "source": SOURCE_URL,
            "citation": "Fergason et al. (2017), USGS Astrogeology, MRO CTX slope map",
            "sha256": hashlib.sha256(source.read_bytes()).hexdigest(),
            "publication_date": "2017-03-20",
            "source_resolution_m": 20.201297749849,
            "sampling": "Nearest-neighbor subsample at approximately 80 m; 255 represents no data.",
            "width": width,
            "height": height,
            "scale_degrees": 0.25,
            "north": bounds.top / radius * rad_to_deg,
            "south": bounds.bottom / radius * rad_to_deg,
            "west": 180 + bounds.left / radius * rad_to_deg,
            "east": 180 + bounds.right / radius * rad_to_deg,
        }
        (OUTPUT / "jezero-slope-meta.json").write_text(json.dumps(metadata, indent=2) + "\n")
        print(json.dumps(metadata, indent=2))


if __name__ == "__main__":
    main()