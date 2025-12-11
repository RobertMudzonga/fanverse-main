/**
 * Centralized API Service with Caching, Retry Logic, and Error Handling
 * Wraps all API calls with consistent error handling, caching, and retry mechanisms
 */
import axios from 'axios';
import { getCache, setCache, CACHE_TTL } from './apiCache';

// API Configuration
const API_BASE_URL = 'https://v3.football.api-sports.io';
const API_SPORTS_KEY = process.env.EXPO_PUBLIC_API_SPORTS_KEY || '5fd9f14a93a7678d2f1db91469d843df';

// Create axios instance with default config
const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'x-apisports-key': API_SPORTS_KEY,
  },
  timeout: 30000,
});

// Retry configuration
const MAX_RETRIES = 3;
const RETRY_DELAY = 1000; // 1 second

/**
 * Check network connectivity (simplified - always assume online for now)
 * Can be enhanced with NetInfo if needed
 */
const isNetworkAvailable = async () => {
  // For now, assume network is available
  // Can be enhanced with @react-native-community/netinfo if needed
  return true;
};

/**
 * Sleep utility for retry delays
 */
const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

/**
 * Retry wrapper for API calls
 */
const retryRequest = async (requestFn, retries = MAX_RETRIES) => {
  for (let i = 0; i < retries; i++) {
    try {
      return await requestFn();
    } catch (error) {
      const isLastAttempt = i === retries - 1;
      const isNetworkError = !error.response || error.code === 'ECONNABORTED';
      
      if (isLastAttempt) {
        throw error;
      }

      // Only retry on network errors or 5xx errors
      if (isNetworkError || (error.response?.status >= 500 && error.response?.status < 600)) {
        await sleep(RETRY_DELAY * (i + 1)); // Exponential backoff
        continue;
      }

      // Don't retry on 4xx errors (client errors)
      throw error;
    }
  }
};

/**
 * Main API call function with caching and retry logic
 */
export const apiCall = async ({
  endpoint,
  params = {},
  cacheType = 'DEFAULT',
  useCache = true,
  retry = true,
  timeout = 30000,
}) => {
  // Check cache first if enabled
  if (useCache) {
    const cached = await getCache(endpoint, params, cacheType);
    if (cached && !cached.stale) {
      return {
        success: true,
        data: cached.data,
        cached: true,
        fromCache: true,
      };
    }

    // Return stale cache if offline
    if (cached?.stale) {
      const isOnline = await isNetworkAvailable();
      if (!isOnline) {
        return {
          success: true,
          data: cached.data,
          cached: true,
          stale: true,
          fromCache: true,
        };
      }
    }
  }

  // Make API call
  const requestFn = async () => {
    const response = await apiClient.get(endpoint, {
      params,
      timeout,
    });

    const data = response.data?.response ?? [];

    // Cache successful response
    if (useCache && data.length > 0) {
      await setCache(endpoint, params, data, cacheType);
    }

    return {
      success: true,
      data,
      cached: false,
      fromCache: false,
    };
  };

  try {
    const result = retry 
      ? await retryRequest(requestFn)
      : await requestFn();

    return result;
  } catch (error) {
    // Try to return stale cache on error
    if (useCache) {
      const cached = await getCache(endpoint, params, cacheType);
      if (cached) {
        console.warn(`API call failed, returning stale cache for ${endpoint}`);
        return {
          success: true,
          data: cached.data,
          cached: true,
          stale: true,
          fromCache: true,
          error: error.message,
        };
      }
    }

    // No cache available, return error
    const errorMessage = error.response?.data?.message || error.message || 'Unknown error';
    const errorCode = error.response?.status || error.code;

    console.error(`API Error [${endpoint}]:`, errorMessage, errorCode);

    return {
      success: false,
      data: [],
      error: errorMessage,
      errorCode,
      cached: false,
      fromCache: false,
    };
  }
};

/**
 * Batch API calls
 */
export const batchApiCalls = async (calls) => {
  const results = await Promise.allSettled(
    calls.map(call => apiCall(call))
  );

  return results.map((result, index) => {
    if (result.status === 'fulfilled') {
      return result.value;
    }
    return {
      success: false,
      data: [],
      error: result.reason?.message || 'Unknown error',
      cached: false,
      fromCache: false,
    };
  });
};

/**
 * Prefetch data for better UX
 */
export const prefetchData = async (calls) => {
  // Fire and forget - don't wait for results
  Promise.allSettled(calls.map(call => apiCall(call))).catch(() => {
    // Silently fail prefetch
  });
};

// Export API client for direct use if needed
export { apiClient };

export default {
  apiCall,
  batchApiCalls,
  prefetchData,
  CACHE_TTL,
};

