#!/usr/bin/env node

// Converts the full City of Cape Town "Street Address Numbers" GeoJSON export into a much
// smaller GeoJSON suitable for hosting/loading as a WME overlay layer.
//
// Two things make the source file (Street_Address_Numbers.geojson, ~350MB) too big to ship:
//  1. `FULL_ADR` bakes in the suburb name (e.g. "2 SURF Way KOMMETJIE"), which is redundant
//     for an on-map label - we only want the house number + street (e.g. "2 SURF Way").
//  2. Every feature carries a dozen properties (OBJECTID, suburb, lifecycle/status keys,
//     estate key, etc.) that nothing downstream reads.
//
// This script streams the source file line-by-line (one Feature per line in the source
// export, so no full-document JSON parse is needed), keeps only a single `label` property
// per feature, rounds coordinates to ~1m precision, and writes minified GeoJSON.
//
// Usage: node scripts/build-street-addresses.js [input.geojson] [output.geojson]

const fs = require('fs');
const readline = require('readline');

const inputPath = process.argv[2] || 'Street_Address_Numbers.geojson';
const outputPath = process.argv[3] || 'coct-street-address.geojson';

// ~1m precision at Cape Town's latitude is plenty for an address label point.
const COORD_PRECISION = 6;
function roundCoord(n) {
  return Math.round(n * 10 ** COORD_PRECISION) / 10 ** COORD_PRECISION;
}

function houseNumberAndStreet(properties) {
  const prf = (properties.ADR_NO_PRF || '').trim();
  const no = properties.ADR_NO != null ? String(properties.ADR_NO).trim() : '';
  const sfx = (properties.ADR_NO_SFX || '').trim();
  const streetName = (properties.STR_NAME || '').trim();
  const streetType = (properties.LU_STR_NAME_TYPE || '').trim();

  const number = [prf, no, sfx].filter(Boolean).join('');
  const street = [streetName, streetType === 'None' ? '' : streetType].filter(Boolean).join(' ');

  return [number, street].filter(Boolean).join(' ');
}

async function main() {
  const rl = readline.createInterface({
    input: fs.createReadStream(inputPath, { encoding: 'utf8' }),
    crlfDelay: Infinity
  });

  const out = fs.createWriteStream(outputPath, { encoding: 'utf8' });
  out.write('{"type":"FeatureCollection","features":[');

  let featureCount = 0;
  let skipped = 0;

  for await (const rawLine of rl) {
    const line = rawLine.trim().replace(/,$/, '');
    if (!line.startsWith('{ "type": "Feature"')) continue; // skip header/footer lines

    let feature;
    try {
      feature = JSON.parse(line);
    } catch (err) {
      skipped += 1;
      continue;
    }

    const label = houseNumberAndStreet(feature.properties || {});
    const coords = feature.geometry?.coordinates;
    if (!label || !coords) {
      skipped += 1;
      continue;
    }

    const compact = {
      type: 'Feature',
      properties: { label },
      geometry: { type: 'Point', coordinates: [roundCoord(coords[0]), roundCoord(coords[1])] }
    };

    if (featureCount > 0) out.write(',');
    out.write(JSON.stringify(compact));
    featureCount += 1;
  }

  out.write(']}');
  await new Promise((resolve, reject) => out.end((err) => (err ? reject(err) : resolve())));

  console.log(`Wrote ${featureCount} feature(s) to ${outputPath} (skipped ${skipped}).`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
