/**
 * Chat Error Handler
 * Handles Firestore errors, quota limits, and provides retry logic
 */

import { chatRateLimiter } from './chatRateLimiter';

// Firestore error codes
const FIRESTORE_ERRORS = {
  QUOTA_EXCEEDED: 'resource-exhausted',
  PERMISSION_DENIED: 'permission-denied',
  UNAVAILABLE: 'unavailable',
  DEADLINE_EXCEEDED: 'deadline-exceeded',
  ABORTED: 'aborted',
  ALREADY_EXISTS: 'already-exists',
  NOT_FOUND: 'not-found',
  FAILED_PRECONDITION: 'failed-precondition',
};

/**
 * Check if error is a retryable error
 */
export const isRetryableError = (error) => {
  if (!error || !error.code) return false;
  
  const retryableCodes = [
    FIRESTORE_ERRORS.UNAVAILABLE,
    FIRESTORE_ERRORS.DEADLINE_EXCEEDED,
    FIRESTORE_ERRORS.ABORTED,
  ];
  
  return retryableCodes.includes(error.code);
};

/**
 * Check if error is a quota/rate limit error
 */
export const isQuotaError = (error) => {
  if (!error || !error.code) return false;
  
  return error.code === FIRESTORE_ERRORS.QUOTA_EXCEEDED ||
         error.message?.includes('quota') ||
         error.message?.includes('rate limit') ||
         error.message?.includes('too many requests');
};

/**
 * Get user-friendly error message
 */
export const getErrorMessage = (error) => {
  if (!error) return 'An unknown error occurred';
  
  // Check quota cooldown first
  const cooldownCheck = chatRateLimiter.isInQuotaCooldown();
  if (cooldownCheck.inCooldown) {
    return cooldownCheck.message;
  }
  
  // Handle specific error codes
  switch (error.code) {
    case FIRESTORE_ERRORS.QUOTA_EXCEEDED:
      chatRateLimiter.recordQuotaError();
      return 'Service temporarily unavailable. Please try again in a moment.';
    
    case FIRESTORE_ERRORS.PERMISSION_DENIED:
      return 'You do not have permission to perform this action.';
    
    case FIRESTORE_ERRORS.UNAVAILABLE:
      return 'Network unavailable. Your message will be sent when connection is restored.';
    
    case FIRESTORE_ERRORS.DEADLINE_EXCEEDED:
      return 'Request timed out. Please try again.';
    
    case FIRESTORE_ERRORS.ABORTED:
      return 'Operation was cancelled. Please try again.';
    
    case FIRESTORE_ERRORS.FAILED_PRECONDITION:
      return 'Operation failed. Please refresh and try again.';
    
    default:
      // Check error message for common patterns
      if (error.message?.includes('quota') || error.message?.includes('rate limit')) {
        chatRateLimiter.recordQuotaError();
        return 'Rate limit exceeded. Please wait a moment before sending another message.';
      }
      
      if (error.message?.includes('offline') || error.message?.includes('network')) {
        return 'No internet connection. Your message will be sent when online.';
      }
      
      return error.message || 'An error occurred. Please try again.';
  }
};

/**
 * Retry function with exponential backoff
 */
export const retryWithBackoff = async (
  fn,
  options = {}
) => {
  const {
    maxRetries = 3,
    initialDelay = 1000,
    maxDelay = 10000,
    backoffFactor = 2,
    onRetry = null,
  } = options;

  let lastError;
  let delay = initialDelay;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      
      // Don't retry on non-retryable errors
      if (!isRetryableError(error) && !isQuotaError(error)) {
        throw error;
      }
      
      // Don't retry if max retries reached
      if (attempt >= maxRetries) {
        break;
      }
      
      // Handle quota errors with longer delay
      if (isQuotaError(error)) {
        delay = Math.min(delay * backoffFactor * 2, maxDelay * 2);
        chatRateLimiter.recordQuotaError();
      } else {
        delay = Math.min(delay * backoffFactor, maxDelay);
      }
      
      if (onRetry) {
        onRetry(attempt + 1, delay, error);
      }
      
      console.log(`Retry attempt ${attempt + 1}/${maxRetries} after ${delay}ms`);
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }

  throw lastError;
};

/**
 * Handle chat operation with error handling and retry
 */
export const handleChatOperation = async (
  operation,
  options = {}
) => {
  const {
    showError = null, // Function to show error to user
    onRetry = null,
    maxRetries = 3,
  } = options;

  try {
    // Check quota cooldown before attempting
    const cooldownCheck = chatRateLimiter.isInQuotaCooldown();
    if (cooldownCheck.inCooldown) {
      const error = new Error(cooldownCheck.message);
      error.code = 'quota-cooldown';
      if (showError) showError(cooldownCheck.message);
      throw error;
    }

    // Execute with retry
    return await retryWithBackoff(operation, {
      maxRetries,
      onRetry,
    });
  } catch (error) {
    const errorMessage = getErrorMessage(error);
    
    // Show error to user if callback provided
    if (showError) {
      showError(errorMessage);
    }
    
    // Log error for debugging
    console.error('Chat operation failed:', {
      error: error.message,
      code: error.code,
      message: errorMessage,
    });
    
    throw error;
  }
};

/**
 * Check if operation should be queued for later (offline/error)
 */
export const shouldQueueOperation = (error) => {
  if (!error) return false;
  
  return (
    error.code === FIRESTORE_ERRORS.UNAVAILABLE ||
    error.code === FIRESTORE_ERRORS.QUOTA_EXCEEDED ||
    error.message?.includes('offline') ||
    error.message?.includes('network')
  );
};

