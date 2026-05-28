# VWorld WMTS 다운로드

다운로드 일시: 2026-05-26

## 받은 파일

- `vworld_wmts_guide.html`: VWorld WMTS API 레퍼런스 페이지
- `WMTSCapabilities.xml`: 제공받은 인증키로 호출한 WMTS capabilities 문서
- `sample_Base_11_793_1746.png`: 기본지도 샘플 타일

## URL 형식

```text
https://api.vworld.kr/req/wmts/1.0.0/{key}/{layer}/{tileMatrix}/{tileRow}/{tileCol}.{tileType}
```

예시:

```text
https://api.vworld.kr/req/wmts/1.0.0/{key}/Base/11/793/1746.png
```

Capabilities:

```text
https://api.vworld.kr/req/wmts/1.0.0/{key}/WMTSCapabilities.xml
```

## 주요 레이어

- `Base`: 기본지도, `png`, 레벨 6-19
- `white`: 백지도, `png`, 레벨 6-18
- `midnight`: 야간지도, `png`, 레벨 6-18
- `Hybrid`: 하이브리드, `png`, 레벨 6-19
- `Satellite`: 위성영상, `jpeg`, 레벨 6-19
