const VWORLD_KEY = "06C94ECF-17E7-3754-A57C-154FE1E6C507";
const DATA_DIR_CANDIDATES = ["../data_processed", "./data_processed", "data_processed"];
const EMPTY_FEATURES = { type: "FeatureCollection", features: [] };
const P = {
  pnu: "p",
  lot: "l",
  zoning: "z",
  use: "u",
  floorArea: "fa",
  buildingCount: "bc",
  aptRatio: "ar",
  neighborhoodRatio: "nr",
  officeRatio: "or",
  commercialRatio: "cr",
  otherRatio: "rr",
};

const palette = {
  "공동주택": "#2f80ed",
  "근린생활시설": "#1f9d72",
  "업무시설": "#6b5dd3",
  "상업시설": "#d97706",
  "기타시설": "#8b949e",
  "건축물정보없음": "#b7b7aa",
};

const zoningColors = [
  "#28795f",
  "#4f8fce",
  "#d08a2f",
  "#8065c9",
  "#c85256",
  "#6f7f34",
  "#2f6f9f",
  "#9a6b3a",
];

const legendDefinitions = {
  censusPopToggle: {
    title: "집계구 인구",
    rows: [
      ["#eef7fb", "0명"],
      ["#9bd1de", "300명"],
      ["#3d91b4", "700명"],
      ["#15537a", "1,200명 이상"],
    ],
  },
  censusHouseToggle: {
    title: "집계구 가구",
    rows: [
      ["#f6f1fb", "0가구"],
      ["#c6afe2", "150가구"],
      ["#8c69bd", "350가구"],
      ["#4c2f7d", "700가구 이상"],
    ],
  },
  gridToggle: {
    title: "500m 격자 인구밀도",
    rows: [
      ["#f7f4df", "0명/km²"],
      ["#efb05f", "4,000명/km²"],
      ["#cc5a43", "12,000명/km²"],
      ["#7b2534", "24,000명/km² 이상"],
    ],
  },
};

const state = {
  colorMode: "use",
  parcelData: null,
  censusData: null,
  gridData: null,
  parcelsLoading: false,
  charts: {},
};

const fmt = new Intl.NumberFormat("ko-KR");

const map = new maplibregl.Map({
  container: "map",
  center: [127.105, 37.505],
  zoom: 12.2,
  minZoom: 10,
  style: {
    version: 8,
    sources: {
      osm: {
        type: "raster",
        tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
        tileSize: 256,
        attribution: "OpenStreetMap",
      },
      vworld: {
        type: "raster",
        tiles: [`https://api.vworld.kr/req/wmts/1.0.0/${VWORLD_KEY}/Base/{z}/{y}/{x}.png`],
        tileSize: 256,
        minzoom: 6,
        maxzoom: 19,
      },
    },
    layers: [
      { id: "osm-base", type: "raster", source: "osm" },
      { id: "vworld-base", type: "raster", source: "vworld", paint: { "raster-opacity": 0.88 } },
    ],
  },
});

map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), "top-right");
map.on("error", (event) => {
  console.error("Map error", event.error || event);
});
window.addEventListener("resize", () => map.resize());

map.on("load", async () => {
  map.resize();
  addSources(EMPTY_FEATURES, EMPTY_FEATURES, EMPTY_FEATURES);
  addLayers();
  bindControls();
  bindPopups();
  updateVisibility();
  updateOpacity();
  updateLegend();
  setStatus("집계구와 격자 데이터를 불러오는 중입니다.");

  try {
    const [census, grid] = await Promise.all([
      fetchDataJson("census_population_household.geojson"),
      fetchDataJson("grid_population_household.geojson"),
    ]);
    state.censusData = census;
    state.gridData = grid;
    map.getSource("census").setData(census);
    map.getSource("grid").setData(grid);
    updateFilters();
    updateAll();
    map.resize();
    fitToData(census);
    setStatus("기본 지도 준비 완료. 필지 레이어는 체크하면 불러옵니다.");
    setTimeout(() => setStatus(""), 1800);
  } catch (error) {
    console.error(error);
    setStatus(`데이터 로딩 오류: ${error.message}`);
  }
});

