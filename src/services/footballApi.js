import axios from 'axios';
import { safeParseDate } from '../utils/dateUtils';

/**
 * API-SPORTS Integration
 * 
 * This service uses direct API-SPORTS authentication (not RapidAPI)
 * Documentation: https://www.api-football.com/documentation-v3#section/Authentication/API-SPORTS-Account
 * Dashboard: https://dashboard.api-football.com
 * 
 * Your API-SPORTS Account:
 * - Football (Soccer): 7,500 requests/day (Pro plan) - Currently using ~3,802/day
 * - Other Sports (Basketball, Baseball, NBA, NFL, Rugby, etc.): 100 requests/day (Free plan)
 * 
 * API Key: 5fd9f14a93a7678d2f1db91469d843df
 * Account: teamfanversesports@gmail.com
 * Status: Active
 * Football Subscription End: 2025-12-13
 * 
 * Available Sports:
 * - Football, Basketball, Baseball, NBA, NFL, Rugby, Hockey, Handball, Volleyball, MMA, Formula 1, AFL
 */
const API_SPORTS_KEY = '5fd9f14a93a7678d2f1db91469d843df';

// API-SPORTS endpoints for different sports
// Football: 7500 requests/day (Pro plan)
// Other sports: 100 requests/day (Free plan)
const API_ENDPOINTS = {
  football: {
    baseUrl: 'https://v3.football.api-sports.io',
    host: 'v3.football.api-sports.io',
    dailyLimit: 7500,
  },
  basketball: {
    baseUrl: 'https://v1.basketball.api-sports.io',
    host: 'v1.basketball.api-sports.io',
    dailyLimit: 100,
  },
  baseball: {
    baseUrl: 'https://v1.baseball.api-sports.io',
    host: 'v1.baseball.api-sports.io',
    dailyLimit: 100,
  },
  nba: {
    baseUrl: 'https://v1.basketball.api-sports.io',
    host: 'v1.basketball.api-sports.io',
    dailyLimit: 100,
  },
  nfl: {
    baseUrl: 'https://v1.american-football.api-sports.io',
    host: 'v1.american-football.api-sports.io',
    dailyLimit: 100,
  },
  rugby: {
    baseUrl: 'https://v1.rugby.api-sports.io',
    host: 'v1.rugby.api-sports.io',
    dailyLimit: 100,
  },
  hockey: {
    baseUrl: 'https://v1.hockey.api-sports.io',
    host: 'v1.hockey.api-sports.io',
    dailyLimit: 100,
  },
  handball: {
    baseUrl: 'https://v1.handball.api-sports.io',
    host: 'v1.handball.api-sports.io',
    dailyLimit: 100,
  },
  volleyball: {
    baseUrl: 'https://v1.volleyball.api-sports.io',
    host: 'v1.volleyball.api-sports.io',
    dailyLimit: 100,
  },
  mma: {
    baseUrl: 'https://v1.mma.api-sports.io',
    host: 'v1.mma.api-sports.io',
    dailyLimit: 100,
  },
  formula1: {
    baseUrl: 'https://v1.formula-1.api-sports.io',
    host: 'v1.formula-1.api-sports.io',
    dailyLimit: 100,
  },
  afl: {
    baseUrl: 'https://v1.afl.api-sports.io',
    host: 'v1.afl.api-sports.io',
    dailyLimit: 100,
  },
};

// Get headers for a specific sport
// API-SPORTS uses 'x-apisports-key' header (not RapidAPI headers)
const getHeaders = (sport = 'football') => {
  return {
    'x-apisports-key': API_SPORTS_KEY,
  };
};

// Get base URL for a specific sport
const getBaseUrl = (sport = 'football') => {
  const endpoint = API_ENDPOINTS[sport] || API_ENDPOINTS.football;
  return endpoint.baseUrl;
};

// Get current season year
const getCurrentSeason = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth() + 1; // 1-12
  // If we're in the second half of the year (July onwards), season starts this year
  // Otherwise, season started last year
  return month >= 7 ? year : year - 1;
};

