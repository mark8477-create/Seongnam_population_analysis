# GitHub Pages deployment

## Recommended publish root

Use `10_GitHub_Pages_배포용_웹페이지` as the GitHub Pages publish root.

Then the site opens from the repository Pages URL through the root `index.html`.

The app reads browser-ready data from:

```text
./data_bundle.js
```

For direct local opening, `prototype_geojson/data_bundle.js` contains the same browser-ready GeoJSON data and is loaded before `src/main.js`. This allows `index.html` to work without a local server.

If processed data changes, rebuild the precise browser GeoJSON and bundle:

```powershell
& 'C:\Users\dydtm\AppData\Local\Python\bin\python.exe' .\scripts\build_web_bundle.py
```

## Local preview

Run:

```bat
start_local_server.bat
```

Then open:

```text
http://127.0.0.1:8000/
```

You can also open `index.html` directly from the file explorer.
