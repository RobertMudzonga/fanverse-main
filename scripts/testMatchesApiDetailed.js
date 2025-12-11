/**
 * Detailed Test for Matches API - Testing the exact queries used in the app
 * Run with: node scripts/testMatchesApiDetailed.js
 */

const axios = require('axios');

const API_BASE_URL = 'https://v3.football.api-sports.io';
const API_SPORTS_KEY = '5fd9f14a93a7678d2f1db91469d843df';

const headers = {
  'x-apisports-key': API_SPORTS_KEY,
};

function getCurrentSeason() {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth() + 1;
  return month >= 7 ? year : year - 1;
}

function formatDate(date) {
  return date.toISOString().split('T')[0];
}

async function testAppQueries() {
  console.log('🔍 Testing Exact Queries Used in App...\n');
  console.log('='.repeat(70));
  
  // Test the exact query from MatchesScreen
  console.log('\n📊 TEST: MatchesScreen Query Pattern');
  console.log('-'.repeat(70));
  
  const season = getCurrentSeason();
  console.log(`Current Season: ${season}`);
  
  // Get a sample league (Premier League = 39)
  const testLeagueId = 39;
  
  try {
    // Test 1: Live matches for league
    console.log(`\n1️⃣  Testing: Live matches for league ${testLeagueId}`);
    const liveResponse = await axios.get(
      `${API_BASE_URL}/fixtures?league=${testLeagueId}&live=all`,
      { headers, timeout: 30000 }
    );
    console.log(`   ✅ Status: ${liveResponse.status}`);
    console.log(`   📊 Results: ${liveResponse.data.results || 0} matches`);
    if (liveResponse.data.response && liveResponse.data.response.length > 0) {
      console.log(`   📋 Sample: ${liveResponse.data.response[0].teams?.home?.name} vs ${liveResponse.data.response[0].teams?.away?.name}`);
    }
  } catch (error) {
    console.log(`   ❌ Failed: ${error.response?.status || error.message}`);
  }
  
  // Test 2: Upcoming matches with date range (exact app query)
  console.log(`\n2️⃣  Testing: Upcoming matches with date range (app query)`);
  const today = new Date();
  const endDate = new Date(today);
  endDate.setDate(today.getDate() + 14);
  
  const fromDate = formatDate(today);
  const toDate = formatDate(endDate);
  
  console.log(`   Date Range: ${fromDate} to ${toDate}`);
  
  try {
    const rangeResponse = await axios.get(
      `${API_BASE_URL}/fixtures?league=${testLeagueId}&from=${fromDate}&to=${toDate}`,
      { headers, timeout: 30000 }
    );
    console.log(`   ✅ Status: ${rangeResponse.status}`);
    console.log(`   📊 Results: ${rangeResponse.data.results || 0} matches`);
    
    if (rangeResponse.data.response && rangeResponse.data.response.length > 0) {
      console.log(`   📋 Sample matches:`);
      rangeResponse.data.response.slice(0, 5).forEach((match, idx) => {
        const matchDate = match.fixture?.date ? new Date(match.fixture.date).toLocaleDateString() : 'N/A';
        console.log(`      ${idx + 1}. ${match.teams?.home?.name} vs ${match.teams?.away?.name} - ${matchDate} (${match.fixture?.status?.short})`);
      });
    } else {
      console.log(`   ⚠️  No matches in date range`);
      
      // Try without league filter
      console.log(`\n   🔄 Trying without league filter...`);
      const noLeagueResponse = await axios.get(
        `${API_BASE_URL}/fixtures?from=${fromDate}&to=${toDate}`,
        { headers, timeout: 30000 }
      );
      console.log(`   ✅ Status: ${noLeagueResponse.status}`);
      console.log(`   📊 Results: ${noLeagueResponse.data.results || 0} matches`);
    }
  } catch (error) {
    console.log(`   ❌ Failed: ${error.response?.status || error.message}`);
    if (error.response?.data) {
      console.log(`   Error details:`, JSON.stringify(error.response.data, null, 2));
    }
  }
  
  // Test 3: Try with season parameter
  console.log(`\n3️⃣  Testing: Date range WITH season parameter`);
  try {
    const seasonResponse = await axios.get(
      `${API_BASE_URL}/fixtures?league=${testLeagueId}&season=${season}&from=${fromDate}&to=${toDate}`,
      { headers, timeout: 30000 }
    );
    console.log(`   ✅ Status: ${seasonResponse.status}`);
    console.log(`   📊 Results: ${seasonResponse.data.results || 0} matches`);
    
    if (seasonResponse.data.response && seasonResponse.data.response.length > 0) {
      console.log(`   📋 Sample matches:`);
      seasonResponse.data.response.slice(0, 5).forEach((match, idx) => {
        const matchDate = match.fixture?.date ? new Date(match.fixture.date).toLocaleDateString() : 'N/A';
        console.log(`      ${idx + 1}. ${match.teams?.home?.name} vs ${match.teams?.away?.name} - ${matchDate} (${match.fixture?.status?.short})`);
      });
    }
  } catch (error) {
    console.log(`   ❌ Failed: ${error.response?.status || error.message}`);
  }
  
  // Test 4: Test individual dates
  console.log(`\n4️⃣  Testing: Individual dates (next 7 days)`);
  for (let i = 0; i < 7; i++) {
    const testDate = new Date(today);
    testDate.setDate(today.getDate() + i);
    const dateStr = formatDate(testDate);
    
    try {
      const dateResponse = await axios.get(
        `${API_BASE_URL}/fixtures?league=${testLeagueId}&date=${dateStr}`,
        { headers, timeout: 30000 }
      );
      const count = dateResponse.data.results || 0;
      if (count > 0) {
        console.log(`   ✅ ${dateStr}: ${count} matches`);
      } else {
        console.log(`   ⚠️  ${dateStr}: 0 matches`);
      }
    } catch (error) {
      console.log(`   ❌ ${dateStr}: Error`);
    }
  }
  
  // Test 5: Get multiple leagues
  console.log(`\n5️⃣  Testing: Multiple leagues (top 5)`);
  const topLeagues = [39, 140, 135, 78, 61]; // PL, La Liga, Serie A, Bundesliga, Ligue 1
  
  for (const leagueId of topLeagues.slice(0, 3)) {
    try {
      const leagueResponse = await axios.get(
        `${API_BASE_URL}/fixtures?league=${leagueId}&date=${fromDate}`,
        { headers, timeout: 30000 }
      );
      const count = leagueResponse.data.results || 0;
      const leagueName = leagueResponse.data.response?.[0]?.league?.name || `League ${leagueId}`;
      console.log(`   ${count > 0 ? '✅' : '⚠️'} League ${leagueId} (${leagueName}): ${count} matches today`);
    } catch (error) {
      console.log(`   ❌ League ${leagueId}: Error`);
    }
  }
  
  console.log('\n' + '='.repeat(70));
  console.log('✅ Detailed Testing Complete!');
}

testAppQueries()
  .then(() => {
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n❌ Testing failed:', error);
    process.exit(1);
  });

