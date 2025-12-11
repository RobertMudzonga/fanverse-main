/**
 * Test API-Football API Key
 * Run with: node scripts/testApiKey.js
 */

const axios = require('axios');

const API_BASE_URL = 'https://v3.football.api-sports.io';
const API_SPORTS_KEY = '5fd9f14a93a7678d2f1db91469d843df';

const headers = {
  'x-apisports-key': API_SPORTS_KEY,
};

async function testAPIKey() {
  console.log('🔍 Testing API-Football API Key...\n');
  
  // Test 1: Get current season
  try {
    const seasonsResponse = await axios.get(`${API_BASE_URL}/leagues/seasons`, { headers });
    console.log('✅ Seasons endpoint works');
    console.log('Available seasons:', seasonsResponse.data.response?.slice(0, 5) || 'No data');
  } catch (error) {
    console.error('❌ Seasons endpoint failed:', error.response?.data || error.message);
  }
  
  // Test 2: Get leagues (simple call)
  try {
    const currentYear = new Date().getFullYear();
    const month = new Date().getMonth() + 1;
    const season = month >= 7 ? currentYear : currentYear - 1;
    
    console.log(`\n🔍 Testing leagues endpoint with season: ${season}`);
    const leaguesResponse = await axios.get(`${API_BASE_URL}/leagues?season=${season}`, { headers });
    console.log('✅ Leagues endpoint works');
    console.log(`Received ${leaguesResponse.data.results || 0} leagues`);
    if (leaguesResponse.data.response && leaguesResponse.data.response.length > 0) {
      console.log('Sample league:', leaguesResponse.data.response[0].league?.name);
    }
  } catch (error) {
    console.error('❌ Leagues endpoint failed:', error.response?.data || error.message);
    if (error.response?.data?.errors) {
      console.error('API Errors:', error.response.data.errors);
    }
  }
  
  // Test 3: Get fixtures for today
  try {
    const today = new Date().toISOString().split('T')[0];
    console.log(`\n🔍 Testing fixtures endpoint for today: ${today}`);
    const fixturesResponse = await axios.get(`${API_BASE_URL}/fixtures?date=${today}`, { headers });
    console.log('✅ Fixtures endpoint works');
    console.log(`Received ${fixturesResponse.data.results || 0} fixtures`);
    if (fixturesResponse.data.response && fixturesResponse.data.response.length > 0) {
      const fixture = fixturesResponse.data.response[0];
      console.log('Sample fixture:', `${fixture.teams?.home?.name} vs ${fixture.teams?.away?.name}`);
    }
  } catch (error) {
    console.error('❌ Fixtures endpoint failed:', error.response?.data || error.message);
    if (error.response?.data?.errors) {
      console.error('API Errors:', error.response.data.errors);
    }
  }
  
  // Test 4: Check rate limits
  try {
    const statusResponse = await axios.get(`${API_BASE_URL}/status`, { headers });
    console.log('\n📊 API Status:');
    console.log(JSON.stringify(statusResponse.data, null, 2));
  } catch (error) {
    console.error('❌ Status endpoint failed:', error.response?.data || error.message);
  }
}

testAPIKey()
  .then(() => {
    console.log('\n✅ API testing complete!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n❌ API testing failed:', error);
    process.exit(1);
  });

