from __future__ import annotations

import json
from pathlib import Path


PROJECT = Path(__file__).resolve().parents[1]
DATA = PROJECT / "data_processed"
APP = PROJECT / "prototype_geojson"

WEB_COLUMNS = {
    "pnu": "p",
    "lot_no": "l",
    "primary_zoning": "z",
    "representative_use": "u",
    "total_floor_area": "fa",
    "building_count": "bc",
    "apt_ratio": "ar",
    "neighborhood_ratio": "nr",
    "office_ratio": "or",
    "commercial_ratio": "cr",
    "other_ratio": "rr",
    "area_sqm": "as",
}

WEB_FILES = [
    "census_population_household.geojson",
    "grid_population_household.geojson",
    "parcel_landuse_building_web.geojson",
]


def build_precise_parcel_web() -> None:
    source = DATA / "parcel_landuse_building.geojson"
    target = DATA / "parcel_landuse_building_web.geojson"

    geojson = json.loads(source.read_text(encoding="utf-8"))
    for feature in geojson["features"]:
      props = feature.get("properties") or {}
      feature["properties"] = {short: props.get(long) for long, short in WEB_COLUMNS.items()}

    target.write_text(
        json.dumps(geojson, ensure_ascii=False, separators=(",", ":")),
        encoding="utf-8",
    )


def build_bundle() -> None:
    target = APP / "data_bundle.js"
    with target.open("w", encoding="utf-8") as out:
        out.write("window.SONGPA_DATA = {\n")
        for index, file_name in enumerate(WEB_FILES):
            if index:
                out.write(",\n")
            out.write(f"  {json.dumps(file_name, ensure_ascii=False)}: ")
            out.write((DATA / file_name).read_text(encoding="utf-8"))
        out.write("\n};\n")


def main() -> None:
    build_precise_parcel_web()
    build_bundle()


if __name__ == "__main__":
    main()