// Fetch all available leagues (filtered to show only allowed leagues)
export const fetchLeagues = async (sport = 'football') => {
  try {
    const season = getCurrentSeason();
    const baseUrl = getBaseUrl(sport);
    const headers = getHeaders(sport);
    
    // For football, use /leagues endpoint
    // For other sports, use appropriate endpoint (some may use /leagues, some may use different)
    let endpoint = '/leagues';
    if (sport === 'basketball' || sport === 'nba') {
      endpoint = '/leagues';
    } else if (sport === 'nfl') {
      endpoint = '/leagues';
    } else {
      endpoint = '/leagues';
    }
    
    const response = await axios.get(`${baseUrl}${endpoint}?season=${season}`, { headers });
    
    // Check for rate limit errors
    if (response.data?.errors?.requests) {
      const rateLimitError = response.data.errors.requests;
      console.error('❌ API Rate Limit Reached:', rateLimitError);
      throw new Error('API_RATE_LIMIT');
    }
    
    const leagues = response.data.response || [];
    
    // Map leagues to our structure
    const allLeagues = leagues.map(league => ({
      id: league.league?.id?.toString() || league.id?.toString() || Math.random().toString(),
      name: league.league?.name || league.name || 'Unknown League',
      country: league.country?.name || league.country || 'Unknown',
      logo: league.league?.logo || league.logo || null,
      flag: league.country?.flag || null,
      season: season,
      chatGroupId: `league_${league.league?.id || league.id}`,
      sport: sport,
    }));
    
    // Filter to only show allowed leagues (for football only)
    // Major European, Saudi Pro League, South African, Zimbabwean, AFCON, UEFA, International
    if (sport === 'football') {
      const { filterAllowedLeagues } = require('../constants/leagueFilter');
      return filterAllowedLeagues(allLeagues);
    }
    
    return allLeagues;
  } catch (error) {
    const errorMessage = error.response?.data?.message || error.message;
    console.error("Failed to fetch leagues:", errorMessage);
    
    // Handle specific API errors gracefully
    if (errorMessage.includes("not subscribed") || errorMessage.includes("quota")) {
      console.warn("API subscription issue. Please check your API-SPORTS subscription.");
    }
    
    return [];
  }
};

// Fetch matches for a specific league
export const fetchMatchesByLeague = async (leagueId, season = null) => {
  try {
    const currentSeason = season || getCurrentSeason();
    const today = new Date();
    const formattedDate = today.toISOString().split('T')[0];
    const baseUrl = getBaseUrl('football');
    const headers = getHeaders('football');
    
    // Fetch today's matches for the league
    const response = await axios.get(
      `${baseUrl}/fixtures?league=${leagueId}&season=${currentSeason}&date=${formattedDate}`,
      { headers }
    );
    
    const matches = response.data.response || [];
    
    return matches.map(mapMatchData);
  } catch (error) {
    const errorMessage = error.response?.data?.message || error.message;
    console.error(`Failed to fetch matches for league ${leagueId}:`, errorMessage);
    
    // Handle specific API errors gracefully
    if (errorMessage.includes("not subscribed") || errorMessage.includes("quota")) {
      console.warn("API subscription issue. Please check your API-SPORTS subscription.");
    }
    
    return [];
  }
};

// Fetch upcoming matches for a specific league (next 7 days)
export const fetchUpcomingMatchesByLeague = async (leagueId, season = null) => {
  try {
    const currentSeason = season || getCurrentSeason();
    const today = new Date();
    let allMatches = [];
    const baseUrl = getBaseUrl('football');
    const headers = getHeaders('football');
    
    // Fetch matches for the next 7 days
    for (let i = 0; i < 7; i++) {
      const currentDate = new Date(today);
      currentDate.setDate(today.getDate() + i);
      const formattedDate = currentDate.toISOString().split('T')[0];
      
      const response = await axios.get(
        `${baseUrl}/fixtures?league=${leagueId}&season=${currentSeason}&date=${formattedDate}`,
        { headers }
      );
      
      if (response.data && response.data.response) {
        allMatches = allMatches.concat(response.data.response);
      }
    }
    
    return allMatches.map(mapMatchData);
  } catch (error) {
    const errorMessage = error.response?.data?.message || error.message;
    console.error(`Failed to fetch upcoming matches for league ${leagueId}:`, errorMessage);
    
    // Handle specific API errors gracefully
    if (errorMessage.includes("not subscribed") || errorMessage.includes("quota")) {
      console.warn("API subscription issue. Please check your API-SPORTS subscription.");
    }
    
    return [];
  }
};

