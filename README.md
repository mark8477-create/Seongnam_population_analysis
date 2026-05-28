# Seongnam Population Analysis

This repository contains the downloaded source data, processed geospatial data, and web visualization files used for the local population and land-use analysis workflow.

## Contents

- `01_VWorld_WMTS_*`: VWorld WMTS guide documents.
- `02_VWorld_WMTS_*_XML`: VWorld WMTS service configuration XML files.
- `03_VWorld_WMTS_*`: Sample VWorld WMTS map tiles.
- `04_SGIS_*_2025`: SGIS grid boundary datasets for 2025.
- `05_SGIS_*_2024`: SGIS 2024 population and household statistics.
- `06_SGIS_*_2025_2*`: SGIS 2025 Q2 output area boundary data.
- `07_*_CSV`: Building register CSV data.
- `08_*_SHP`: Seoul land-use planning shapefile data.
- `09_songpa_landuse_system`: Land-use analysis system files and processed data.
- `09_*`: Korean-named copy of the land-use spatial analysis system.
- `10_GitHub_Pages_*`: Static web page files prepared for GitHub Pages deployment.

## Large Files

Large `.dbf` and `.shp` geospatial files are tracked with Git LFS because GitHub does not accept regular Git blobs larger than 100 MB.

```powershell
git lfs install
git clone https://github.com/mark8477-create/Seongnam_population_analysis.git
```

## Notes

- The repository includes both original downloaded datasets and processed outputs used by the web visualization.
- The previous internal Git metadata from the GitHub Pages upload folder was removed so the web page files are tracked by this root repository.
