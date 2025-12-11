/**
 * Comprehensive Sports API Service
 * 
 * Implements all Pro Plan endpoints from API-Football
 * Documentation: https://www.api-football.com/documentation-v3
 * Pricing: https://www.api-football.com/pricing
 * 
 * Pro Plan includes:
 * - Countries, Seasons, Leagues, Standings, Teams
 * - Livescore, Fixtures, Head 2 Head, Events
 * - Line Ups, Top Scorers, Players & Coaches
 * - Players Transfers, Trophies, Sidelined
 * - Injuries, In-play Odds, Pre-match Odds
 * - Statistics, Predictions
 */

import axios from 'axios';
import { AVAILABLE_SPORTS, getHeaders, getBaseUrl } from './sportsApi';

const API_SPORTS_KEY = '5fd9f14a93a7678d2f1db91469d843df';

// Get current season year
const getCurrentSeason = (sport = 'football') => {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth() + 1;
  
  // Different sports have different season calendars
  if (sport === 'football' || sport === 'rugby' || sport === 'afl') {
    // Northern hemisphere seasons (Aug-May)
    return month >= 7 ? year : year - 1;
  } else if (sport === 'basketball' || sport === 'nba' || sport === 'nfl') {
    // NBA/NFL seasons (Oct-June)
    return month >= 10 ? year : year - 1;
  } else {
    // Calendar year seasons
    return year;
  }
};

// Rate limiting tracking with queue system
let requestCount = 0;
let requestWindowStart = Date.now();
const RATE_LIMIT = 100; // Requests per minute
const RATE_LIMIT_WINDOW = 60 * 1000; // 1 minute
const MIN_REQUEST_INTERVAL = 600; // Minimum 600ms between requests (100 req/min = 600ms/req)

// Request queue to manage rate limiting
let requestQueue = [];
let isProcessingQueue = false;

// Process request queue with rate limiting
const processQueue = async () => {
  if (isProcessingQueue || requestQueue.length === 0) return;
  
  isProcessingQueue = true;
  
  while (requestQueue.length > 0) {
    const now = Date.now();
    
    // Reset counter if window expired
    if (now - requestWindowStart > RATE_LIMIT_WINDOW) {
      requestCount = 0;
      requestWindowStart = now;
    }
    
    // Check if we need to wait
    if (requestCount >= RATE_LIMIT) {
      const waitTime = RATE_LIMIT_WINDOW - (now - requestWindowStart);
      if (waitTime > 0) {
        console.warn(`Rate limit reached. Waiting ${Math.round(waitTime / 1000)}s`);
        await new Promise(resolve => setTimeout(resolve, waitTime));
        requestCount = 0;
        requestWindowStart = Date.now();
      }
    }
    
    // Process next request
    const { resolve, reject, fn } = requestQueue.shift();
    requestCount++;
    
    try {
      const result = await fn();
      resolve(result);
    } catch (error) {
      reject(error);
    }
    
    // Add small delay between requests to avoid hitting limit
    if (requestQueue.length > 0) {
      await new Promise(resolve => setTimeout(resolve, MIN_REQUEST_INTERVAL));
    }
  }
  
  isProcessingQueue = false;
};

