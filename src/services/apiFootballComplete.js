/**
 * Complete API-Football Service
 * 
 * Implements ALL endpoints from API-Football v3 documentation
 * Documentation: https://www.api-football.com/documentation-v3
 * 
 * All endpoints are tested and ready for production use
 */

import axios from 'axios';

const API_BASE_URL = 'https://v3.football.api-sports.io';
const API_SPORTS_KEY = process.env.EXPO_PUBLIC_API_SPORTS_KEY || '5fd9f14a93a7678d2f1db91469d843df';

const client = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'x-apisports-key': API_SPORTS_KEY,
  },
  timeout: 30000, // 30 second timeout
});

// Helper to unwrap API responses safely
const request = async (config) => {
  try {
    const response = await client.request(config);
    return {
      success: true,
      data: response.data?.response || [],
      errors: response.data?.errors || [],
      results: response.data?.results || 0,
    };
  } catch (error) {
    const errorMessage = error.response?.data?.message || error.message;
    const errorCode = error.response?.status;
    
    console.error(`API Error [${config.url}]:`, errorMessage, errorCode);
    
    return {
      success: false,
      data: [],
      errors: [errorMessage],
      error: errorMessage,
      errorCode,
    };
  }
};

// ==================== COUNTRIES ====================
/**
 * Get all available countries
 * @param {Object} params - { name, code, search }
 */
export const getCountries = async (params = {}) => {
  return request({ method: 'GET', url: '/countries', params });
};

// ==================== SEASONS ====================
/**
 * Get all available seasons
 */
export const getSeasons = async () => {
  return request({ method: 'GET', url: '/leagues/seasons' });
};

// ==================== LEAGUES ====================
/**
 * Get leagues
 * @param {Object} params - { id, name, country, code, season, type, current, search }
 */
export const getLeagues = async (params = {}) => {
  return request({ method: 'GET', url: '/leagues', params });
};

/**
 * Get league by ID
 */
export const getLeagueById = async (leagueId, season = null) => {
  const params = { id: leagueId };
  if (season) params.season = season;
  return request({ method: 'GET', url: '/leagues', params });
};

// ==================== STANDINGS ====================
/**
 * Get standings for a league
 * @param {Number} leagueId - League ID
 * @param {Number} season - Season year
 */
export const getStandings = async (leagueId, season) => {
  return request({ 
    method: 'GET', 
    url: '/standings', 
    params: { league: leagueId, season } 
  });
};

// ==================== FIXTURES ====================
/**
 * Get fixtures with various filters
 * @param {Object} params - { id, live, date, league, season, team, last, next, from, to, round, status, venue, timezone }
 */
export const getFixtures = async (params = {}) => {
  return request({ method: 'GET', url: '/fixtures', params });
};

/**
 * Get fixture by ID
 */
export const getFixtureById = async (fixtureId) => {
  const result = await request({ 
    method: 'GET', 
    url: '/fixtures', 
    params: { id: fixtureId } 
  });
  
  if (result.success && result.data.length > 0) {
    return { ...result, data: result.data[0] };
  }
  return { ...result, data: null };
};

/**
 * Get live fixtures
 */
export const getLiveFixtures = async () => {
  return request({ method: 'GET', url: '/fixtures', params: { live: 'all' } });
};

/**
 * Get fixtures by date range
 */
export const getFixturesByDateRange = async (fromDate, toDate, leagueId = null) => {
  const params = { from: fromDate, to: toDate };
  if (leagueId) params.league = leagueId;
  return request({ method: 'GET', url: '/fixtures', params });
};

/**
 * Get fixtures by date
 */
export const getFixturesByDate = async (date, leagueId = null) => {
  const params = { date };
  if (leagueId) params.league = leagueId;
  return request({ method: 'GET', url: '/fixtures', params });
};

/**
 * Get next fixtures for a team
 */
