// src/utils/dateUtils.js
// Safe date parsing utilities to prevent invalid date errors

/**
 * Safely parse a date from various formats
 * @param {string|Date|number|undefined|null} dateInput - Date input in various formats
 * @returns {Date|null} - Parsed date or null if invalid
 */
export const safeParseDate = (dateInput) => {
  if (!dateInput) return null;
  
  // If already a Date object
  if (dateInput instanceof Date) {
    return isNaN(dateInput.getTime()) ? null : dateInput;
  }
  
  // If it's a number (timestamp)
  if (typeof dateInput === 'number') {
    const date = new Date(dateInput);
    return isNaN(date.getTime()) ? null : date;
  }
  
  // If it's a string
  if (typeof dateInput === 'string') {
    // Try parsing ISO string
    const date = new Date(dateInput);
    if (!isNaN(date.getTime())) {
      return date;
    }
    
    // Try parsing common formats
    const formats = [
      /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/, // ISO with time
      /^\d{4}-\d{2}-\d{2}$/, // YYYY-MM-DD
      /^\d{2}\/\d{2}\/\d{4}$/, // DD/MM/YYYY
    ];
    
    for (const format of formats) {
      if (format.test(dateInput)) {
        const parsed = new Date(dateInput);
        if (!isNaN(parsed.getTime())) {
          return parsed;
        }
      }
    }
  }
  
  return null;
};

/**
 * Format date safely
 * @param {string|Date|number|undefined|null} dateInput - Date input
 * @param {object} options - Formatting options
 * @returns {string} - Formatted date string or 'TBD' if invalid
 */
export const formatDate = (dateInput, options = {}) => {
  const date = safeParseDate(dateInput);
  if (!date) return 'TBD';
  
  const defaultOptions = {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    ...options,
  };
  
  try {
    return date.toLocaleDateString('en-US', defaultOptions);
  } catch (error) {
    return 'TBD';
  }
};

/**
 * Format time safely
 * @param {string|Date|number|undefined|null} dateInput - Date input
 * @param {object} options - Formatting options
 * @returns {string} - Formatted time string or 'TBD' if invalid
 */
export const formatTime = (dateInput, options = {}) => {
  const date = safeParseDate(dateInput);
  if (!date) return 'TBD';
  
  const defaultOptions = {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    ...options,
  };
  
  try {
    return date.toLocaleTimeString('en-US', defaultOptions);
  } catch (error) {
    return 'TBD';
  }
};

/**
 * Get relative time (e.g., "2h ago", "in 3 days")
 * @param {string|Date|number|undefined|null} dateInput - Date input
 * @returns {string} - Relative time string
 */
export const getRelativeTime = (dateInput) => {
  const date = safeParseDate(dateInput);
  if (!date) return 'Unknown';
  
  const now = new Date();
  const diffInSeconds = Math.floor((now - date) / 1000);
  const absDiff = Math.abs(diffInSeconds);
  
  if (absDiff < 60) return diffInSeconds < 0 ? 'in a moment' : 'just now';
  if (absDiff < 3600) {
    const minutes = Math.floor(absDiff / 60);
    return diffInSeconds < 0 ? `in ${minutes}m` : `${minutes}m ago`;
  }
  if (absDiff < 86400) {
    const hours = Math.floor(absDiff / 3600);
    return diffInSeconds < 0 ? `in ${hours}h` : `${hours}h ago`;
  }
  if (absDiff < 604800) {
    const days = Math.floor(absDiff / 86400);
    return diffInSeconds < 0 ? `in ${days}d` : `${days}d ago`;
  }
  
  return formatDate(date);
};

/**
 * Format elapsed time in MM:SS format for live matches
 * @param {number|null} elapsedMinutes - Elapsed time in minutes (from API)
 * @param {string|Date|number|undefined|null} kickoffTime - Match kickoff time
 * @returns {string} - Formatted time string (e.g., "45:30", "90:15", "118:45")
 */
export const formatElapsedTime = (elapsedMinutes, kickoffTime = null) => {
  // If we have kickoff time, calculate precise elapsed time including seconds
  if (kickoffTime) {
    const kickoffDate = safeParseDate(kickoffTime);
    if (kickoffDate) {
      const now = new Date();
      const diffMs = now - kickoffDate;
      if (diffMs > 0) {
        const totalSeconds = Math.floor(diffMs / 1000);
        const minutes = Math.floor(totalSeconds / 60);
        const seconds = totalSeconds % 60;
        return `${minutes}:${seconds.toString().padStart(2, '0')}`;
      }
    }
  }
  
  // Fallback to minutes only if no kickoff time or calculation failed
  if (elapsedMinutes !== null && elapsedMinutes !== undefined) {
    return `${elapsedMinutes}:00`;
  }
  
  return '0:00';
};


