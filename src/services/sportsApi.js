import axios from 'axios';

// Unified Sports API Service
// Supports all sports from API-SPORTS account
// Documentation: https://www.api-football.com/documentation-v3

const API_SPORTS_KEY = process.env.EXPO_PUBLIC_API_SPORTS_KEY || '5fd9f14a93a7678d2f1db91469d843df';

// Available sports from your API-SPORTS subscription
export const AVAILABLE_SPORTS = {
  football: {
    name: 'Football',
    icon: '⚽',
    baseUrl: 'https://v3.football.api-sports.io',
    host: 'v3.football.api-sports.io',
    dailyLimit: 7500,
    version: 'v3',
  },
  basketball: {
    name: 'Basketball',
    icon: '🏀',
    baseUrl: 'https://v1.basketball.api-sports.io',
    host: 'v1.basketball.api-sports.io',
    dailyLimit: 100,
    version: 'v1',
  },
  baseball: {
    name: 'Baseball',
    icon: '⚾',
    baseUrl: 'https://v1.baseball.api-sports.io',
    host: 'v1.baseball.api-sports.io',
    dailyLimit: 100,
    version: 'v1',
  },
  nba: {
    name: 'NBA',
    icon: '🏀',
    baseUrl: 'https://v1.basketball.api-sports.io',
    host: 'v1.basketball.api-sports.io',
    dailyLimit: 100,
    version: 'v1',
  },
  nfl: {
    name: 'NFL',
    icon: '🏈',
    baseUrl: 'https://v1.american-football.api-sports.io',
    host: 'v1.american-football.api-sports.io',
    dailyLimit: 100,
    version: 'v1',
  },
  rugby: {
    name: 'Rugby',
    icon: '🏉',
    baseUrl: 'https://v1.rugby.api-sports.io',
    host: 'v1.rugby.api-sports.io',
    dailyLimit: 100,
    version: 'v1',
  },
  hockey: {
    name: 'Hockey',
    icon: '🏒',
    baseUrl: 'https://v1.hockey.api-sports.io',
    host: 'v1.hockey.api-sports.io',
    dailyLimit: 100,
    version: 'v1',
  },
  handball: {
    name: 'Handball',
    icon: '🤾',
    baseUrl: 'https://v1.handball.api-sports.io',
    host: 'v1.handball.api-sports.io',
    dailyLimit: 100,
    version: 'v1',
  },
  volleyball: {
    name: 'Volleyball',
    icon: '🏐',
    baseUrl: 'https://v1.volleyball.api-sports.io',
    host: 'v1.volleyball.api-sports.io',
    dailyLimit: 100,
    version: 'v1',
  },
  mma: {
    name: 'MMA',
    icon: '🥊',
    baseUrl: 'https://v1.mma.api-sports.io',
    host: 'v1.mma.api-sports.io',
    dailyLimit: 100,
    version: 'v1',
  },
  formula1: {
    name: 'Formula 1',
    icon: '🏎️',
    baseUrl: 'https://v1.formula-1.api-sports.io',
    host: 'v1.formula-1.api-sports.io',
    dailyLimit: 100,
    version: 'v1',
  },
  afl: {
    name: 'AFL',
    icon: '🏉',
    baseUrl: 'https://v1.afl.api-sports.io',
    host: 'v1.afl.api-sports.io',
    dailyLimit: 100,
    version: 'v1',
  },
};

// Get API headers for a specific sport
export const getHeaders = (sport) => {
  const sportConfig = AVAILABLE_SPORTS[sport];
  if (!sportConfig) {
    throw new Error(`Sport ${sport} is not available`);
  }
  return {
    'x-apisports-key': API_SPORTS_KEY,
  };
};

// Get base URL for a specific sport
export const getBaseUrl = (sport) => {
  const sportConfig = AVAILABLE_SPORTS[sport];
  if (!sportConfig) {
    throw new Error(`Sport ${sport} is not available`);
  }
  return sportConfig.baseUrl;
};

// Generic function to fetch data from any sport API
export const fetchFromSportsApi = async (sport, endpoint, params = {}) => {
  try {
    const baseUrl = getBaseUrl(sport);
    const headers = getHeaders(sport);
    
    const response = await axios.get(`${baseUrl}${endpoint}`, {
      headers,
      params,
    });
    
    return response.data?.response || [];
  } catch (error) {
    const errorMessage = error.response?.data?.message || error.message;
    console.error(`Failed to fetch ${sport} data:`, errorMessage);
    
    if (errorMessage.includes("not subscribed") || errorMessage.includes("quota")) {
      console.warn(`API subscription issue for ${sport}. Please check your API-SPORTS subscription.`);
    }
    
    return [];
  }
};

// Get all available sports
export const getAvailableSports = () => {
  return Object.keys(AVAILABLE_SPORTS).map(sportKey => ({
    key: sportKey,
    ...AVAILABLE_SPORTS[sportKey],
  }));
};