async function fetchJson(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url} ${response.status}`);
  return response.json();
}

async function fetchDataJson(fileName) {
  if (window.SONGPA_DATA?.[fileName]) {
    return window.SONGPA_DATA[fileName];
  }

  const errors = [];
  for (const dir of DATA_DIR_CANDIDATES) {
    const url = `${dir}/${fileName}`;
    try {
      return await fetchJson(url);
    } catch (error) {
      errors.push(error.message);
    }
  }
  const fileHint = window.location.protocol === "file:" ? " data_bundle.js가 없으면 file://에서는 GeoJSON을 직접 읽을 수 없습니다." : "";
  throw new Error(`${fileName} 파일을 찾지 못했습니다. 시도한 경로: ${DATA_DIR_CANDIDATES.join(", ")}.${fileHint} ${errors.join(" / ")}`);
}

function addSources(parcels, census, grid) {
  map.addSource("parcels", { type: "geojson", data: parcels });
  map.addSource("census", { type: "geojson", data: census });
  map.addSource("grid", { type: "geojson", data: grid });
}

function addLayers() {
  map.addLayer({
    id: "grid-fill",
    type: "fill",
    source: "grid",
    paint: {
      "fill-color": [
        "interpolate",
        ["linear"],
        ["get", "density"],
        0,
        "#f7f4df",
        4000,
        "#efb05f",
        12000,
        "#cc5a43",
        24000,
        "#7b2534",
      ],
      "fill-opacity": 0.5,
    },
    layout: { visibility: "none" },
  });

  map.addLayer({
    id: "census-pop-fill",
    type: "fill",
    source: "census",
    paint: {
      "fill-color": [
        "interpolate",
        ["linear"],
        ["get", "population"],
        0,
        "#eef7fb",
        300,
        "#9bd1de",
        700,
        "#3d91b4",
        1200,
        "#15537a",
      ],
      "fill-opacity": 0.55,
    },
  });

  map.addLayer({
    id: "census-house-fill",
    type: "fill",
    source: "census",
    paint: {
      "fill-color": [
        "interpolate",
        ["linear"],
        ["get", "households"],
        0,
        "#f6f1fb",
        150,
        "#c6afe2",
        350,
        "#8c69bd",
        700,
        "#4c2f7d",
      ],
      "fill-opacity": 0.55,
    },
    layout: { visibility: "none" },
  });

  map.addLayer({
    id: "parcel-fill",
    type: "fill",
    source: "parcels",
    paint: {
      "fill-color": useColorExpression(),
      "fill-opacity": 0.7,
    },
  });

  map.addLayer({
    id: "parcel-line",
    type: "line",
    source: "parcels",
    paint: {
      "line-color": "#1e3028",
      "line-opacity": ["interpolate", ["linear"], ["zoom"], 11, 0.05, 15, 0.35],
      "line-width": ["interpolate", ["linear"], ["zoom"], 11, 0.2, 16, 0.8],
    },
  });
}

function useColorExpression() {
  const expression = ["match", ["get", P.use]];
  for (const [key, color] of Object.entries(palette)) expression.push(key, color);
  expression.push("#b7b7aa");
  return expression;
}

function zoningColorExpression() {
  if (!state.parcelData) return "#b7b7aa";
  const values = uniqueValues(state.parcelData, P.zoning);
  const expression = ["match", ["get", P.zoning]];
  values.forEach((value, index) => expression.push(value, zoningColors[index % zoningColors.length]));
  expression.push("#b7b7aa");
  return expression;
}

function populateFilters() {
  fillSelect("zoningFilter", uniqueValues(state.parcelData, P.zoning));
  fillSelect("useFilter", uniqueValues(state.parcelData, P.use));
}

function fillSelect(id, values) {
  const select = document.getElementById(id);
  select.innerHTML = `<option value="">전체</option>${values.map((v) => `<option value="${escapeHtml(v)}">${escapeHtml(v)}</option>`).join("")}`;
}

function bindControls() {
  for (const id of ["parcelToggle", "censusPopToggle", "censusHouseToggle", "gridToggle"]) {
    document.getElementById(id).addEventListener("change", async () => {
      if (id === "parcelToggle" && document.getElementById(id).checked) {
        await ensureParcelsLoaded();
      }
      updateVisibility();
    });
  }
  for (const id of ["zoningFilter", "useFilter", "populationRange", "householdRange"]) {
    document.getElementById(id).addEventListener("input", async () => {
      if ((id === "zoningFilter" || id === "useFilter") && !state.parcelData) {
        await ensureParcelsLoaded();
        document.getElementById("parcelToggle").checked = true;
      }
      updateFilters();
      updateVisibility();
    });
  }
  for (const id of ["parcelOpacity", "censusOpacity", "gridOpacity"]) {
    document.getElementById(id).addEventListener("input", updateOpacity);
  }
  document.getElementById("useMode").addEventListener("click", () => setColorMode("use"));
  document.getElementById("zoningMode").addEventListener("click", () => setColorMode("zoning"));
}

async function ensureParcelsLoaded() {
  if (state.parcelData || state.parcelsLoading) return;
  state.parcelsLoading = true;
  setStatus("필지 데이터를 불러오는 중입니다.");
  try {
    const parcels = await fetchDataJson("parcel_landuse_building_web.geojson");
    state.parcelData = parcels;
    map.getSource("parcels").setData(parcels);
    populateFilters();
    updateFilters();
    updateSummary();
    updateCharts();
    map.resize();
    fitToData(parcels);
    setStatus("필지 레이어 준비 완료");
    setTimeout(() => setStatus(""), 1600);
  } catch (error) {
    console.error(error);
    setStatus(`필지 데이터 로딩 오류: ${error.message}`);
    document.getElementById("parcelToggle").checked = false;
  } finally {
    state.parcelsLoading = false;
  }
}

function setColorMode(mode) {
  state.colorMode = mode;
  document.getElementById("useMode").classList.toggle("active", mode === "use");
  document.getElementById("zoningMode").classList.toggle("active", mode === "zoning");
  map.setPaintProperty("parcel-fill", "fill-color", mode === "use" ? useColorExpression() : zoningColorExpression());
}

function updateVisibility() {
  setVisibility("parcel-fill", "parcelToggle");
  setVisibility("parcel-line", "parcelToggle");
  setVisibility("census-pop-fill", "censusPopToggle");
  setVisibility("census-house-fill", "censusHouseToggle");
  setVisibility("grid-fill", "gridToggle");
  updateLegend();
}

function setVisibility(layerId, checkboxId) {
  map.setLayoutProperty(layerId, "visibility", document.getElementById(checkboxId).checked ? "visible" : "none");
}

function updateFilters() {
  const zoning = document.getElementById("zoningFilter").value;
  const use = document.getElementById("useFilter").value;
  const population = Number(document.getElementById("populationRange").value);
  const households = Number(document.getElementById("householdRange").value);
  document.getElementById("populationValue").textContent = fmt.format(population);
  document.getElementById("householdValue").textContent = fmt.format(households);

  const parcelFilter = ["all"];
  if (zoning) parcelFilter.push(["==", ["get", P.zoning], zoning]);
  if (use) parcelFilter.push(["==", ["get", P.use], use]);
  if (map.getLayer("parcel-fill")) map.setFilter("parcel-fill", parcelFilter);
  if (map.getLayer("parcel-line")) map.setFilter("parcel-line", parcelFilter);

  const censusFilter = ["all", [">=", ["get", "population"], population], [">=", ["get", "households"], households]];
  if (map.getLayer("census-pop-fill")) map.setFilter("census-pop-fill", censusFilter);
  if (map.getLayer("census-house-fill")) map.setFilter("census-house-fill", censusFilter);
}

function updateOpacity() {
  const parcel = Number(document.getElementById("parcelOpacity").value) / 100;
  const census = Number(document.getElementById("censusOpacity").value) / 100;
  const grid = Number(document.getElementById("gridOpacity").value) / 100;
  document.getElementById("parcelOpacityValue").textContent = `${Math.round(parcel * 100)}%`;
  document.getElementById("censusOpacityValue").textContent = `${Math.round(census * 100)}%`;
  document.getElementById("gridOpacityValue").textContent = `${Math.round(grid * 100)}%`;
  map.setPaintProperty("parcel-fill", "fill-opacity", parcel);
  map.setPaintProperty("census-pop-fill", "fill-opacity", census);
  map.setPaintProperty("census-house-fill", "fill-opacity", census);
  map.setPaintProperty("grid-fill", "fill-opacity", grid);
}

function updateLegend() {
  const legend = document.getElementById("legend");
  if (!legend) return;

  const groups = Object.entries(legendDefinitions)
    .filter(([toggleId]) => document.getElementById(toggleId)?.checked)
    .map(([, definition]) => {
      const rows = definition.rows
        .map(
          ([color, label]) => `
            <div class="legend-row">
              <span class="legend-swatch" style="background:${color}"></span>
              <span>${label}</span>
            </div>
          `,
        )
        .join("");
      return `<div class="legend-group"><div class="legend-title">${definition.title}</div>${rows}</div>`;
    });

  legend.innerHTML = groups.length ? groups.join("") : '<div class="legend-empty">인구, 가구, 격자 레이어를 켜면 색상 기준이 표시됩니다.</div>';
}

function bindPopups() {
  if (state.popupsBound) return;
  state.popupsBound = true;
  map.on("click", "parcel-fill", (event) => {
    const p = event.features[0].properties;
    popup(event.lngLat, parcelPopup(p));
  });
  map.on("click", "census-pop-fill", (event) => {
    const p = event.features[0].properties;
    popup(event.lngLat, censusPopup(p));
  });
  map.on("click", "census-house-fill", (event) => {
    const p = event.features[0].properties;
    popup(event.lngLat, censusPopup(p));
  });
  for (const layer of ["parcel-fill", "census-pop-fill", "census-house-fill", "grid-fill"]) {
    map.on("mouseenter", layer, () => (map.getCanvas().style.cursor = "pointer"));
    map.on("mouseleave", layer, () => (map.getCanvas().style.cursor = ""));
  }
}

function popup(lngLat, html) {
  new maplibregl.Popup({ closeButton: true, maxWidth: "320px" }).setLngLat(lngLat).setHTML(html).addTo(map);
}

function parcelPopup(p) {
  return `
    <div class="popup-title">필지 ${escapeHtml(p[P.lot] || "")}</div>
    ${row("PNU", p[P.pnu])}
    ${row("용도지역", p[P.zoning])}
    ${row("대표 주용도", p[P.use])}
    ${row("총연면적", `${fmt.format(Math.round(Number(p[P.floorArea] || 0)))}㎡`)}
    ${row("건축물 수", `${fmt.format(Number(p[P.buildingCount] || 0))}동`)}
    ${row("공동주택", percent(p[P.aptRatio]))}
    ${row("근린생활", percent(p[P.neighborhoodRatio]))}
    ${row("업무시설", percent(p[P.officeRatio]))}
    ${row("상업시설", percent(p[P.commercialRatio]))}
  `;
}

function censusPopup(p) {
  return `
    <div class="popup-title">집계구 ${escapeHtml(p.TOT_OA_CD || "")}</div>
    ${row("총인구", `${fmt.format(Number(p.population || 0))}명`)}
    ${row("가구수", `${fmt.format(Number(p.households || 0))}가구`)}
    ${row("평균 가구원수", Number(p.avg_household_size || 0).toFixed(2))}
  `;
}

function row(label, value) {
  return `<div class="popup-row"><span>${escapeHtml(label)}</span><strong>${escapeHtml(value ?? "-")}</strong></div>`;
}

function updateAll() {
  updateVisibility();
  updateFilters();
  updateOpacity();
  updateSummary();
  updateCharts();
}

function updateSummary() {
  const parcels = state.parcelData?.features || [];
  const census = state.censusData?.features || [];
  document.getElementById("parcelCount").textContent = fmt.format(parcels.length);
  document.getElementById("populationTotal").textContent = fmt.format(sum(census, "population"));
  document.getElementById("householdTotal").textContent = fmt.format(sum(census, "households"));
  document.getElementById("buildingTotal").textContent = fmt.format(sum(parcels, P.buildingCount));
}

function updateCharts() {
  if (!state.parcelData || !window.Chart) return;
  const parcels = state.parcelData.features;
  renderChart("useChart", "doughnut", groupCount(parcels, P.use, 7));
  renderChart("zoningChart", "bar", groupCount(parcels, P.zoning, 8));
  renderChart("floorChart", "bar", {
    labels: ["공동주택", "근린생활", "업무", "상업", "기타"],
    values: [
      sum(parcels, P.aptRatio),
      sum(parcels, P.neighborhoodRatio),
      sum(parcels, P.officeRatio),
      sum(parcels, P.commercialRatio),
      sum(parcels, P.otherRatio),
    ],
  });
}

function renderChart(id, type, data) {
  if (state.charts[id]) state.charts[id].destroy();
  const colors = ["#2f80ed", "#1f9d72", "#d97706", "#6b5dd3", "#c85256", "#28795f", "#8b949e", "#9a6b3a"];
  state.charts[id] = new Chart(document.getElementById(id), {
    type,
    data: {
      labels: data.labels,
      datasets: [{ data: data.values, backgroundColor: colors, borderWidth: 0 }],
    },
    options: {
      responsive: true,
      plugins: { legend: { position: type === "doughnut" ? "bottom" : "top", labels: { boxWidth: 10 } } },
      scales: type === "bar" ? { y: { beginAtZero: true, ticks: { precision: 0 } } } : {},
    },
  });
}

function uniqueValues(geojson, key) {
  if (!geojson) return [];
  return [...new Set(geojson.features.map((f) => f.properties[key]).filter(Boolean))].sort((a, b) => String(a).localeCompare(String(b), "ko"));
}

function groupCount(features, key, limit) {
  const counts = new Map();
  for (const f of features) counts.set(f.properties[key] || "미분류", (counts.get(f.properties[key] || "미분류") || 0) + 1);
  const sorted = [...counts.entries()].sort((a, b) => b[1] - a[1]);
  const head = sorted.slice(0, limit);
  const rest = sorted.slice(limit).reduce((acc, item) => acc + item[1], 0);
  if (rest) head.push(["기타", rest]);
  return { labels: head.map((d) => d[0]), values: head.map((d) => d[1]) };
}

function sum(features, key) {
  return Math.round(features.reduce((acc, f) => acc + Number(f.properties[key] || 0), 0));
}

function percent(value) {
  return `${Math.round(Number(value || 0) * 100)}%`;
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;" })[char]);
}

function fitToData(geojson) {
  if (!geojson?.features?.length) return;
  map.resize();
  const bounds = new maplibregl.LngLatBounds();
  for (const feature of geojson.features) extendBounds(bounds, feature.geometry.coordinates);
  map.fitBounds(bounds, { padding: 28, duration: 0, maxZoom: 13.5 });
  setTimeout(() => map.resize(), 100);
}

function extendBounds(bounds, coords) {
  if (typeof coords[0] === "number") {
    bounds.extend(coords);
    return;
  }
  for (const item of coords) extendBounds(bounds, item);
}

function setStatus(message) {
  const el = document.getElementById("status");
  el.textContent = message;
  el.style.display = message ? "block" : "none";
}
