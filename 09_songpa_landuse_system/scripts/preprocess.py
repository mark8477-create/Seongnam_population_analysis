from __future__ import annotations

import json
from pathlib import Path

import geopandas as gpd
import pandas as pd
from shapely import set_precision


ROOT = Path(__file__).resolve().parents[2]
PROJECT = ROOT / "09_송파구_토지이용_공간분석_시스템"
OUT = PROJECT / "data_processed"

LANDUSE_SHP = ROOT / "08_서울시_토지이용계획_SHP" / "AL_D154_11_20260412.shp"
BUILDING_CSV = ROOT / "07_송파구_건축물대장_CSV" / "건축물대장_mark8477_20260527101223.csv"
OA_SHP = ROOT / "06_SGIS_송파구_집계구경계_2025_2분기" / "bnd_oa_11240_2025_2Q.shp"
POP_CSV = ROOT / "05_SGIS_송파구_인구가구_통계_2024" / "11240_2024년_인구총괄(총인구).csv"
HOUSE_CSV = ROOT / "05_SGIS_송파구_인구가구_통계_2024" / "11240_2024년_가구총괄.csv"
GRID_SHP = ROOT / "04_SGIS_다사_격자경계_2025" / "grid_다사_500M" / "grid_다사_500M.shp"
GRID_POP_CSV = ROOT / "05_SGIS_송파구_인구가구_통계_2024" / "2024년_인구_다사_500M.csv"

SONGPA_SIG_CD = "11710"


def read_landuse_songpa() -> gpd.GeoDataFrame:
    rename = {
        "A0": "pnu",
        "A1": "bjd_cd",
        "A2": "address",
        "A3": "land_class",
        "A4": "ledger_type",
        "A5": "lot_no",
        "A6": "lot_label",
        "A7": "landuse_codes",
        "A8": "zoning_names",
        "A9": "zoning_grades",
        "A10": "relation_names",
        "A11": "base_date",
        "A12": "sig_cd",
    }
    try:
        gdf = gpd.read_file(
            LANDUSE_SHP,
            encoding="cp949",
            where=f"A12 = '{SONGPA_SIG_CD}'",
        )
    except Exception:
        gdf = gpd.read_file(LANDUSE_SHP, encoding="cp949")
        gdf = gdf[gdf["A12"].astype(str) == SONGPA_SIG_CD].copy()

    gdf = gdf.rename(columns=rename)
    gdf["pnu"] = gdf["pnu"].astype(str)
    gdf["bjd_cd"] = gdf["bjd_cd"].astype(str)
    gdf["sig_cd"] = gdf["sig_cd"].astype(str)
    gdf["primary_zoning"] = gdf["zoning_names"].map(extract_primary_zoning)
    keep = [
        "pnu",
        "bjd_cd",
        "address",
        "lot_no",
        "lot_label",
        "zoning_names",
        "primary_zoning",
        "landuse_codes",
        "base_date",
        "sig_cd",
        "geometry",
    ]
    return gdf[keep]


def extract_primary_zoning(value: object) -> str:
    if pd.isna(value):
        return "미분류"
    items = [part.strip() for part in str(value).split(",") if part.strip()]
    preferred = [
        "전용주거지역",
        "일반주거지역",
        "준주거지역",
        "중심상업지역",
        "일반상업지역",
        "근린상업지역",
        "유통상업지역",
        "전용공업지역",
        "일반공업지역",
        "준공업지역",
        "보전녹지지역",
        "생산녹지지역",
        "자연녹지지역",
    ]
    for key in preferred:
        for item in items:
            if key in item:
                return item
    for item in items:
        if item.endswith("지역"):
            return item
    return items[0] if items else "미분류"


def build_lawd_map(landuse: gpd.GeoDataFrame) -> dict[str, str]:
    df = landuse[["address", "bjd_cd"]].dropna().copy()
    df["dong"] = df["address"].astype(str).str.split().str[-1]
    return df.drop_duplicates("dong").set_index("dong")["bjd_cd"].to_dict()