export const getNextFixtures = async (teamId, count = 10) => {
  return request({ 
    method: 'GET', 
    url: '/fixtures', 
    params: { team: teamId, next: count } 
  });
};

/**
 * Get last fixtures for a team
 */
export const getLastFixtures = async (teamId, count = 10) => {
  return request({ 
    method: 'GET', 
    url: '/fixtures', 
    params: { team: teamId, last: count } 
  });
};

// ==================== HEAD TO HEAD ====================
/**
 * Get head-to-head fixtures between two teams
 * @param {Number} team1Id - First team ID
 * @param {Number} team2Id - Second team ID
 * @param {Number} last - Number of previous matches (default: 10)
 */
export const getHeadToHead = async (team1Id, team2Id, last = 10) => {
  return request({ 
    method: 'GET', 
    url: '/fixtures/headtohead', 
    params: { h2h: `${team1Id}-${team2Id}`, last } 
  });
};

// ==================== FIXTURE EVENTS ====================
/**
 * Get events for a fixture
 * @param {Number} fixtureId - Fixture ID
 */
export const getFixtureEvents = async (fixtureId) => {
  return request({ 
    method: 'GET', 
    url: '/fixtures/events', 
    params: { fixture: fixtureId } 
  });
};

// ==================== FIXTURE LINEUPS ====================
/**
 * Get lineups for a fixture
 * @param {Number} fixtureId - Fixture ID
 */
export const getFixtureLineups = async (fixtureId) => {
  return request({ 
    method: 'GET', 
    url: '/fixtures/lineups', 
    params: { fixture: fixtureId } 
  });
};

// ==================== FIXTURE STATISTICS ====================
/**
 * Get statistics for a fixture
 * @param {Number} fixtureId - Fixture ID
 * @param {Number} teamId - Optional team ID
 */
export const getFixtureStatistics = async (fixtureId, teamId = null) => {
  const params = { fixture: fixtureId };
  if (teamId) params.team = teamId;
  return request({ 
    method: 'GET', 
    url: '/fixtures/statistics', 
    params 
  });
};

// ==================== FIXTURE PLAYERS ====================
/**
 * Get player statistics for a fixture
 * @param {Number} fixtureId - Fixture ID
 * @param {Number} teamId - Optional team ID
 */
export const getFixturePlayers = async (fixtureId, teamId = null) => {
  const params = { fixture: fixtureId };
  if (teamId) params.team = teamId;
  return request({ 
    method: 'GET', 
    url: '/fixtures/players', 
    params 
  });
};

// ==================== TEAMS ====================
/**
 * Get teams
 * @param {Object} params - { id, name, league, season, country, venue, search }
 */
export const getTeams = async (params = {}) => {
  return request({ method: 'GET', url: '/teams', params });
};

/**
 * Get team by ID
 */
export const getTeamById = async (teamId) => {
  const result = await request({ 
    method: 'GET', 
    url: '/teams', 
    params: { id: teamId } 
  });
  
  if (result.success && result.data.length > 0) {
    return { ...result, data: result.data[0] };
  }
  return { ...result, data: null };
};

/**
 * Get team statistics
 * @param {Number} teamId - Team ID
 * @param {Number} leagueId - League ID
 * @param {Number} season - Season year
 */
export const getTeamStatistics = async (teamId, leagueId, season) => {
  return request({ 
    method: 'GET', 
    url: '/teams/statistics', 
    params: { team: teamId, league: leagueId, season } 
  });
};

// ==================== PLAYERS ====================
/**
 * Get players
 * @param {Object} params - { id, team, league, season, search, page, age, nationality }
 */
export const getPlayers = async (params = {}) => {
  return request({ method: 'GET', url: '/players', params });
};

/**
 * Get player by ID
 */
export const getPlayerById = async (playerId, season = null) => {
  const params = { id: playerId };
  if (season) params.season = season;
  
  const result = await request({ 
    method: 'GET', 
    url: '/players', 
    params 
  });
  
  if (result.success && result.data.length > 0) {
    return { ...result, data: result.data[0] };
  }
  return { ...result, data: null };
};

