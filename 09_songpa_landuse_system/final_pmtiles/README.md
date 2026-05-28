# PMTiles final build

This folder is reserved for the production rendering path.

Current environment status:
- `tippecanoe` is not available on PATH.
- `pmtiles` is not available on PATH.

Expected final artifact:
- `parcel_landuse_building.pmtiles`

Input prepared by the preprocessing script:
- `../data_processed/parcel_landuse_building.geojson`
- `../data_processed/census_population_household.geojson`
- `../data_processed/grid_population_household.geojson`

Once tile tools are installed, generate PMTiles from the parcel GeoJSON and keep census/grid as lightweight GeoJSON layers.
