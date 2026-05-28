# 송파구 토지이용 열람 및 공간분석 시스템

## Structure

- `scripts/preprocess.py`: SGIS/VWorld source data preprocessing.
- `data_processed/`: generated browser-ready datasets.
- `prototype_geojson/`: MapLibre GL JS + VWorld WMTS + Chart.js prototype.
- `final_pmtiles/`: PMTiles production path placeholder.

## Run preprocessing

```powershell
& 'C:\Users\dydtm\AppData\Local\Python\bin\python.exe' .\scripts\preprocess.py
```

## Run prototype

Serve the project folder with a local static server, then open the prototype index:

```text
http://localhost:8000/prototype_geojson/
```

The prototype loads:

- `data_processed/parcel_landuse_building.geojson`
- `data_processed/census_population_household.geojson`
- `data_processed/grid_population_household.geojson`

## Data notes

- Land-use parcels are filtered to Songpa-gu using `A12 == 11710`.
- Building register rows are summarized by 19-digit PNU before joining to parcels.
- Census boundary is joined by `TOT_OA_CD`.
- Grid population is joined by `GRID_CD`; no household grid CSV was present, so grid household values are set to `0`.
