/**
 * Script to fetch and update league IDs from API-Football
 * Reference: https://www.api-football.com/documentation-v3#tag/Leagues
 * 
 * Run with: node scripts/fetchLeagueIds.js
 */

const axios = require('axios');

const API_BASE_URL = 'https://v3.football.api-sports.io';
const API_SPORTS_KEY = '5fd9f14a93a7678d2f1db91469d843df';
const CURRENT_SEASON = new Date().getFullYear();

const headers = {
  'x-apisports-key': API_SPORTS_KEY,
};

/**
 * Fetch all leagues and filter by our criteria
 */
async function fetchLeagueIds() {
  try {
    console.log('🔍 Fetching leagues from API-Football...');
    
    const response = await axios.get(`${API_BASE_URL}/leagues?season=${CURRENT_SEASON}`, { headers });
    const leagues = response.data.response || [];
    
    console.log(`📥 Received ${leagues.length} total leagues`);
    
    // Categories
    const majorEuropean = [];
    const saudiPro = [];
    const southAfrican = [];
    const zimbabwean = [];
    const afcon = [];
    const uefa = [];
    const international = [];
    
    leagues.forEach(league => {
      const leagueData = league.league || {};
      const countryData = league.country || {};
      const leagueId = leagueData.id;
      const leagueName = leagueData.name?.toLowerCase() || '';
      const countryName = countryData.name?.toLowerCase() || '';
      const leagueType = leagueData.type?.toLowerCase() || '';
      
      if (!leagueId) return;
      
      // Major European Leagues
      const europeanCountries = [
        'england', 'spain', 'italy', 'germany', 'france', 'portugal', 'netherlands',
        'belgium', 'scotland', 'turkey', 'greece', 'switzerland', 'austria', 'denmark',
        'poland', 'czech republic', 'russia', 'ukraine', 'sweden', 'norway', 'croatia',
        'serbia', 'romania', 'bulgaria', 'hungary', 'finland', 'slovakia', 'slovenia',
      ];
      
      if (europeanCountries.includes(countryName)) {
        // Check for major league names
        const majorLeagueNames = [
          'premier league', 'la liga', 'serie a', 'bundesliga', 'ligue 1',
          'eredivisie', 'super lig', 'primeira liga', 'jupiler', 'premiership',
          'super league', 'first league', 'allsvenskan', 'eliteserien',
        ];
        
        if (majorLeagueNames.some(name => leagueName.includes(name)) || 
            leagueType === 'league') {
          majorEuropean.push({
            id: leagueId,
            name: leagueData.name,
            country: countryData.name,
          });
        }
      }
      
      // Saudi Pro League
      if (countryName.includes('saudi') || leagueName.includes('saudi pro')) {
        saudiPro.push({
          id: leagueId,
          name: leagueData.name,
          country: countryData.name,
        });
      }
      
      // South African League
      if (countryName.includes('south africa') || leagueName.includes('premier soccer')) {
        southAfrican.push({
          id: leagueId,
          name: leagueData.name,
          country: countryData.name,
        });
      }
      
      // Zimbabwean League
      if (countryName.includes('zimbabwe')) {
        zimbabwean.push({
          id: leagueId,
          name: leagueData.name,
          country: countryData.name,
        });
      }
      
      // AFCON
      if (leagueName.includes('afcon') || 
          leagueName.includes('africa cup') ||
          leagueName.includes('african cup')) {
        afcon.push({
          id: leagueId,
          name: leagueData.name,
          country: countryData.name,
        });
      }
      
      // UEFA Competitions
      if (leagueName.includes('uefa') || 
          leagueName.includes('champions league') ||
          leagueName.includes('europa league') ||
          leagueName.includes('conference league')) {
        uefa.push({
          id: leagueId,
          name: leagueData.name,
          country: countryData.name,
        });
      }
      
      // International Matches
      if (leagueName.includes('world cup') ||
          leagueName.includes('european championship') ||
          leagueName.includes('copa america') ||
          leagueName.includes('nations league') ||
          leagueName.includes('confederations cup') ||
          leagueType === 'cup' && (countryName === 'world' || countryName === 'international')) {
        international.push({
          id: leagueId,
          name: leagueData.name,
          country: countryData.name,
        });
      }
    });
    
    // Output results
    console.log('\n📊 Found Leagues:');
    console.log(`\n🇪🇺 Major European: ${majorEuropean.length} leagues`);
    majorEuropean.forEach(l => console.log(`   ${l.id} - ${l.name} (${l.country})`));
    
    console.log(`\n🇸🇦 Saudi Pro League: ${saudiPro.length} leagues`);
    saudiPro.forEach(l => console.log(`   ${l.id} - ${l.name} (${l.country})`));
    
    console.log(`\n🇿🇦 South African: ${southAfrican.length} leagues`);
    southAfrican.forEach(l => console.log(`   ${l.id} - ${l.name} (${l.country})`));
    
    console.log(`\n🇿🇼 Zimbabwean: ${zimbabwean.length} leagues`);
    zimbabwean.forEach(l => console.log(`   ${l.id} - ${l.name} (${l.country})`));
    
    console.log(`\n🏆 AFCON: ${afcon.length} leagues`);
    afcon.forEach(l => console.log(`   ${l.id} - ${l.name} (${l.country})`));
    
    console.log(`\n⚽ UEFA Competitions: ${uefa.length} leagues`);
    uefa.forEach(l => console.log(`   ${l.id} - ${l.name} (${l.country})`));
    
    console.log(`\n🌍 International: ${international.length} leagues`);
    international.forEach(l => console.log(`   ${l.id} - ${l.name} (${l.country})`));
    
    // Generate updated league filter code
    const majorEuropeanIds = majorEuropean.map(l => l.id).sort((a, b) => a - b);
    const saudiProIds = saudiPro.map(l => l.id);
    const southAfricanIds = southAfrican.map(l => l.id);
    const zimbabweanIds = zimbabwean.map(l => l.id);
    const afconIds = afcon.map(l => l.id);
    const uefaIds = uefa.map(l => l.id).sort((a, b) => a - b);
    const internationalIds = international.map(l => l.id).sort((a, b) => a - b);
    
    console.log('\n📝 Updated League IDs:');
    console.log('\n// Major European Leagues');
    console.log(`export const MAJOR_EUROPEAN_LEAGUES = [${majorEuropeanIds.join(', ')}];`);
    console.log('\n// Saudi Pro League');
    console.log(`export const SAUDI_PRO_LEAGUE = [${saudiProIds.join(', ')}];`);
    console.log('\n// South African League');
    console.log(`export const SOUTH_AFRICAN_LEAGUE = [${southAfricanIds.join(', ')}];`);
    console.log('\n// Zimbabwean League');
    console.log(`export const ZIMBABWEAN_LEAGUE = [${zimbabweanIds.join(', ')}];`);
    console.log('\n// AFCON');
    console.log(`export const AFCON = [${afconIds.join(', ')}];`);
    console.log('\n// UEFA Competitions');
    console.log(`export const UEFA_COMPETITIONS = [${uefaIds.join(', ')}];`);
    console.log('\n// International Matches');
    console.log(`export const INTERNATIONAL_MATCHES = [${internationalIds.join(', ')}];`);
    
    return {
      majorEuropean: majorEuropeanIds,
      saudiPro: saudiProIds,
      southAfrican: southAfricanIds,
      zimbabwean: zimbabweanIds,
      afcon: afconIds,
      uefa: uefaIds,
      international: internationalIds,
    };
    
  } catch (error) {
    console.error('❌ Error fetching leagues:', error.response?.data || error.message);
    throw error;
  }
}

// Run if called directly
if (require.main === module) {
  fetchLeagueIds()
    .then(() => {
      console.log('\n✅ League IDs fetched successfully!');
      process.exit(0);
    })
    .catch((error) => {
      console.error('\n❌ Failed to fetch league IDs:', error);
      process.exit(1);
    });
}

module.exports = { fetchLeagueIds };


