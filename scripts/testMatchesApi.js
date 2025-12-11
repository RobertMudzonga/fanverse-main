/**
 * Test Matches/Fixtures API
 * Run with: node scripts/testMatchesApi.js
 * 
 * This script tests if the API is returning matches correctly
 */

const axios = require('axios');

const API_BASE_URL = 'https://v3.football.api-sports.io';
const API_SPORTS_KEY = '5fd9f14a93a7678d2f1db91469d843df';

const headers = {
  'x-apisports-key': API_SPORTS_KEY,
};

// Helper to format date
function formatDate(date) {
  return date.toISOString().split('T')[0];
}

// Helper to get current season
function getCurrentSeason() {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth() + 1;
  return month >= 7 ? year : year - 1;
}

async function testMatchesAPI() {
  console.log('🔍 Testing Matches/Fixtures API...\n');
  console.log('='.repeat(60));
  
  // Test 1: Get Live Matches
  console.log('\n📊 TEST 1: Live Matches');
  console.log('-'.repeat(60));
  try {
    const liveResponse = await axios.get(`${API_BASE_URL}/fixtures?live=all`, { 
      headers,
      timeout: 30000 
    });
    
    console.log('✅ Live matches request successful');
    console.log(`Status: ${liveResponse.status}`);
    console.log(`Results: ${liveResponse.data.results || 0} matches`);
    
    if (liveResponse.data.response && liveResponse.data.response.length > 0) {
      console.log(`\n📋 Sample Live Match:`);
      const match = liveResponse.data.response[0];
      console.log(`  League: ${match.league?.name || 'N/A'}`);
      console.log(`  Teams: ${match.teams?.home?.name || 'N/A'} vs ${match.teams?.away?.name || 'N/A'}`);
      console.log(`  Score: ${match.goals?.home ?? '-'} - ${match.goals?.away ?? '-'}`);
      console.log(`  Status: ${match.fixture?.status?.short || 'N/A'}`);
      console.log(`  Time: ${match.fixture?.status?.elapsed || 'N/A'}'`);
    } else {
      console.log('⚠️  No live matches found');
    }
    
    if (liveResponse.data.errors && liveResponse.data.errors.length > 0) {
      console.log('\n⚠️  API Errors:', liveResponse.data.errors);
    }
  } catch (error) {
    console.error('❌ Live matches request failed');
    if (error.response) {
      console.error(`Status: ${error.response.status}`);
      console.error('Response:', JSON.stringify(error.response.data, null, 2));
    } else {
      console.error('Error:', error.message);
    }
  }
  
  // Test 2: Get Upcoming Matches (Today)
  console.log('\n📊 TEST 2: Upcoming Matches (Today)');
  console.log('-'.repeat(60));
  try {
    const today = formatDate(new Date());
    const upcomingResponse = await axios.get(`${API_BASE_URL}/fixtures?date=${today}`, { 
      headers,
      timeout: 30000 
    });
    
    console.log('✅ Upcoming matches request successful');
    console.log(`Date: ${today}`);
    console.log(`Status: ${upcomingResponse.status}`);
    console.log(`Results: ${upcomingResponse.data.results || 0} matches`);
    
    if (upcomingResponse.data.response && upcomingResponse.data.response.length > 0) {
      console.log(`\n📋 Sample Upcoming Match:`);
      const match = upcomingResponse.data.response[0];
      console.log(`  League: ${match.league?.name || 'N/A'}`);
      console.log(`  Teams: ${match.teams?.home?.name || 'N/A'} vs ${match.teams?.away?.name || 'N/A'}`);
      console.log(`  Date: ${match.fixture?.date || 'N/A'}`);
      console.log(`  Status: ${match.fixture?.status?.short || 'N/A'}`);
    } else {
      console.log('⚠️  No upcoming matches found for today');
    }
  } catch (error) {
    console.error('❌ Upcoming matches request failed');
    if (error.response) {
      console.error(`Status: ${error.response.status}`);
      console.error('Response:', JSON.stringify(error.response.data, null, 2));
    } else {
      console.error('Error:', error.message);
    }
  }
  
  // Test 3: Get Upcoming Matches (Date Range)
  console.log('\n📊 TEST 3: Upcoming Matches (Date Range)');
  console.log('-'.repeat(60));
  try {
    const today = new Date();
    const endDate = new Date(today);
    endDate.setDate(today.getDate() + 14);
    
    const fromDate = formatDate(today);
    const toDate = formatDate(endDate);
    
    const rangeResponse = await axios.get(`${API_BASE_URL}/fixtures?from=${fromDate}&to=${toDate}`, { 
      headers,
      timeout: 30000 
    });
    
    console.log('✅ Date range matches request successful');
    console.log(`Date Range: ${fromDate} to ${toDate}`);
    console.log(`Status: ${rangeResponse.status}`);
    console.log(`Results: ${rangeResponse.data.results || 0} matches`);
    
    if (rangeResponse.data.response && rangeResponse.data.response.length > 0) {
      console.log(`\n📋 Sample Matches from Range:`);
      rangeResponse.data.response.slice(0, 3).forEach((match, idx) => {
        console.log(`  ${idx + 1}. ${match.teams?.home?.name || 'N/A'} vs ${match.teams?.away?.name || 'N/A'}`);
        console.log(`     League: ${match.league?.name || 'N/A'}, Date: ${match.fixture?.date || 'N/A'}`);
      });
    } else {
      console.log('⚠️  No matches found in date range');
    }
  } catch (error) {
    console.error('❌ Date range matches request failed');
    if (error.response) {
      console.error(`Status: ${error.response.status}`);
      console.error('Response:', JSON.stringify(error.response.data, null, 2));
    } else {
      console.error('Error:', error.message);
    }
  }
  
  // Test 4: Get Matches by League (Premier League)
  console.log('\n📊 TEST 4: Matches by League (Premier League)');
  console.log('-'.repeat(60));
  try {
    const season = getCurrentSeason();
    const leagueId = 39; // Premier League
    
    const leagueResponse = await axios.get(`${API_BASE_URL}/fixtures?league=${leagueId}&season=${season}`, { 
      headers,
      timeout: 30000 
    });
    
    console.log('✅ League matches request successful');
    console.log(`League ID: ${leagueId} (Premier League)`);
    console.log(`Season: ${season}`);
    console.log(`Status: ${leagueResponse.status}`);
    console.log(`Results: ${leagueResponse.data.results || 0} matches`);
    
    if (leagueResponse.data.response && leagueResponse.data.response.length > 0) {
      console.log(`\n📋 Sample League Matches:`);
      leagueResponse.data.response.slice(0, 3).forEach((match, idx) => {
        console.log(`  ${idx + 1}. ${match.teams?.home?.name || 'N/A'} vs ${match.teams?.away?.name || 'N/A'}`);
        console.log(`     Date: ${match.fixture?.date || 'N/A'}, Status: ${match.fixture?.status?.short || 'N/A'}`);
      });
    } else {
      console.log('⚠️  No matches found for this league');
    }
  } catch (error) {
    console.error('❌ League matches request failed');
    if (error.response) {
      console.error(`Status: ${error.response.status}`);
      console.error('Response:', JSON.stringify(error.response.data, null, 2));
    } else {
      console.error('Error:', error.message);
    }
  }
  
  // Test 5: Get Matches by League + Date
  console.log('\n📊 TEST 5: Matches by League + Date');
  console.log('-'.repeat(60));
  try {
    const season = getCurrentSeason();
    const leagueId = 39; // Premier League
    const today = formatDate(new Date());
    
    const leagueDateResponse = await axios.get(
      `${API_BASE_URL}/fixtures?league=${leagueId}&season=${season}&date=${today}`, 
      { headers, timeout: 30000 }
    );
    
    console.log('✅ League + Date matches request successful');
    console.log(`League ID: ${leagueId}, Date: ${today}`);
    console.log(`Status: ${leagueDateResponse.status}`);
    console.log(`Results: ${leagueDateResponse.data.results || 0} matches`);
    
    if (leagueDateResponse.data.response && leagueDateResponse.data.response.length > 0) {
      console.log(`\n📋 Matches Found:`);
      leagueDateResponse.data.response.forEach((match, idx) => {
        console.log(`  ${idx + 1}. ${match.teams?.home?.name || 'N/A'} vs ${match.teams?.away?.name || 'N/A'}`);
        console.log(`     Status: ${match.fixture?.status?.short || 'N/A'}`);
      });
    } else {
      console.log('⚠️  No matches found for this league on this date');
    }
  } catch (error) {
    console.error('❌ League + Date matches request failed');
    if (error.response) {
      console.error(`Status: ${error.response.status}`);
      console.error('Response:', JSON.stringify(error.response.data, null, 2));
    } else {
      console.error('Error:', error.message);
    }
  }
  
  // Test 6: Check API Status and Rate Limits
  console.log('\n📊 TEST 6: API Status & Rate Limits');
  console.log('-'.repeat(60));
  try {
    const statusResponse = await axios.get(`${API_BASE_URL}/status`, { headers });
    console.log('✅ Status endpoint works');
    console.log(JSON.stringify(statusResponse.data, null, 2));
  } catch (error) {
    console.error('❌ Status endpoint failed');
    if (error.response) {
      console.error('Response:', JSON.stringify(error.response.data, null, 2));
    } else {
      console.error('Error:', error.message);
    }
  }
  
  console.log('\n' + '='.repeat(60));
  console.log('✅ API Testing Complete!');
}

// Run the tests
testMatchesAPI()
  .then(() => {
    console.log('\n');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n❌ Testing failed with error:', error);
    process.exit(1);
  });