// Map match data to our UI structure
const mapMatchData = (match) => {
  const fixtureDate = match.fixture?.date || match.date;
  const parsedDate = safeParseDate(fixtureDate) || new Date();
  
  return {
    id: (match.fixture?.id || match.id)?.toString() || Math.random().toString(),
    homeTeam: match.teams?.home?.name || match.homeTeam?.name || 'TBD',
    awayTeam: match.teams?.away?.name || match.awayTeam?.name || 'TBD',
    homeScore: match.goals?.home ?? match.score?.home ?? null,
    awayScore: match.goals?.away ?? match.score?.away ?? null,
    homeTeamLogo: match.teams?.home?.logo || match.homeTeam?.logo,
    awayTeamLogo: match.teams?.away?.logo || match.awayTeam?.logo,
    leagueName: match.league?.name || match.leagueName || 'Unknown',
    leagueId: (match.league?.id || match.leagueId)?.toString(),
    leagueLogo: match.league?.logo || match.leagueLogo,
    status: match.fixture?.status?.short || match.status?.short || 'NS',
    kickOffTime: parsedDate,
    time: match.fixture?.status?.elapsed ?? match.status?.elapsed ?? null,
    chatStatus: (match.fixture?.status?.short || match.status?.short) === 'NS' ? 'pending' : 'active',
    chatGroupId: `match_${match.fixture?.id || match.id}`,
    venue: match.fixture?.venue?.name || match.venue?.name || 'TBD',
    referee: match.fixture?.referee || match.referee || null,
  };
};

// Fetch all matches (live and upcoming) - original function for backward compatibility
export const fetchMatchesFromApi = async () => {
  try {
    const season = getCurrentSeason();
    const baseUrl = getBaseUrl('football');
    const headers = getHeaders('football');
    
    // --- 1. Fetch Live Matches ---
    const liveResponse = await axios.get(`${baseUrl}/fixtures?live=all`, { headers });
    const liveMatches = liveResponse.data.response || [];

    // --- 2. Fetch Upcoming Matches using date range (more efficient) ---
    const today = new Date();
    const endDate = new Date(today);
    endDate.setDate(today.getDate() + 7); // Next 7 days
    
    const fromDate = today.toISOString().split('T')[0];
    const toDate = endDate.toISOString().split('T')[0];
    
    let upcomingMatches = [];
    
    try {
      // Try fetching upcoming matches using date range (more efficient)
      // This gets all fixtures from today to 7 days ahead
      const upcomingResponse = await axios.get(
        `${baseUrl}/fixtures?from=${fromDate}&to=${toDate}`,
        { headers }
      );
      
      if (upcomingResponse.data && upcomingResponse.data.response) {
        upcomingMatches = upcomingResponse.data.response;
      }
    } catch (upcomingError) {
      console.warn('Date range query failed, falling back to league-based queries:', upcomingError.message);
      
      // Fallback: Fetch by leagues if date range query fails
      const leaguesResponse = await axios.get(`${baseUrl}/leagues?season=${season}`, { headers });
      const allLeagues = leaguesResponse.data.response || [];
      const leagueIds = allLeagues.map(league => league.league.id);
      
      // Loop through today and the next 7 days to get upcoming matches
      for (let i = 0; i < 7; i++) {
        const currentDate = new Date(today);
        currentDate.setDate(today.getDate() + i);
        const formattedDate = currentDate.toISOString().split('T')[0];

        // Fetch matches for top leagues on the current date (limit to first 15 leagues per day)
        const dailyLeagueQueries = leagueIds.slice(0, 15).map(leagueId =>
          axios.get(`${baseUrl}/fixtures?league=${leagueId}&season=${season}&date=${formattedDate}`, { headers })
        );
        
        const dailyResponses = await Promise.all(dailyLeagueQueries);
        
        // Combine the results from all leagues for the current day
        dailyResponses.forEach(response => {
          if (response.data && response.data.response) {
            upcomingMatches = upcomingMatches.concat(response.data.response);
          }
        });
      }
    }

    const mappedLiveMatches = liveMatches.map(mapMatchData);
    const mappedUpcomingMatches = upcomingMatches
      .map(mapMatchData)
      .filter(match => {
        // Only include matches that haven't started (status 'NS')
        // and ensure the match date is in the future
        const matchDate = new Date(match.kickOffTime);
        const now = new Date();
        return match.status === 'NS' && matchDate > now;
      })
      .sort((a, b) => {
        // Sort by kickoff time (earliest first)
        return new Date(a.kickOffTime) - new Date(b.kickOffTime);
      });
      // Removed 20 match limit - showing all upcoming matches

    console.log(`Fetched ${mappedLiveMatches.length} live matches and ${mappedUpcomingMatches.length} upcoming matches`);

    return { live: mappedLiveMatches, upcoming: mappedUpcomingMatches };

  } catch (error) {
    const errorMessage = error.response?.data?.message || error.message;
    console.error("Failed to fetch matches from API-Football:", errorMessage);
    
    // Handle specific API errors gracefully
    if (errorMessage.includes("not subscribed") || errorMessage.includes("quota")) {
      console.warn("API subscription issue. Please check your API-SPORTS subscription.");
    }
    
    return { live: [], upcoming: [] };
  }
};

