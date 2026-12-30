# RoofView

**Free, open-source roof measurement from aerial imagery.** Find a property, load public overhead imagery, select a building footprint when available, enter the roof pitch you measured, and create a printable report. Or upload your own straight-down photo and trace the roof yourself.

RoofView is an independent community tool. It is not EagleView, and it does not copy EagleView's imagery, measurements, or reports.

## What it does

- Searches U.S. addresses through the U.S. Census Geocoder, or accepts decimal coordinates.
- Retrieves public NAIP imagery through the USGS National Map ImageServer.
- Offers building outlines from FEMA's USA Structures open-data service when a matching outline is available.
- Lets the user select an outline or trace roof planes and roof edges manually.
- Uses the entered pitch and image scale to calculate areas, squares, and line lengths.
- Saves reports and uploaded images locally in the browser's IndexedDB.
- Provides a printable report with its scale and source visible.

No sign-in, API key, paid imagery subscription, or per-report charge is required. The U.S. imagery search is currently limited to the contiguous United States. Public provider availability, coverage, and response times can change. If a lookup is unavailable, the manual photo upload remains available.

## Run it yourself

Requirements: Node.js 20+ and npm.

```sh
npm install
npm run dev
```

Open the local URL printed by Vite. To build and run the production server:

```sh
npm run build
npm start
```

`npm test` runs the coordinate parser tests. The API uses `API_PORT` (default `4178`); the website uses `PORT` (default `5173` in development). `npm start` serves the built website and API together; its default port is `4178`. No credentials or `.env` file are needed.

The GitHub repository contains only RoofView. It does not include the separate _/\\_ Storm Claim product.

## Measurement and privacy notes

- Address and coordinate searches are sent to the U.S. Census Geocoder, USGS National Map and, when available, FEMA USA Structures.
- Uploaded property photos and saved reports stay in this browser unless you choose to export, print, or share them yourself.
- The app does not automatically determine pitch. Enter a pitch measured in the field; building outlines are footprints, not roof-plane measurements.
- Aerial image age, angle, resolution, snow, trees, and footprint accuracy vary. Treat the report as an estimating aid and verify critical dimensions onsite before ordering materials or submitting an insurance claim.
- RoofView's public lookup service is intended for normal interactive use, not bulk scraping or a guaranteed commercial data feed.

## Data sources

- [USGS National Map / USDA NAIP imagery](https://www.usgs.gov/programs/national-geospatial-program/national-map)
- [U.S. Census Geocoder](https://geocoding.geo.census.gov/)
- [FEMA USA Structures](https://gis-fema.hub.arcgis.com/pages/usa-structures)
- Coordinate parsing includes a small MIT-licensed adaptation from [God's Eye View](https://github.com/allerion-systems/gods-eye-view), credited in `server/gods-eye/coordinateParser.js`; see its accompanying license.

## License

RoofView's original code is released under the [MIT License](LICENSE). Third-party code and public data remain under their respective licenses and terms; see `server/gods-eye/LICENSE-GODS-EYE-VIEW` and the source links above.
