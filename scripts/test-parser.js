#!/usr/bin/env node

/**
 * Test script to verify the GeoJSON parser works correctly
 */

const ozrunwaysService = require('../src/services/ozrunways.service');

// Sample data matching the actual format from tx.ozrunways.com/tx/geo
const sampleData = {
  type: 'FeatureCollection',
  features: [
    {
      type: 'Feature',
      geometry: {
        type: 'Point',
        coordinates: [146.150906, -41.777344]
      },
      properties: {
        name: 'ZGT',
        popupContent: '<h2>ZGT</h2>\n\n<dt>Altitude</dt><dd>2,200 ft</dd>\n<br>\n<dt>Speed</dt><dd>0 kt </dd>\n<br>',
        trk: 202,
        tk: 'BZfcD',
        sim: false,
        age: -507,
        adsb: false,
        suppressed: false
      }
    },
    {
      type: 'Feature',
      geometry: {
        type: 'Point',
        coordinates: [145.475719, -18.262384]
      },
      properties: {
        name: 'MLV',
        popupContent: '<h2>MLV</h2>\n\n<dt>Altitude</dt><dd>3,500 ft</dd>\n<br>\n<dt>Speed</dt><dd>111 kt </dd>\n<br>',
        trk: 346,
        tk: 'RQP87',
        sim: false,
        age: -2,
        adsb: false,
        suppressed: false
      }
    }
  ]
};

console.log('Testing GeoJSON parser...\n');
console.log('Input sample:', JSON.stringify(sampleData, null, 2).substring(0, 200) + '...\n');

const result = ozrunwaysService.parseAircraftData(sampleData);

console.log('Parsed result:');
console.log(JSON.stringify(result, null, 2));

console.log('\n✅ Parser test completed!');
console.log(`Parsed ${result.length} aircraft from ${sampleData.features.length} features`);

// Verify structure
const first = result[0];
if (first) {
  console.log('\nFirst aircraft structure:');
  console.log(`  Callsign: ${first.callsign}`);
  console.log(`  Latitude: ${first.latitude}`);
  console.log(`  Longitude: ${first.longitude}`);
  console.log(`  Altitude: ${first.altitude} ft`);
  console.log(`  Heading: ${first.heading}°`);
  console.log(`  Speed: ${first.speed} kt`);
}