def classify_use(value: object) -> str:
    text = "" if pd.isna(value) else str(value)
    if any(key in text for key in ["공동주택", "아파트", "연립주택", "다세대주택"]):
        return "공동주택"
    if "근린생활" in text:
        return "근린생활시설"
    if "업무시설" in text:
        return "업무시설"
    if any(key in text for key in ["판매시설", "숙박시설", "위락시설", "문화및집회시설"]):
        return "상업시설"
    return "기타시설"


def make_building_summary(landuse: gpd.GeoDataFrame) -> tuple[pd.DataFrame, dict]:
    bld = pd.read_csv(BUILDING_CSV, dtype=str)
    bld["연면적_num"] = pd.to_numeric(bld["연면적(㎡)"], errors="coerce").fillna(0)
    bld["법정동코드"] = bld["법정동"].map(build_lawd_map(landuse))
    bld["대지구분코드"] = bld["대지구분"].map(lambda x: "2" if str(x).strip() == "산" else "1")
    bld["본번"] = bld["번"].fillna("0").astype(str).str.extract(r"(\d+)")[0].fillna("0").str.zfill(4)
    bld["부번"] = bld["지"].fillna("0").astype(str).str.extract(r"(\d+)")[0].fillna("0").str.zfill(4)
    bld["pnu"] = bld["법정동코드"].fillna("") + bld["대지구분코드"] + bld["본번"] + bld["부번"]
    bld.loc[bld["법정동코드"].isna(), "pnu"] = None
    bld["use_group"] = bld["주용도"].map(classify_use)

    by_use = (
        bld.dropna(subset=["pnu"])
        .groupby(["pnu", "use_group"], as_index=False)["연면적_num"]
        .sum()
    )
    pivot = by_use.pivot(index="pnu", columns="use_group", values="연면적_num").fillna(0)
    for col in ["공동주택", "근린생활시설", "업무시설", "상업시설", "기타시설"]:
        if col not in pivot.columns:
            pivot[col] = 0
    pivot["total_floor_area"] = pivot.sum(axis=1)
    for col in ["공동주택", "근린생활시설", "업무시설", "상업시설", "기타시설"]:
        ratio_col = {
            "공동주택": "apt_ratio",
            "근린생활시설": "neighborhood_ratio",
            "업무시설": "office_ratio",
            "상업시설": "commercial_ratio",
            "기타시설": "other_ratio",
        }[col]
        pivot[ratio_col] = (pivot[col] / pivot["total_floor_area"]).where(pivot["total_floor_area"] > 0, 0)

    counts = bld.dropna(subset=["pnu"]).groupby("pnu").size().rename("building_count")
    rep = (
        by_use.sort_values(["pnu", "연면적_num"], ascending=[True, False])
        .drop_duplicates("pnu")
        .set_index("pnu")["use_group"]
        .rename("representative_use")
    )
    summary = pivot.join(counts).join(rep).reset_index()
    summary = summary[
        [
            "pnu",
            "representative_use",
            "total_floor_area",
            "building_count",
            "apt_ratio",
            "neighborhood_ratio",
            "office_ratio",
            "commercial_ratio",
            "other_ratio",
        ]
    ]

    landuse_pnus = set(landuse["pnu"])
    report = {
        "building_rows": int(len(bld)),
        "building_rows_with_pnu": int(bld["pnu"].notna().sum()),
        "building_summary_rows": int(len(summary)),
        "building_summary_pnu_matched_to_landuse": int(summary["pnu"].isin(landuse_pnus).sum()),
        "unmapped_building_dongs": sorted(bld.loc[bld["법정동코드"].isna(), "법정동"].dropna().unique().tolist()),
    }
    return summary, report


