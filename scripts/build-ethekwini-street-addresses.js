#!/usr/bin/env node

// Converts the full eThekwini "Street Address" GeoJSON export into a much smaller GeoJSON
// suitable for hosting/loading as a WME overlay layer, mirroring build-street-addresses.js.
//
// The source file ships as a single-line, ~200MB FeatureCollection with a dozen properties
// per feature (OBJECTID, SUBURB, DISTRICT, PLAN_UNIT, WARDNO, GlobalID, ...) that nothing
// downstream reads. We only want the house number + street (e.g. "130 GREENVALE AVENUE").
//
// Usage: node scripts/build-ethekwini-street-addresses.js [input.geojson] [output.geojson]

const fs = require('fs');

const inputPath = process.argv[2] || 'Street_Address_7107693088658488951.geojson';
const outputPath = process.argv[3] || 'ethekwini-street-address.geojson';

// ~1m precision is plenty for an address label point.
const COORD_PRECISION = 6;
function roundCoord(n) {
  return Math.round(n * 10 ** COORD_PRECISION) / 10 ** COORD_PRECISION;
}

function houseNumberAndStreet(properties) {
  const no = (properties.STRNUM || '').toString().trim();
  const streetName = (properties.STRNAME || '').trim();
  const streetType = (properties.STRTYPE || '').trim();

  const street = [streetName, streetType].filter(Boolean).join(' ');

  return [no, street].filter(Boolean).join(' ');
}

function main() {
  const text = fs.readFileSync(inputPath, 'utf8');
  const out = fs.createWriteStream(outputPath, { encoding: 'utf8' });
  out.write('{"type":"FeatureCollection","features":[');

  let featureCount = 0;
  let skipped = 0;
  let wroteAny = false;

  const marker = '{"type":"Feature"';
  let pos = text.indexOf(marker);

  while (pos !== -1) {
    // Walk forward counting brace depth (string/escape aware) to find this feature's end.
    let i = pos;
    let depth = 0;
    let inString = false;
    let escaped = false;

    for (; i < text.length; i += 1) {
      const ch = text[i];
      if (inString) {
        if (escaped) escaped = false;
        else if (ch === '\\') escaped = true;
        else if (ch === '"') inString = false;
        continue;
      }
      if (ch === '"') inString = true;
      else if (ch === '{') depth += 1;
      else if (ch === '}') {
        depth -= 1;
        if (depth === 0) break;
      }
    }

    const featureText = text.slice(pos, i + 1);

    let feature;
    try {
      feature = JSON.parse(featureText);
    } catch (err) {
      feature = null;
    }

    const label = feature ? houseNumberAndStreet(feature.properties || {}) : '';
    const coords = feature?.geometry?.coordinates;
    if (!label || !coords) {
      skipped += 1;
    } else {
      const compact = {
        type: 'Feature',
        properties: { label },
        geometry: { type: 'Point', coordinates: [roundCoord(coords[0]), roundCoord(coords[1])] }
      };
      if (wroteAny) out.write(',');
      out.write(JSON.stringify(compact));
      wroteAny = true;
      featureCount += 1;
    }

    pos = text.indexOf(marker, i + 1);
  }

  out.write(']}');
  out.end();

  console.log(`Wrote ${featureCount} feature(s) to ${outputPath} (skipped ${skipped}).`);
}

main();
