#!/usr/bin/env node

/**
 * Helper script to test OzRunways endpoints
 * Usage: node scripts/test-endpoint.js <URL>
 * Example: node scripts/test-endpoint.js https://tx.ozrunways.com/api/aircraft
 */

const axios = require('axios');
const WebSocket = require('ws');

const url = process.argv[2];

if (!url) {
  console.error('❌ Please provide a URL');
  console.log('Usage: node scripts/test-endpoint.js <URL>');
  console.log('Example: node scripts/test-endpoint.js https://tx.ozrunways.com/api/aircraft');
  process.exit(1);
}

console.log(`🔍 Testing endpoint: ${url}\n`);

if (url.startsWith('ws://') || url.startsWith('wss://')) {
  // Test WebSocket
  console.log('📡 Testing WebSocket connection...\n');
  
  const ws = new WebSocket(url);
  
  ws.on('open', () => {
    console.log('✅ WebSocket connected!\n');
    console.log('Waiting for messages...\n');
  });
  
  ws.on('message', (data) => {
    console.log('📨 Received message:');
    try {
      const parsed = JSON.parse(data);
      console.log(JSON.stringify(parsed, null, 2));
    } catch (e) {
      console.log(data.toString());
    }
    console.log('\n');
  });
  
  ws.on('error', (error) => {
    console.error('❌ WebSocket error:', error.message);
    process.exit(1);
  });
  
  ws.on('close', () => {
    console.log('🔌 WebSocket closed');
    process.exit(0);
  });
  
  // Close after 10 seconds if no messages
  setTimeout(() => {
    if (ws.readyState === WebSocket.OPEN) {
      console.log('\n⏱️  No messages received in 10 seconds. Closing...');
      ws.close();
    }
  }, 10000);
  
} else {
  // Test HTTP endpoint
  console.log('🌐 Testing HTTP endpoint...\n');
  
  axios.get(url, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (compatible; AircraftTracker/1.0)'
    },
    timeout: 10000
  })
  .then((response) => {
    console.log('✅ Request successful!\n');
    console.log('Status:', response.status);
    console.log('Headers:', JSON.stringify(response.headers, null, 2));
    console.log('\n📦 Response data:');
    console.log(JSON.stringify(response.data, null, 2));
  })
  .catch((error) => {
    console.error('❌ Request failed:');
    if (error.response) {
      console.error('Status:', error.response.status);
      console.error('Data:', error.response.data);
    } else {
      console.error('Error:', error.message);
    }
    process.exit(1);
  });
}