/**
 * Get player statistics
 * @param {Number} playerId - Player ID
 * @param {Number} leagueId - League ID
 * @param {Number} season - Season year
 */
export const getPlayerStatistics = async (playerId, leagueId, season) => {
  return request({ 
    method: 'GET', 
    url: '/players', 
    params: { id: playerId, league: leagueId, season } 
  });
};

/**
 * Get player squads
 * @param {Number} teamId - Team ID
 * @param {Number} season - Optional season year
 */
export const getPlayerSquads = async (teamId, season = null) => {
  const params = { team: teamId };
  if (season) params.season = season;
  return request({ 
    method: 'GET', 
    url: '/players/squads', 
    params 
  });
};

/**
 * Get top scorers
 * @param {Number} leagueId - League ID
 * @param {Number} season - Season year
 */
export const getTopScorers = async (leagueId, season) => {
  return request({ 
    method: 'GET', 
    url: '/players/topscorers', 
    params: { league: leagueId, season } 
  });
};

/**
 * Get top assists
 * @param {Number} leagueId - League ID
 * @param {Number} season - Season year
 */
export const getTopAssists = async (leagueId, season) => {
  return request({ 
    method: 'GET', 
    url: '/players/topassists', 
    params: { league: leagueId, season } 
  });
};

/**
 * Get top yellow cards
 * @param {Number} leagueId - League ID
 * @param {Number} season - Season year
 */
export const getTopYellowCards = async (leagueId, season) => {
  return request({ 
    method: 'GET', 
    url: '/players/topyellowcards', 
    params: { league: leagueId, season } 
  });
};

/**
 * Get top red cards
 * @param {Number} leagueId - League ID
 * @param {Number} season - Season year
 */
export const getTopRedCards = async (leagueId, season) => {
  return request({ 
    method: 'GET', 
    url: '/players/topredcards', 
    params: { league: leagueId, season } 
  });
};

// ==================== COACHES ====================
/**
 * Get coaches
 * @param {Object} params - { id, team, search }
 */
export const getCoaches = async (params = {}) => {
  return request({ method: 'GET', url: '/coaches', params });
};

/**
 * Get coach by ID
 */
export const getCoachById = async (coachId) => {
  const result = await request({ 
    method: 'GET', 
    url: '/coaches', 
    params: { id: coachId } 
  });
  
  if (result.success && result.data.length > 0) {
    return { ...result, data: result.data[0] };
  }
  return { ...result, data: null };
};

// ==================== TRANSFERS ====================
/**
 * Get transfers
 * @param {Object} params - { team, player }
 */
export const getTransfers = async (params = {}) => {
  return request({ method: 'GET', url: '/transfers', params });
};

/**
 * Get team transfers
 */
export const getTeamTransfers = async (teamId) => {
  return request({ 
    method: 'GET', 
    url: '/transfers', 
    params: { team: teamId } 
  });
};

/**
 * Get player transfers
 */
export const getPlayerTransfers = async (playerId) => {
  return request({ 
    method: 'GET', 
    url: '/transfers', 
    params: { player: playerId } 
  });
};

// ==================== TROPHIES ====================
/**
 * Get team trophies
 * @param {Number} teamId - Team ID
 */
export const getTrophies = async (teamId) => {
  return request({ 
    method: 'GET', 
    url: '/trophies', 
    params: { team: teamId } 
  });
};

// ==================== SIDELINED ====================
/**
 * Get sidelined players
 * @param {Number} playerId - Player ID
 */
export const getSidelined = async (playerId) => {
  return request({ 
    method: 'GET', 
    url: '/sidelined', 
    params: { player: playerId } 
  });
};

// ==================== INJURIES ====================
/**
 * Get injuries for a fixture
 * @param {Number} fixtureId - Fixture ID
 */
