# Seongnam Population Analysis

This repository contains the downloaded source data, processed geospatial data, and web visualization files used for the local population and land-use analysis workflow.

## 교수님 확인 방법

결과 웹페이지는 GitHub에서 저장소를 내려받은 뒤 아래 파일을 열면 확인할 수 있습니다.

```text
09_songpa_landuse_system/prototype_geojson/index.html
```

확인 절차:

1. GitHub 저장소에서 `Code` 버튼을 누른 뒤 `Download ZIP`으로 내려받습니다.
2. ZIP 파일의 압축을 풉니다.
3. 압축을 푼 폴더에서 `09_songpa_landuse_system` 폴더로 들어갑니다.
4. `prototype_geojson` 폴더로 들어갑니다.
5. `index.html` 파일을 크롬 또는 엣지 브라우저로 엽니다.

이 방식으로 열면 `prototype_geojson` 폴더 안의 `data_bundle.js`, `src`, `vendor` 파일을 상대 경로로 읽어 결과 화면을 표시합니다. 단, VWorld 배경지도 타일을 불러오려면 인터넷 연결이 필요합니다.

전체 원본 공간데이터까지 내려받아 확인하려면 Git LFS가 필요할 수 있습니다. 웹 결과 확인만 하는 경우에는 위 ZIP 다운로드 방식으로 충분합니다.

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
