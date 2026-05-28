# Seongnam / Songpa Population and Land-use Analysis Data Package

This repository contains the downloaded source data, processed geospatial data, and web visualization files used for the local population and land-use analysis workflow.

## Contents

- `01_VWorld_WMTS_가이드_문서`: VWorld WMTS guide documents.
- `02_VWorld_WMTS_서비스_설정_XML`: VWorld WMTS service configuration XML files.
- `03_VWorld_WMTS_샘플_지도타일`: Sample VWorld WMTS map tiles.
- `04_SGIS_다사_격자경계_2025`: SGIS dasa grid boundary datasets for 2025.
- `05_SGIS_송파구_인구가구_통계_2024`: SGIS 2024 population and household statistics.
- `06_SGIS_송파구_집계구경계_2025_2분기`: SGIS 2025 Q2 output area boundary data.
- `07_송파구_건축물대장_CSV`: Building register CSV data.
- `08_서울시_토지이용계획_SHP`: Seoul land-use planning shapefile data.
- `09_songpa_landuse_system`: Land-use analysis system files and processed data.
- `09_송파구_토지이용_공간분석_시스템`: Korean-named copy of the land-use spatial analysis system.
- `10_GitHub_Pages_배포용_웹페이지`: Static web page files prepared for GitHub Pages deployment.

## Large Files

Large geospatial files are tracked with Git LFS because GitHub does not accept regular Git blobs larger than 100 MB. Install Git LFS before cloning if the full source data is needed:

```powershell
git lfs install
git clone https://github.com/mark8477-create/Seongnam_population_analysis.git
```

## Notes

- The repository includes both original downloaded datasets and processed outputs used by the web visualization.
- The internal Git metadata from the previous GitHub Pages upload folder was removed so all web page files can be tracked by this root repository.
