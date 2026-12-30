// Adapted from https://github.com/allerion-systems/gods-eye-view/blob/main/src/search/coordinateParser.js
// Copyright (c) 2026 Bilawal Sidhu. MIT licensed; see LICENSE-GODS-EYE-VIEW.
// RoofView uses only strict decimal/DMS/geo: coordinate parsing. Grid references
// and plus codes deliberately decline rather than guessing.
const COMPONENT =
  /^([NSEW])?\s*([+-]?(?:\d+(?:\.\d+)?|\.\d+))\s*°?\s*([NSEW])?$/i;
const GEO_URI =
  /^geo:(-?\d{1,2}(?:\.\d+)?),(-?\d{1,3}(?:\.\d+)?)(?:;crs=wgs84)?$/i;
const DMS_COMPONENT =
  /^([NSEW])?\s*([+-])?(\d{1,3})\s*[°º]\s*(\d{1,2}(?:\.\d+)?)\s*['′’]\s*(?:(\d{1,2}(?:\.\d+)?)\s*(?:"|″|”|''|′′))?\s*([NSEW])?$/i;
const LATITUDE_LETTERS = new Set(["N", "S"]);

function readComponent(text) {
  const match = COMPONENT.exec(String(text).trim());
  if (!match) return readDmsComponent(text);
  const [, before, digits, after] = match;
  if (before && after) return null;
  const letter = (before || after || "").toUpperCase();
  const value = Number(digits);
  if (!Number.isFinite(value) || (letter && /^[+-]/.test(digits))) return null;
  if (!letter) return { value, axis: null };
  const magnitude = Math.abs(value);
  return {
    value: letter === "S" || letter === "W" ? -magnitude : magnitude,
    axis: letter ? (LATITUDE_LETTERS.has(letter) ? "lat" : "lon") : null,
  };
}

function readDmsComponent(text) {
  const match = DMS_COMPONENT.exec(String(text).trim());
  if (!match) return null;
  const [, before, sign, degrees, minutes, seconds, after] = match;
  if (before && after) return null;
  const letter = (before || after || "").toUpperCase();
  if (letter && sign) return null;
  if (seconds !== undefined && minutes.includes(".")) return null;
  if (Number(minutes) >= 60 || (seconds !== undefined && Number(seconds) >= 60)) return null;
  const magnitude = Number(degrees) + Number(minutes) / 60 + Number(seconds ?? 0) / 3600;
  if (!Number.isFinite(magnitude)) return null;
  if (!letter) return { value: sign === "-" ? -magnitude : magnitude, axis: null };
  return {
    value: letter === "S" || letter === "W" ? -magnitude : magnitude,
    axis: LATITUDE_LETTERS.has(letter) ? "lat" : "lon",
  };
}

function splitComponents(query) {
  const text = String(query).trim();
  if (!text) return null;
  if (/[,;]/.test(text)) {
    const parts = text.split(/[,;]/).map((part) => part.trim());
    return parts.length === 2 && parts.every(Boolean) ? parts : null;
  }
  const words = text.split(/\s+/);
  if (words.length > 14) return null;
  let result = null;
  for (let boundary = words.length - 1; boundary > 0; boundary -= 1) {
    const parts = [words.slice(0, boundary).join(" "), words.slice(boundary).join(" ")];
    if (parts.every((part) => readComponent(part))) {
      if (result) return null;
      result = parts;
    }
  }
  return result;
}

export function parseCoordinateQuery(query) {
  if (typeof query !== "string") return null;
  const text = query.trim();
  const parts = /^geo:/i.test(text) ? GEO_URI.exec(text)?.slice(1, 3) : splitComponents(text);
  if (!parts) return null;
  const first = readComponent(parts[0]);
  const second = readComponent(parts[1]);
  if (!first || !second || (first.axis && first.axis === second.axis)) return null;
  const lat = first.axis === "lon" || second.axis === "lat" ? second.value : first.value;
  const lon = first.axis === "lon" || second.axis === "lat" ? first.value : second.value;
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || lat < -90 || lat > 90 || lon < -180 || lon > 180) return null;
  return { lat, lon, label: `${Math.abs(lat).toFixed(4)}° ${lat >= 0 ? "N" : "S"}, ${Math.abs(lon).toFixed(4)}° ${lon >= 0 ? "E" : "W"}` };
}
