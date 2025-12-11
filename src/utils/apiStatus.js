/**
 * API Status Utility
 * Checks API rate limits and provides user-friendly messages
 */

import axios from 'axios';

const API_BASE_URL = 'https://v3.football.api-sports.io';
const API_SPORTS_KEY = process.env.EXPO_PUBLIC_API_SPORTS_KEY || '5fd9f14a93a7678d2f1db91469d843df';

const headers = {
  'x-apisports-key': API_SPORTS_KEY,
};

/**
 * Check API status and rate limits
 */
export const checkAPIStatus = async () => {
  try {
    const response = await axios.get(`${API_BASE_URL}/status`, { headers });
    const data = response.data;
    
    if (data.errors?.requests) {
      return {
        available: false,
        error: data.errors.requests,
        message: 'API daily limit reached. Please try again tomorrow or upgrade your plan.',
      };
    }
    
    // Check if there's rate limit info in response
    if (data.response) {
      return {
        available: true,
        response: data.response,
      };
    }
    
    return {
      available: true,
      message: 'API is available',
    };
  } catch (error) {
    return {
      available: false,
      error: error.message,
      message: 'Unable to check API status',
    };
  }
};

/**
 * Get user-friendly error message for API errors
 */
export const getAPIErrorMessage = (error) => {
  if (error?.includes('request limit') || error?.includes('rate limit')) {
    return 'API daily limit reached. The limit resets at midnight UTC. Please try again later.';
  }
  
  if (error?.includes('quota') || error?.includes('exceeded')) {
    return 'API quota exceeded. Please upgrade your plan or wait for the limit to reset.';
  }
  
  if (error?.includes('authentication') || error?.includes('key')) {
    return 'API authentication failed. Please check your API key configuration.';
  }
  
  return error || 'An error occurred while fetching data. Please try again later.';
};