def process_parcels(report: dict) -> None:
    landuse = read_landuse_songpa()
    summary, bld_report = make_building_summary(landuse)
    report.update({"landuse_songpa_features": int(len(landuse)), **bld_report})
    summary.to_csv(OUT / "building_summary_by_pnu.csv", index=False, encoding="utf-8-sig")

    parcels = landuse.merge(summary, on="pnu", how="left")
    parcels["representative_use"] = parcels["representative_use"].fillna("건축물정보없음")
    parcels["building_count"] = parcels["building_count"].fillna(0).astype(int)
    parcels["total_floor_area"] = parcels["total_floor_area"].fillna(0)
    for col in ["apt_ratio", "neighborhood_ratio", "office_ratio", "commercial_ratio", "other_ratio"]:
        parcels[col] = parcels[col].fillna(0)

    parcels_4326 = parcels.to_crs(4326)
    parcels_4326["area_sqm"] = parcels.geometry.area.round(2)
    parcels_4326["geometry"] = parcels_4326.geometry.simplify(0.00002, preserve_topology=True)
    parcels_4326.to_file(OUT / "parcel_landuse_building.geojson", driver="GeoJSON")

    prototype = parcels_4326[
        [
            "pnu",
            "lot_no",
            "primary_zoning",
            "representative_use",
            "total_floor_area",
            "building_count",
            "apt_ratio",
            "neighborhood_ratio",
            "office_ratio",
            "commercial_ratio",
            "other_ratio",
            "area_sqm",
            "geometry",
        ]
    ].copy()
    prototype["geometry"] = prototype.geometry.simplify(0.00008, preserve_topology=True)
    prototype.to_file(OUT / "parcel_landuse_building_prototype.geojson", driver="GeoJSON")

    web = prototype.copy()
    web["geometry"] = web.geometry.simplify(0.00018, preserve_topology=True)
    web["geometry"] = set_precision(web.geometry.array, grid_size=0.00001)
    web = web.rename(
        columns={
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
    )
    web_geojson = json.loads(web.to_json(drop_id=True))
    (OUT / "parcel_landuse_building_web.geojson").write_text(
        json.dumps(web_geojson, ensure_ascii=False, separators=(",", ":")),
        encoding="utf-8",
    )


def read_sgis_csv(path: Path, code: str, value_name: str) -> pd.DataFrame:
    try:
        df = pd.read_csv(path, header=None, names=["year", "spatial_id", "item_code", value_name], dtype=str)
    except UnicodeDecodeError:
        df = pd.read_csv(path, header=None, names=["year", "spatial_id", "item_code", value_name], dtype=str, encoding="cp949")
    df = df[df["item_code"] == code].copy()
    df[value_name] = pd.to_numeric(df[value_name], errors="coerce")
    return df[["spatial_id", value_name]]


def process_census(report: dict) -> gpd.GeoDataFrame:
    oa = gpd.read_file(OA_SHP, encoding="cp949")
    pop = read_sgis_csv(POP_CSV, "to_in_001", "population")
    house = read_sgis_csv(HOUSE_CSV, "to_ga_001", "households")
    joined = oa.merge(pop, left_on="TOT_OA_CD", right_on="spatial_id", how="left").drop(columns=["spatial_id"])
    joined = joined.merge(house, left_on="TOT_OA_CD", right_on="spatial_id", how="left").drop(columns=["spatial_id"])
    joined["population"] = joined["population"].fillna(0).astype(int)
    joined["households"] = joined["households"].fillna(0).astype(int)
    joined["avg_household_size"] = (joined["population"] / joined["households"]).where(joined["households"] > 0, 0).round(2)
    report["census_features"] = int(len(joined))
    report["census_population_total"] = int(joined["population"].sum())
    report["census_households_total"] = int(joined["households"].sum())
    out = joined.to_crs(4326)
    out.to_file(OUT / "census_population_household.geojson", driver="GeoJSON")
    return joined


def process_grid(oa: gpd.GeoDataFrame, report: dict) -> None:
    grid = gpd.read_file(GRID_SHP)
    songpa_union = oa.to_crs(grid.crs).union_all()
    grid = grid[grid.intersects(songpa_union)].copy()
    pop = read_sgis_csv(GRID_POP_CSV, "to_in_001", "population")
    grid = grid.merge(pop, left_on="GRID_CD", right_on="spatial_id", how="left").drop(columns=["spatial_id"])
    grid["population"] = grid["population"].fillna(0).astype(int)
    grid["households"] = 0
    grid["density"] = grid["population"] / 0.25
    report["grid_features_intersecting_songpa"] = int(len(grid))
    report["grid_population_total"] = int(grid["population"].sum())
    grid.to_crs(4326).to_file(OUT / "grid_population_household.geojson", driver="GeoJSON")


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    report: dict = {}
    process_parcels(report)
    oa = process_census(report)
    process_grid(oa, report)
    (OUT / "processing_report.json").write_text(
        json.dumps(report, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )
    print(json.dumps(report, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