// Fetch predictions for a specific fixture
// Documentation: https://www.api-football.com/documentation-v3#tag/Predictions
export const fetchPredictions = async (fixtureId, sport = 'football') => {
  try {
    const baseUrl = getBaseUrl(sport);
    const headers = getHeaders(sport);
    
    const response = await axios.get(`${baseUrl}/predictions?fixture=${fixtureId}`, { headers });
    const predictions = response.data.response || [];
    
    return predictions;
  } catch (error) {
    const errorMessage = error.response?.data?.message || error.message;
    console.error(`Failed to fetch predictions for fixture ${fixtureId}:`, errorMessage);
    return [];
  }
};

// Fetch standings for a league
// Documentation: https://www.api-football.com/documentation-v3#tag/Standings
export const fetchStandings = async (leagueId, season = null, sport = 'football') => {
  try {
    const currentSeason = season || getCurrentSeason();
    const baseUrl = getBaseUrl(sport);
    const headers = getHeaders(sport);
    
    const response = await axios.get(`${baseUrl}/standings?league=${leagueId}&season=${currentSeason}`, { headers });
    const standings = response.data.response || [];
    
    return standings;
  } catch (error) {
    const errorMessage = error.response?.data?.message || error.message;
    console.error(`Failed to fetch standings for league ${leagueId}:`, errorMessage);
    return [];
  }
};

