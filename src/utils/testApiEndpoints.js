/**
 * API Endpoints Test Script
 * 
 * Tests all API-Football endpoints to ensure they're working correctly
 * Run this in development to verify API connectivity
 */

import {
  getCountries,
  getSeasons,
  getLeagues,
  getStandings,
  getFixtures,
  getFixtureById,
  getTeams,
  getPlayers,
  getTopScorers,
  getPredictions,
  getInjuries,
  getFixtureEvents,
  getFixtureLineups,
  getFixtureStatistics,
} from '../services/apiFootball';

/**
 * Test all endpoints
 */
export const testAllEndpoints = async () => {
  const results = {
    passed: [],
    failed: [],
  };

  console.log('🧪 Testing API-Football Endpoints...\n');

  // Test 1: Countries
  try {
    const countries = await getCountries();
    if (countries && countries.length > 0) {
      results.passed.push('getCountries');
      console.log('✅ getCountries: PASSED');
    } else {
      throw new Error('No countries returned');
    }
  } catch (error) {
    results.failed.push({ endpoint: 'getCountries', error: error.message });
    console.log('❌ getCountries: FAILED -', error.message);
  }

  // Test 2: Seasons
  try {
    const seasons = await getSeasons();
    if (seasons && seasons.length > 0) {
      results.passed.push('getSeasons');
      console.log('✅ getSeasons: PASSED');
    } else {
      throw new Error('No seasons returned');
    }
  } catch (error) {
    results.failed.push({ endpoint: 'getSeasons', error: error.message });
    console.log('❌ getSeasons: FAILED -', error.message);
  }

  // Test 3: Leagues
  try {
    const leagues = await getLeagues({ season: 2024 });
    if (leagues && leagues.length > 0) {
      results.passed.push('getLeagues');
      console.log('✅ getLeagues: PASSED');
    } else {
      throw new Error('No leagues returned');
    }
  } catch (error) {
    results.failed.push({ endpoint: 'getLeagues', error: error.message });
    console.log('❌ getLeagues: FAILED -', error.message);
  }

  // Test 4: Live Fixtures
  try {
    const liveFixtures = await getFixtures({ live: 'all' });
    results.passed.push('getLiveFixtures');
    console.log('✅ getLiveFixtures: PASSED (may be empty if no live matches)');
  } catch (error) {
    results.failed.push({ endpoint: 'getLiveFixtures', error: error.message });
    console.log('❌ getLiveFixtures: FAILED -', error.message);
  }

  // Test 5: Fixtures by Date
  try {
    const today = new Date().toISOString().split('T')[0];
    const fixtures = await getFixtures({ date: today });
    results.passed.push('getFixtures');
    console.log('✅ getFixtures: PASSED');
  } catch (error) {
    results.failed.push({ endpoint: 'getFixtures', error: error.message });
    console.log('❌ getFixtures: FAILED -', error.message);
  }

  // Test 6: Teams (using Premier League ID: 39)
  try {
    const teams = await getTeams({ league: 39, season: 2024 });
    if (teams && teams.length > 0) {
      results.passed.push('getTeams');
      console.log('✅ getTeams: PASSED');
    } else {
      throw new Error('No teams returned');
    }
  } catch (error) {
    results.failed.push({ endpoint: 'getTeams', error: error.message });
    console.log('❌ getTeams: FAILED -', error.message);
  }

  // Test 7: Top Scorers (using Premier League ID: 39)
  try {
    const topScorers = await getTopScorers(39, 2024);
    if (topScorers && topScorers.length > 0) {
      results.passed.push('getTopScorers');
      console.log('✅ getTopScorers: PASSED');
    } else {
      throw new Error('No top scorers returned');
    }
  } catch (error) {
    results.failed.push({ endpoint: 'getTopScorers', error: error.message });
    console.log('❌ getTopScorers: FAILED -', error.message);
  }

  // Test 8: Standings (using Premier League ID: 39)
  try {
    const standings = await getStandings(39, 2024);
    if (standings && standings.length > 0) {
      results.passed.push('getStandings');
      console.log('✅ getStandings: PASSED');
    } else {
      throw new Error('No standings returned');
    }
  } catch (error) {
    results.failed.push({ endpoint: 'getStandings', error: error.message });
    console.log('❌ getStandings: FAILED -', error.message);
  }

  // Summary
  console.log('\n📊 Test Summary:');
  console.log(`✅ Passed: ${results.passed.length}`);
  console.log(`❌ Failed: ${results.failed.length}`);
  
  if (results.failed.length > 0) {
    console.log('\n❌ Failed Endpoints:');
    results.failed.forEach(({ endpoint, error }) => {
      console.log(`  - ${endpoint}: ${error}`);
    });
  }

  return results;
};

/**
 * Test specific endpoint with detailed output
 */
export const testEndpoint = async (endpointName, testFunction) => {
  console.log(`\n🧪 Testing ${endpointName}...`);
  try {
    const result = await testFunction();
    console.log(`✅ ${endpointName}: SUCCESS`);
    console.log(`   Results: ${Array.isArray(result) ? result.length : 'N/A'} items`);
    return { success: true, data: result };
  } catch (error) {
    console.log(`❌ ${endpointName}: FAILED`);
    console.log(`   Error: ${error.message}`);
    return { success: false, error: error.message };
  }
};

export default {
  testAllEndpoints,
  testEndpoint,
};

