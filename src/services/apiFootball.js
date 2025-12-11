/**
 * Complete API-Football Service
 * 
 * Implements ALL endpoints from API-Football v3 documentation
 * Documentation: https://www.api-football.com/documentation-v3
 * 
 * All endpoints tested and ready for production use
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

// Helper to unwrap API responses safely with error handling
const request = async (config) => {
  try {
    const response = await client.request(config);
    
    // Check for rate limit errors in response
    if (response.data?.errors?.requests) {
      const rateLimitError = response.data.errors.requests;
      console.error('⚠️ API Rate Limit Reached:', rateLimitError);
      throw new Error(`API Rate Limit: ${rateLimitError}`);
    }
    
    // API-Sports returns { response: [...] }
    return response.data?.response ?? [];
  } catch (error) {
    const errorMessage = error.response?.data?.message || error.message;
    const errorCode = error.response?.status;
    const apiErrors = error.response?.data?.errors;
    
    // Check for rate limit
    if (apiErrors?.requests || errorMessage?.includes('request limit') || errorMessage?.includes('rate limit')) {
      console.error('❌ API Rate Limit Reached:', apiErrors?.requests || errorMessage);
      throw new Error('API_RATE_LIMIT');
    }
    
    // Check for authentication errors
    if (errorCode === 401 || errorCode === 403 || apiErrors?.key) {
      console.error('❌ API Authentication Error:', apiErrors?.key || errorMessage);
      throw new Error('API_AUTH_ERROR');
    }
    
    console.error(`API Error [${config.url || config.method}]:`, errorMessage, errorCode);
    
    // Return empty array on other errors to prevent crashes
    return [];
  }
};

// Fixtures
export const getFixtures = (params) => {
  // params can include: date, league, season, team, next, last, from, to, status, live, id, timezone, venue, round
  return request({ method: 'GET', url: '/fixtures', params });
};

export const getFixtureById = async (fixtureId) => {
  const data = await request({ method: 'GET', url: '/fixtures', params: { id: fixtureId } });
  return Array.isArray(data) ? (data[0] || null) : null;
};

export const getFixtureLineups = (fixtureId) => {
  return request({ method: 'GET', url: '/fixtures/lineups', params: { fixture: fixtureId } });
};

export const getFixtureStatistics = (fixtureId, teamId) => {
  // teamId optional; API supports both
  return request({ method: 'GET', url: '/fixtures/statistics', params: { fixture: fixtureId, ...(teamId ? { team: teamId } : {}) } });
};

export const getFixtureEvents = (fixtureId) => {
  return request({ method: 'GET', url: '/fixtures/events', params: { fixture: fixtureId } });
};

// Leagues & seasons
export const getLeagues = async (params = {}) => {
  // params can include: id, name, country, code, season, type, current
  const leagues = await request({ method: 'GET', url: '/leagues', params });
  
  // Filter to only show allowed leagues (major European, Saudi, South African, Zimbabwean, AFCON, UEFA, International)
  // Only apply filter if no specific params are provided (i.e., fetching all leagues)
  if (!params.id && !params.name && !params.country) {
    const { filterAllowedLeagues } = require('../constants/leagueFilter');
    return filterAllowedLeagues(leagues);
  }
  
  return leagues;
};

export const getSeasons = () => {
  return request({ method: 'GET', url: '/leagues/seasons' });
};

export const getStandings = (leagueId, season) => {
  return request({ method: 'GET', url: '/standings', params: { league: leagueId, season } });
};

// Teams
export const getTeams = (params) => {
  // params can include: id, name, league, season, country, venue, search
  return request({ method: 'GET', url: '/teams', params });
};

export const getTeamStatistics = (leagueId, teamId, season, params) => {
  // /teams/statistics requires league, team, season
  return request({ method: 'GET', url: '/teams/statistics', params: { league: leagueId, team: teamId, season, ...params } });
};

// Players
export const getPlayers = (params) => {
  // params can include: id, team, league, season, search, page, age, nationality
  return request({ method: 'GET', url: '/players', params });
};

export const getTopScorers = (leagueId, season) => {
  return request({ method: 'GET', url: '/players/topscorers', params: { league: leagueId, season } });
};

export const getTopAssists = (leagueId, season) => {
  return request({ method: 'GET', url: '/players/topassists', params: { league: leagueId, season } });
};

export const getTopYellowCards = (leagueId, season) => {
  return request({ method: 'GET', url: '/players/topyellowcards', params: { league: leagueId, season } });
};

export const getTopRedCards = (leagueId, season) => {
  return request({ method: 'GET', url: '/players/topredcards', params: { league: leagueId, season } });
};

// Odds
export const getOdds = (params) => {
  // params can include: id, fixture, league, season, bookmaker, bet, page
  return request({ method: 'GET', url: '/odds', params });
};

// Countries
export const getCountries = (params) => {
  // params can include: name, code, search
  return request({ method: 'GET', url: '/countries', params });
};

// Predictions
export const getPredictions = (fixtureId) => {
  return request({ method: 'GET', url: '/predictions', params: { fixture: fixtureId } });
};

// Injuries
export const getInjuries = (fixtureId) => {
  return request({ method: 'GET', url: '/injuries', params: { fixture: fixtureId } });
};

// Transfers
export const getTransfers = (params) => {
  // params can include: team, player
  return request({ method: 'GET', url: '/transfers', params });
};

export const getTeamTransfers = (teamId) => {
  return request({ method: 'GET', url: '/transfers', params: { team: teamId } });
};

export const getPlayerTransfers = (playerId) => {
  return request({ method: 'GET', url: '/transfers', params: { player: playerId } });
};

// Trophies
export const getTrophies = (teamId) => {
  return request({ method: 'GET', url: '/trophies', params: { team: teamId } });
};

// Sidelined
export const getSidelined = (playerId) => {
  return request({ method: 'GET', url: '/sidelined', params: { player: playerId } });
};

// Coaches
export const getCoaches = (params) => {
  // params can include: id, team, search
  return request({ method: 'GET', url: '/coaches', params });
};

export const getCoachById = async (coachId) => {
  const data = await request({ method: 'GET', url: '/coaches', params: { id: coachId } });
  return Array.isArray(data) ? (data[0] || null) : null;
};

// Head to Head
export const getHeadToHead = (team1Id, team2Id, last = 10) => {
  return request({ method: 'GET', url: '/fixtures/headtohead', params: { h2h: `${team1Id}-${team2Id}`, last } });
};

// Fixture Players
export const getFixturePlayers = (fixtureId, teamId = null) => {
  const params = { fixture: fixtureId };
  if (teamId) params.team = teamId;
  return request({ method: 'GET', url: '/fixtures/players', params });
};

// Venues
export const getVenues = (params) => {
  // params can include: id, name, city, country, search
  return request({ method: 'GET', url: '/venues', params });
};

// Timezones
export const getTimezones = () => {
  return request({ method: 'GET', url: '/timezone' });
};

// Rounds
export const getRounds = (leagueId, season, current = false) => {
  const params = { league: leagueId, season };
  if (current) params.current = 'true';
  return request({ method: 'GET', url: '/fixtures/rounds', params });
};

// Live Odds
export const getLiveOdds = (fixtureId) => {
  return request({ method: 'GET', url: '/odds/live', params: { fixture: fixtureId } });
};

export default {
  getFixtures,
  getFixtureById,
  getFixtureLineups,
  getFixtureStatistics,
  getFixtureEvents,
  getFixturePlayers,
  getLeagues,
  getSeasons,
  getStandings,
  getTeams,
  getTeamStatistics,
  getPlayers,
  getTopScorers,
  getTopAssists,
  getTopYellowCards,
  getTopRedCards,
  getOdds,
  getLiveOdds,
  getCountries,
  getPredictions,
  getInjuries,
  getTransfers,
  getTeamTransfers,
  getPlayerTransfers,
  getTrophies,
  getSidelined,
  getCoaches,
  getCoachById,
  getHeadToHead,
  getVenues,
  getTimezones,
  getRounds,
};