// Fetch fixtures by date range (for upcoming matches)
// Uses API-Football fixtures endpoint: GET /fixtures?from={date}&to={date}&season={season}
// Reference: https://www.api-football.com/documentation-v3#tag/Fixtures
export const fetchFixturesByDateRange = async (startDate, endDate, sport = 'football', leagueId = null) => {
  try {
    const baseUrl = getBaseUrl(sport);
    const headers = getHeaders(sport);
    const season = getCurrentSeason(sport);
    
    // According to API-Football docs, when using from/to, you typically need a league parameter
    // For free tier, date range queries without league may not work
    // So we'll skip the from/to query without league and go straight to individual league queries
    let url;
    let fixtures = [];
    
    // Strategy 1: Only try from/to if leagueId is provided (API requires league with date ranges)
    if (leagueId) {
      // Try with season+league first (most specific)
      url = `${baseUrl}/fixtures?from=${startDate}&to=${endDate}&season=${season}&league=${leagueId}`;
      console.log(`🌐 Fetching fixtures from API (with season+league): ${url}`);
      
      try {
        const response = await axios.get(url, { headers });
        fixtures = response.data.response || [];
        console.log(`📥 Received ${fixtures.length} fixtures from API (season: ${season}, league: ${leagueId})`);
      } catch (error) {
        console.warn('Season+league API call failed, trying without season:', error.message);
        // Fallback: try without season
        try {
          url = `${baseUrl}/fixtures?from=${startDate}&to=${endDate}&league=${leagueId}`;
          const fallbackResponse = await axios.get(url, { headers });
          fixtures = fallbackResponse.data.response || [];
          console.log(`📥 Received ${fixtures.length} fixtures from API (league: ${leagueId}, no season)`);
        } catch (fallbackError) {
          console.warn('Fallback API call also failed:', fallbackError.message);
        }
      }
    }
    
    // Strategy 2: If leagueId is provided, try with season+league (more specific)
    if (leagueId && fixtures.length === 0) {
      url = `${baseUrl}/fixtures?from=${startDate}&to=${endDate}&season=${season}&league=${leagueId}`;
      console.log(`🌐 Fetching fixtures from API (with season+league): ${url}`);
      
      try {
        const response = await axios.get(url, { headers });
        fixtures = response.data.response || [];
        console.log(`📥 Received ${fixtures.length} fixtures from API (season: ${season}, league: ${leagueId})`);
      } catch (error) {
        console.warn('Season+league API call failed:', error.message);
      }
    }
    
    // Strategy 3: If still no fixtures and no leagueId, try fetching by individual leagues and dates
    // API-Football requires league parameter when using date ranges, so we'll query each date separately
    if (fixtures.length === 0 && !leagueId && sport === 'football') {
      console.log('⚠️ No fixtures with date range, trying individual league+date queries...');
      const { ALLOWED_LEAGUE_IDS } = require('../constants/leagueFilter');
      
      // Use top 20 most popular leagues to balance API calls and match coverage
      // Prioritize major European leagues, Saudi, and international competitions
      const topLeagues = [
        39,   // Premier League
        140,  // La Liga
        135,  // Serie A
        78,   // Bundesliga
        61,   // Ligue 1
        307,  // Saudi Pro League
        2,    // UEFA Champions League
        3,    // UEFA Europa League
        848,  // UEFA Europa Conference League
        203,  // Süper Lig
        179,  // Scottish Premiership
        144,  // Jupiler Pro League
        88,   // Eredivisie
        94,   // Primeira Liga
        197,  // Super League 1 (Greece)
        218,  // Bundesliga (Austria)
        207,  // Super League (Switzerland)
        288,  // Premier Soccer League (South Africa)
        401,  // Premier Soccer League (Zimbabwe)
        6,    // AFCON
      ].filter(id => ALLOWED_LEAGUE_IDS.includes(id));
      
      // Generate date range
      const start = new Date(startDate);
      const end = new Date(endDate);
      const dates = [];
      for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
        dates.push(new Date(d).toISOString().split('T')[0]);
      }
      
      // Process leagues in batches to avoid rate limits
      const BATCH_SIZE = 5;
      for (let i = 0; i < topLeagues.length; i += BATCH_SIZE) {
        const batch = topLeagues.slice(i, i + BATCH_SIZE);
        
        const batchPromises = [];
        batch.forEach(leagueId => {
          dates.forEach(date => {
            // Include season parameter for better results
            batchPromises.push(
              axios.get(`${baseUrl}/fixtures?league=${leagueId}&season=${season}&date=${date}`, { headers })
                .then(response => {
                  const responseFixtures = response.data.response || [];
                  return responseFixtures;
                })
                .catch(error => {
                  // If season query fails, try without season as fallback
                  return axios.get(`${baseUrl}/fixtures?league=${leagueId}&date=${date}`, { headers })
                    .then(fallbackResponse => fallbackResponse.data.response || [])
                    .catch(fallbackError => {
                      // Silently fail for individual queries
                      return [];
                    });
                })
            );
          });
        });
        
        const batchResults = await Promise.all(batchPromises);
        fixtures.push(...batchResults.flat());
        
        // Small delay between batches to avoid rate limiting
        if (i + BATCH_SIZE < topLeagues.length) {
          await new Promise(resolve => setTimeout(resolve, 200));
        }
      }
      
      console.log(`📊 Fetched ${fixtures.length} fixtures from individual league+date queries`);
    }
    
    // Map fixtures to our match data structure
    const mappedMatches = fixtures.map(mapMatchData);
    
    // Filter to only include allowed leagues (major European, Saudi, etc.)
    if (sport === 'football') {
      const { isLeagueAllowed } = require('../constants/leagueFilter');
      const filtered = mappedMatches.filter(match => {
        if (!match.leagueId) return false;
        return isLeagueAllowed(match.leagueId);
      });
      console.log(`🎯 Filtered to ${filtered.length} matches from allowed leagues`);
      return filtered;
    }
    
    return mappedMatches;
  } catch (error) {
    const errorMessage = error.response?.data?.message || error.message;
    const statusCode = error.response?.status;
    const responseData = error.response?.data;
    
    console.error(`❌ Failed to fetch fixtures:`, {
      message: errorMessage,
      status: statusCode,
      startDate,
      endDate,
      response: responseData,
    });
    
    // If it's a rate limit or quota error, return empty array gracefully
    if (statusCode === 429 || errorMessage?.includes('quota') || errorMessage?.includes('limit')) {
      console.warn('⚠️ API rate limit reached, returning empty results');
      return [];
    }
    
    return [];
  }
};

// Export available sports configuration for use in other components
export { API_ENDPOINTS, getHeaders, getBaseUrl, API_SPORTS_KEY };