#!/usr/bin/env node

/**
 * Test full integration: fetch from endpoint and parse
 */

const ozrunwaysService = require('../src/services/ozrunways.service');

async function testIntegration() {
  console.log('🧪 Testing full integration...\n');
  console.log('Fetching from: https://tx.ozrunways.com/tx/geo\n');

  try {
    const aircraft = await ozrunwaysService.fetchAircraftHTTP('https://tx.ozrunways.com/tx/geo');
    
    console.log(`✅ Successfully fetched and parsed ${aircraft.length} aircraft!\n`);
    
    if (aircraft.length > 0) {
      console.log('Sample aircraft (first 5):');
      aircraft.slice(0, 5).forEach((plane, idx) => {
        console.log(`\n${idx + 1}. ${plane.callsign}`);
        console.log(`   Position: ${plane.latitude.toFixed(6)}, ${plane.longitude.toFixed(6)}`);
        console.log(`   Altitude: ${plane.altitude} ft`);
        console.log(`   Heading: ${plane.heading}°`);
        console.log(`   Speed: ${plane.speed} kt`);
      });
      
      console.log(`\n✅ Integration test passed!`);
      console.log(`   Total aircraft: ${aircraft.length}`);
      console.log(`   All aircraft have valid coordinates: ${aircraft.every(p => !isNaN(p.latitude) && !isNaN(p.longitude))}`);
    } else {
      console.log('⚠️  No aircraft found in response');
    }
  } catch (error) {
    console.error('❌ Integration test failed:', error.message);
    process.exit(1);
  }
}

testIntegration();