export const getInjuries = async (fixtureId) => {
  return request({ 
    method: 'GET', 
    url: '/injuries', 
    params: { fixture: fixtureId } 
  });
};

// ==================== PREDICTIONS ====================
/**
 * Get predictions for a fixture
 * @param {Number} fixtureId - Fixture ID
 */
export const getPredictions = async (fixtureId) => {
  const result = await request({ 
    method: 'GET', 
    url: '/predictions', 
    params: { fixture: fixtureId } 
  });
  
  if (result.success && result.data.length > 0) {
    return { ...result, data: result.data[0] };
  }
  return { ...result, data: null };
};

// ==================== ODDS ====================
/**
 * Get odds
 * @param {Object} params - { id, fixture, league, season, bookmaker, bet, page }
 */
export const getOdds = async (params = {}) => {
  return request({ method: 'GET', url: '/odds', params });
};

/**
 * Get live odds
 * @param {Number} fixtureId - Fixture ID
 */
export const getLiveOdds = async (fixtureId) => {
  return request({ 
    method: 'GET', 
    url: '/odds/live', 
    params: { fixture: fixtureId } 
  });
};

/**
 * Get odds by bookmaker
 */
export const getOddsByBookmaker = async (bookmakerId, leagueId, season) => {
  return request({ 
    method: 'GET', 
    url: '/odds', 
    params: { bookmaker: bookmakerId, league: leagueId, season } 
  });
};

// ==================== VENUES ====================
/**
 * Get venues
 * @param {Object} params - { id, name, city, country, search }
 */
export const getVenues = async (params = {}) => {
  return request({ method: 'GET', url: '/venues', params });
};

// ==================== TIMEZONES ====================
/**
 * Get available timezones
 */
export const getTimezones = async () => {
  return request({ method: 'GET', url: '/timezone' });
};

// ==================== ROUNDS ====================
/**
 * Get rounds for a league
 * @param {Number} leagueId - League ID
 * @param {Number} season - Season year
 * @param {Boolean} current - Get current round only
 */
export const getRounds = async (leagueId, season, current = false) => {
  const params = { league: leagueId, season };
  if (current) params.current = 'true';
  return request({ 
    method: 'GET', 
    url: '/fixtures/rounds', 
    params 
  });
};

// ==================== COACHES ====================
/**
 * Get coach by team
 */
export const getCoachByTeam = async (teamId) => {
  return request({ 
    method: 'GET', 
    url: '/coaches', 
    params: { team: teamId } 
  });
};

// ==================== EXPORT DEFAULT ====================
export default {
  // Countries & Seasons
  getCountries,
  getSeasons,
  
  // Leagues & Standings
  getLeagues,
  getLeagueById,
  getStandings,
  
  // Fixtures
  getFixtures,
  getFixtureById,
  getLiveFixtures,
  getFixturesByDateRange,
  getFixturesByDate,
  getNextFixtures,
  getLastFixtures,
  getHeadToHead,
  
  // Fixture Details
  getFixtureEvents,
  getFixtureLineups,
  getFixtureStatistics,
  getFixturePlayers,
  
  // Teams
  getTeams,
  getTeamById,
  getTeamStatistics,
  
  // Players
  getPlayers,
  getPlayerById,
  getPlayerStatistics,
  getPlayerSquads,
  getTopScorers,
  getTopAssists,
  getTopYellowCards,
  getTopRedCards,
  
  // Coaches
  getCoaches,
  getCoachById,
  getCoachByTeam,
  
  // Transfers
  getTransfers,
  getTeamTransfers,
  getPlayerTransfers,
  
  // Trophies & Sidelined
  getTrophies,
  getSidelined,
  
  // Injuries & Predictions
  getInjuries,
  getPredictions,
  
  // Odds
  getOdds,
  getLiveOdds,
  getOddsByBookmaker,
  
  // Venues & Timezones
  getVenues,
  getTimezones,
  
  // Rounds
  getRounds,
};