// Generic API call handler with rate limiting
const apiCall = async (sport, endpoint, params = {}) => {
  return new Promise((resolve, reject) => {
    const makeRequest = async () => {
      try {
        const baseUrl = getBaseUrl(sport);
        const headers = getHeaders(sport);
        
        const response = await axios.get(`${baseUrl}${endpoint}`, {
          headers,
          params,
          timeout: 30000,
        });
        
        // Check for rate limit errors in response data
        if (response.data?.errors?.requests) {
          const rateLimitError = response.data.errors.requests;
          console.error('❌ API Daily Rate Limit Reached:', rateLimitError);
          return {
            success: false,
            data: [],
            errors: [rateLimitError],
            rateLimitExceeded: true,
          };
        }
        
        return {
          success: true,
          data: response.data?.response || [],
          errors: response.data?.errors || [],
        };
      } catch (error) {
        const errorMessage = error.response?.data?.message || error.message;
        const statusCode = error.response?.status;
        const apiErrors = error.response?.data?.errors;
        
        // Check for rate limit in errors
        if (apiErrors?.requests || errorMessage?.includes('request limit') || errorMessage?.includes('rate limit')) {
          const rateLimitError = apiErrors?.requests || errorMessage;
          console.error('❌ API Daily Rate Limit Reached:', rateLimitError);
          return {
            success: false,
            data: [],
            errors: [rateLimitError],
            rateLimitExceeded: true,
          };
        }
        
        // Handle rate limiting (429) with retry
        if (statusCode === 429) {
          const retryAfter = error.response.headers['retry-after'] || 60;
          console.warn(`Rate limited (429). Retrying after ${retryAfter}s`);
          await new Promise(resolve => setTimeout(resolve, retryAfter * 1000));
          // Retry once
          return makeRequest();
        }
        
        // Only log non-rate-limit errors to avoid spam
        if (statusCode !== 429) {
          console.error(`API Error [${sport}${endpoint}]:`, errorMessage);
        }
        
        return {
          success: false,
          data: [],
          errors: [errorMessage],
          error: errorMessage,
          statusCode,
        };
      }
    };
    
    // Add to queue
    requestQueue.push({ resolve, reject, fn: makeRequest });
    processQueue();
  });

  try {
    const baseUrl = getBaseUrl(sport);
    const headers = getHeaders(sport);
    
    const response = await axios.get(`${baseUrl}${endpoint}`, {
      headers,
      params,
      timeout: 30000,
    });
    
    // Check for rate limit errors in response data
    if (response.data?.errors?.requests) {
      const rateLimitError = response.data.errors.requests;
      console.error('❌ API Daily Rate Limit Reached:', rateLimitError);
      return {
        success: false,
        data: [],
        errors: [rateLimitError],
        rateLimitExceeded: true,
      };
    }
    
    return {
      success: true,
      data: response.data?.response || [],
      errors: response.data?.errors || [],
    };
  } catch (error) {
    const errorMessage = error.response?.data?.message || error.message;
    const statusCode = error.response?.status;
    const apiErrors = error.response?.data?.errors;
    
    // Check for rate limit in errors
    if (apiErrors?.requests || errorMessage?.includes('request limit') || errorMessage?.includes('rate limit')) {
      const rateLimitError = apiErrors?.requests || errorMessage;
      console.error('❌ API Daily Rate Limit Reached:', rateLimitError);
      return {
        success: false,
        data: [],
        errors: [rateLimitError],
        rateLimitExceeded: true,
      };
    }
    
    // Handle rate limiting (429) with retry
    if (statusCode === 429) {
      const retryAfter = error.response.headers['retry-after'] || 60;
      console.warn(`Rate limited (429). Retrying after ${retryAfter}s`);
      await new Promise(resolve => setTimeout(resolve, retryAfter * 1000));
      // Retry once
      return apiCall(sport, endpoint, params);
    }
    
    // Only log non-rate-limit errors to avoid spam
    if (statusCode !== 429) {
      console.error(`API Error [${sport}${endpoint}]:`, errorMessage);
    }
    
    return {
      success: false,
      data: [],
      errors: [errorMessage],
      error: errorMessage,
      statusCode,
    };
  }
};

// ==================== COUNTRIES ====================
export const fetchCountries = async (sport = 'football') => {
  const result = await apiCall(sport, '/countries');
  return result.data;
};

// ==================== SEASONS ====================
export const fetchSeasons = async (sport = 'football') => {
  const result = await apiCall(sport, '/seasons');
  return result.data;
};

