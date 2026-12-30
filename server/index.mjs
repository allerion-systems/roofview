import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseCoordinateQuery } from "./gods-eye/coordinateParser.js";

const app = express();
const port = Number(process.env.API_PORT || process.env.PORT || 4178);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const publicDir = path.join(root, "dist/public");
const size = 960;
const groundFeet = 600;

app.use(express.json({ limit: "1kb" }));

async function getJson(url, params = {}) {
  const target = new URL(url);
  for (const [key, value] of Object.entries(params)) target.searchParams.set(key, value);
  const response = await fetch(target, {
    signal: AbortSignal.timeout(14000),
  });
  if (!response.ok) throw new Error(`Provider returned ${response.status}`);
  return response.json();
}

app.post("/api/roofview/aerial", async (req, res) => {
  const address = typeof req.body?.address === "string" ? req.body.address.trim() : "";
  if (address.length < 5 || address.length > 240) {
    return res.status(400).json({ error: "Enter a street address, city and state, or latitude and longitude." });
  }

  try {
    let lat, lon, matchedAddress;
    const coordinate = parseCoordinateQuery(address);
    if (coordinate) {
      ({ lat, lon } = coordinate);
      matchedAddress = `${lat}, ${lon}`;
    } else {
      const geocoded = await getJson(
        "https://geocoding.geo.census.gov/geocoder/locations/onelineaddress",
        { address, benchmark: "Public_AR_Current", format: "json" },
      );
      const matches = geocoded?.result?.addressMatches ?? [];
      if (matches.length !== 1) {
        return res.status(404).json({ error: "No unique address match. Include the city, state and ZIP code." });
      }
      ({ x: lon, y: lat } = matches[0].coordinates);
      matchedAddress = matches[0].matchedAddress;
    }

    if (!(lon >= -125 && lon <= -66 && lat >= 24 && lat <= 50)) {
      return res.status(404).json({ error: "Address search currently covers the contiguous United States." });
    }

    // A square image covers a fixed ground footprint; compensate for Web Mercator's local scale.
    const radians = (lat * Math.PI) / 180;
    const span = (groundFeet * 0.3048) / Math.cos(radians);
    const left = (6378137 * lon * Math.PI) / 180 - span / 2;
    const top = 6378137 * Math.asinh(Math.tan(radians)) + span / 2;
    const bbox = [left, top - span, left + span, top].join(",");

    const imageryUrl = new URL(
      "https://imagery.nationalmap.gov/arcgis/rest/services/USGSNAIPImagery/ImageServer/exportImage",
    );
    imageryUrl.search = new URLSearchParams({
      bbox,
      bboxSR: "3857",
      imageSR: "3857",
      size: `${size},${size}`,
      format: "jpg",
      f: "image",
    }).toString();

    const footprintUrl = new URL(
      "https://services2.arcgis.com/FiaPA4ga0iQKduv3/arcgis/rest/services/USA_Structures_View/FeatureServer/0/query",
    );
    footprintUrl.search = new URLSearchParams({
      geometry: bbox,
      geometryType: "esriGeometryEnvelope",
      inSR: "3857",
      outSR: "3857",
      returnGeometry: "true",
      outFields: "OBJECTID",
      f: "json",
    }).toString();

    const [imageResponse, structureData] = await Promise.all([
      fetch(imageryUrl, { signal: AbortSignal.timeout(20000) }),
      getJson(footprintUrl).catch(() => ({ features: [] })),
    ]);
    if (!imageResponse.ok || !imageResponse.headers.get("content-type")?.includes("image/jpeg")) {
      throw new Error("The USGS aerial imagery provider did not return a photo.");
    }
    const image = Buffer.from(await imageResponse.arrayBuffer());
    if (image.length < 6500) throw new Error("The aerial imagery response was empty.");

    const scale = size / span;
    const outlines = (structureData.features ?? []).flatMap(({ geometry }) => {
      // Only offer complete, single-ring building outlines fully inside the photo.
      if (geometry?.rings?.length !== 1) return [];
      const points = geometry.rings[0].slice(0, -1).map(([x, y]) => ({
        x: (x - left) * scale,
        y: (top - y) * scale,
      }));
      if (points.length < 3 || !points.every((p) => p.x >= 0 && p.y >= 0 && p.x <= size && p.y <= size)) return [];
      return [points];
    });

    res.set("Cache-Control", "no-store").json({
      address: matchedAddress,
      image: `data:image/jpeg;base64,${image.toString("base64")}`,
      size,
      feet: groundFeet,
      lat,
      lon,
      outlines,
    });
  } catch (error) {
    console.error("Aerial lookup failed", error);
    res.status(502).json({ error: "Aerial imagery is temporarily unavailable. Retry or upload your own overhead photo." });
  }
});

app.use(express.static(publicDir));
app.get("/{*path}", (_req, res) => res.sendFile(path.join(publicDir, "index.html")));
app.listen(port, "0.0.0.0", () => {
  console.info(`RoofView listening on ${port}`);
});
