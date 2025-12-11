// src/services/apiFootballClient.js
// Centralized API-Football Client with Rate Limiting, Retries, and Caching

import axios from 'axios';
import { mmkvStorage, CACHE_KEYS } from '../lib/mmkvStorage';

const API_BASE_URL = 'https://v3.football.api-sports.io';
const API_KEY = process.env.EXPO_PUBLIC_API_SPORTS_KEY;

// Rate limit tracking
let requestCount = 0;
let requestWindowStart = Date.now();
const RATE_LIMIT = 100; // Requests per minute (adjust based on your plan)
const RATE_LIMIT_WINDOW = 60 * 1000; // 1 minute

// Create axios instance
const apiFootballClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: {
    'x-apisports-key': API_KEY,
  },
});

/**
 * Rate limit handler
 */
const checkRateLimit = async () => {
  const now = Date.now();
  
  // Reset window if expired
  if (now - requestWindowStart > RATE_LIMIT_WINDOW) {
    requestCount = 0;
    requestWindowStart = now;
  }

  // Check if limit exceeded
  if (requestCount >= RATE_LIMIT) {
    const waitTime = RATE_LIMIT_WINDOW - (now - requestWindowStart);
    console.warn(`Rate limit reached. Waiting ${waitTime}ms`);
    await new Promise(resolve => setTimeout(resolve, waitTime));
    requestCount = 0;
    requestWindowStart = Date.now();
  }

  requestCount++;
};

/**
 * Retry logic with exponential backoff
 */
const retryRequest = async (requestFn, retries = 3, delay = 1000) => {
  for (let i = 0; i < retries; i++) {
    try {
      return await requestFn();
    } catch (error) {
      if (i === retries - 1) throw error;
      
      // Don't retry on 4xx errors (except 429)
      if (error.response?.status >= 400 && error.response?.status < 500 && error.response?.status !== 429) {
        throw error;
      }

      const backoffDelay = delay * Math.pow(2, i);
      console.warn(`Request failed, retrying in ${backoffDelay}ms (attempt ${i + 1}/${retries})`);
      await new Promise(resolve => setTimeout(resolve, backoffDelay));
    }
  }
};

/**
 * Generate cache key from endpoint and params
 */
const generateCacheKey = (endpoint, params = {}) => {
  const sortedParams = Object.keys(params)
    .sort()
    .map(key => `${key}=${params[key]}`)
    .join('&');
  return `api_football_${endpoint}_${sortedParams}`;
};

/**
 * Get cache TTL based on endpoint type
 */
const getCacheTTL = (endpoint) => {
  if (endpoint.includes('fixtures') && endpoint.includes('live')) {
    return 60 * 1000; // 1 minute for live matches
  }
  if (endpoint.includes('fixtures')) {
    return 5 * 60 * 1000; // 5 minutes for fixtures
  }
  if (endpoint.includes('standings') || endpoint.includes('teams') || endpoint.includes('leagues')) {
    return 30 * 60 * 1000; // 30 minutes for static data
  }
  return 10 * 60 * 1000; // 10 minutes default
};

// Request interceptor
apiFootballClient.interceptors.request.use(
  async (config) => {
    // Check rate limit
    await checkRateLimit();

    // Check cache first
    const cacheKey = generateCacheKey(config.url, config.params);
    const cached = mmkvStorage.getObject(cacheKey, null);
    
    if (cached && cached.expiresAt > Date.now()) {
      // Return cached data
      config.cached = true;
      config.cachedData = cached.data;
      return config;
    }

    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor
apiFootballClient.interceptors.response.use(
  (response) => {
    // If cached data was used, return it
    if (response.config.cached) {
      return { ...response, data: response.config.cachedData, cached: true };
    }

    // Cache successful responses
    const cacheKey = generateCacheKey(response.config.url, response.config.params);
    const ttl = getCacheTTL(response.config.url);
    mmkvStorage.setObject(cacheKey, {
      data: response.data,
      expiresAt: Date.now() + ttl,
      timestamp: Date.now(),
    });

    return { ...response, cached: false };
  },
  async (error) => {
    // Handle 429 (rate limit) with retry
    if (error.response?.status === 429) {
      const retryAfter = error.response.headers['retry-after'] || 60;
      console.warn(`Rate limited. Retrying after ${retryAfter}s`);
      await new Promise(resolve => setTimeout(resolve, retryAfter * 1000));
      
      // Retry the request
      return apiFootballClient.request(error.config);
    }

    // Try to return cached data on error
    const cacheKey = generateCacheKey(error.config?.url, error.config?.params);
    const cached = mmkvStorage.getObject(cacheKey, null);
    
    if (cached) {
      console.warn('Using cached data due to error');
      return { data: cached.data, cached: true, error: error.message };
    }

    return Promise.reject(error);
  }
);

/**
 * Generic API request method
 */
export const apiRequest = async (endpoint, params = {}, options = {}) => {
  const { useCache = true, retries = 3 } = options;

  try {
    const response = await retryRequest(
      () => apiFootballClient.get(endpoint, { params }),
      retries
    );

    return {
      data: response.data?.response || response.data,
      cached: response.cached || false,
    };
  } catch (error) {
    console.error(`API request failed for ${endpoint}:`, error.message);
    
    // Try to return stale cache if available
    if (useCache) {
      const cacheKey = generateCacheKey(endpoint, params);
      const cached = mmkvStorage.getObject(cacheKey, null);
      if (cached) {
        console.warn('Returning stale cache due to error');
        return {
          data: cached.data,
          cached: true,
          stale: true,
        };
      }
    }

    throw error;
  }
};

/**
 * Specific endpoint methods
 */
export const getFixtures = (params) => apiRequest('/fixtures', params);
export const getLiveFixtures = () => apiRequest('/fixtures', { live: 'all' });
export const getFixtureById = (fixtureId) => apiRequest('/fixtures', { id: fixtureId });
export const getFixtureEvents = (fixtureId) => apiRequest('/fixtures/events', { fixture: fixtureId });
export const getFixtureLineups = (fixtureId) => apiRequest('/fixtures/lineups', { fixture: fixtureId });
export const getFixtureStatistics = (fixtureId) => apiRequest('/fixtures/statistics', { fixture: fixtureId });
export const getPredictions = (fixtureId) => apiRequest('/predictions', { fixture: fixtureId });
export const getStandings = (leagueId, season) => apiRequest('/standings', { league: leagueId, season });
export const getTeams = (params) => apiRequest('/teams', params);
export const getTeamById = (teamId) => apiRequest('/teams', { id: teamId });
export const getPlayers = (params) => apiRequest('/players', params);
export const getOdds = (params) => apiRequest('/odds', params);

export default apiFootballClient;