// ==================== LEAGUES ====================
export const fetchLeagues = async (sport = 'football', country = null, season = null) => {
  const params = {};
  if (country) params.country = country;
  if (season) params.season = season;
  else params.season = getCurrentSeason(sport);
  
  const result = await apiCall(sport, '/leagues', params);
  const allLeagues = result.data.map(league => ({
    id: league.league?.id || league.id,
    name: league.league?.name || league.name,
    type: league.league?.type || league.type,
    logo: league.league?.logo || league.logo,
    country: league.country?.name || league.country,
    countryCode: league.country?.code || league.countryCode,
    flag: league.country?.flag || league.flag,
    season: params.season,
    sport,
  }));
  
  // Filter to only show allowed leagues (for football only)
  if (sport === 'football') {
    const { filterAllowedLeagues } = require('../constants/leagueFilter');
    return filterAllowedLeagues(allLeagues);
  }
  
  return allLeagues;
};

// ==================== STANDINGS ====================
export const fetchStandings = async (leagueId, season = null, sport = 'football') => {
  const params = {
    league: leagueId,
    season: season || getCurrentSeason(sport),
  };
  
  const result = await apiCall(sport, '/standings', params);
  return result.data;
};

// ==================== TEAMS ====================
export const fetchTeams = async (leagueId, season = null, sport = 'football') => {
  const params = {
    league: leagueId,
    season: season || getCurrentSeason(sport),
  };
  
  const result = await apiCall(sport, '/teams', params);
  return result.data.map(team => ({
    id: team.team?.id || team.id,
    name: team.team?.name || team.name,
    code: team.team?.code || team.code,
    country: team.team?.country || team.country,
    founded: team.team?.founded || team.founded,
    national: team.team?.national || team.national,
    logo: team.team?.logo || team.logo,
    venue: team.venue,
    sport,
  }));
};

export const fetchTeamById = async (teamId, sport = 'football') => {
  const result = await apiCall(sport, '/teams', { id: teamId });
  return result.data[0] || null;
};

// ==================== FIXTURES (LIVESCORE) ====================
export const fetchLiveFixtures = async (sport = 'football') => {
  const result = await apiCall(sport, '/fixtures', { live: 'all' });
  return result.data;
};

export const fetchFixtures = async (params = {}, sport = 'football') => {
  const result = await apiCall(sport, '/fixtures', params);
  return result.data;
};

export const fetchFixtureById = async (fixtureId, sport = 'football') => {
  const result = await apiCall(sport, '/fixtures', { id: fixtureId });
  return result.data[0] || null;
};

// ==================== HEAD TO HEAD ====================
export const fetchHeadToHead = async (team1Id, team2Id, sport = 'football', last = 10) => {
  const result = await apiCall(sport, '/fixtures/headtohead', {
    h2h: `${team1Id}-${team2Id}`,
    last,
  });
  return result.data;
};

// ==================== EVENTS ====================
export const fetchFixtureEvents = async (fixtureId, sport = 'football') => {
  const result = await apiCall(sport, '/fixtures/events', { fixture: fixtureId });
  return result.data;
};

// ==================== LINEUPS ====================
export const fetchFixtureLineups = async (fixtureId, sport = 'football') => {
  const result = await apiCall(sport, '/fixtures/lineups', { fixture: fixtureId });
  return result.data;
};

// ==================== STATISTICS ====================
export const fetchFixtureStatistics = async (fixtureId, sport = 'football') => {
  const result = await apiCall(sport, '/fixtures/statistics', { fixture: fixtureId });
  return result.data;
};

// ==================== TOP SCORERS ====================
export const fetchTopScorers = async (leagueId, season = null, sport = 'football') => {
  const params = {
    league: leagueId,
    season: season || getCurrentSeason(sport),
  };
  
  const result = await apiCall(sport, '/players/topscorers', params);
  return result.data;
};

// ==================== PLAYERS ====================
export const fetchPlayers = async (teamId, season = null, sport = 'football') => {
  const params = { team: teamId };
  if (season) params.season = season;
  
  const result = await apiCall(sport, '/players/squads', params);
  return result.data;
};

export const fetchPlayerById = async (playerId, season = null, sport = 'football') => {
  const params = { id: playerId };
  if (season) params.season = season;
  
  const result = await apiCall(sport, '/players', params);
  return result.data[0] || null;
};

export const fetchPlayerStatistics = async (playerId, leagueId, season = null, sport = 'football') => {
  const params = {
    player: playerId,
    league: leagueId,
    season: season || getCurrentSeason(sport),
  };
  
  const result = await apiCall(sport, '/players', params);
  return result.data;
};

// ==================== COACHES ====================
export const fetchCoaches = async (teamId, sport = 'football') => {
  const result = await apiCall(sport, '/coaches', { team: teamId });
  return result.data;
};

export const fetchCoachById = async (coachId, sport = 'football') => {
  const result = await apiCall(sport, '/coaches', { id: coachId });
  return result.data[0] || null;
};

// ==================== TRANSFERS ====================
export const fetchTeamTransfers = async (teamId, sport = 'football') => {
  const result = await apiCall(sport, '/transfers', { team: teamId });
  return result.data;
};

export const fetchPlayerTransfers = async (playerId, sport = 'football') => {
  const result = await apiCall(sport, '/transfers', { player: playerId });
  return result.data;
};

// ==================== TROPHIES ====================
export const fetchTeamTrophies = async (teamId, sport = 'football') => {
  const result = await apiCall(sport, '/trophies', { team: teamId });
  return result.data;
};

// ==================== INJURIES & SIDELINED ====================
export const fetchFixtureInjuries = async (fixtureId, sport = 'football') => {
  const result = await apiCall(sport, '/injuries', { fixture: fixtureId });
  return result.data;
};

export const fetchSidelined = async (playerId, sport = 'football') => {
  const result = await apiCall(sport, '/sidelined', { player: playerId });
  return result.data;
};

// ==================== ODDS ====================
export const fetchInPlayOdds = async (fixtureId, sport = 'football') => {
  const result = await apiCall(sport, '/odds/live', { fixture: fixtureId });
  return result.data;
};

export const fetchPreMatchOdds = async (fixtureId, sport = 'football') => {
  const result = await apiCall(sport, '/odds', { fixture: fixtureId });
  return result.data;
};

export const fetchOddsByBookmaker = async (bookmakerId, leagueId, season = null, sport = 'football') => {
  const params = {
    bookmaker: bookmakerId,
    league: leagueId,
    season: season || getCurrentSeason(sport),
  };
  
  const result = await apiCall(sport, '/odds', params);
  return result.data;
};

// ==================== PREDICTIONS ====================
export const fetchPredictions = async (fixtureId, sport = 'football') => {
  const result = await apiCall(sport, '/predictions', { fixture: fixtureId });
  return result.data[0] || null;
};

// ==================== VENUES ====================
export const fetchVenues = async (city = null, sport = 'football') => {
  const params = city ? { city } : {};
  const result = await apiCall(sport, '/venues', params);
  return result.data;
};

// ==================== TIMEZONES ====================
export const fetchTimezones = async (sport = 'football') => {
  const result = await apiCall(sport, '/timezone');
  return result.data;
};

// ==================== HELPER FUNCTIONS ====================
export const mapFixtureData = (fixture, sport = 'football') => {
  if (!fixture) return null;
  
  return {
    id: fixture.fixture?.id || fixture.id,
    referee: fixture.fixture?.referee || fixture.referee,
    timezone: fixture.fixture?.timezone || fixture.timezone,
    date: fixture.fixture?.date || fixture.date,
    timestamp: fixture.fixture?.timestamp || fixture.timestamp,
    venue: fixture.fixture?.venue || fixture.venue,
    status: fixture.fixture?.status || fixture.status,
    league: fixture.league,
    teams: fixture.teams,
    goals: fixture.goals,
    score: fixture.score,
    events: fixture.events,
    lineups: fixture.lineups,
    statistics: fixture.statistics,
    players: fixture.players,
    sport,
  };
};

export const getCurrentSeasonForSport = getCurrentSeason;

// Export all available sports
export { AVAILABLE_SPORTS, API_SPORTS_KEY };

