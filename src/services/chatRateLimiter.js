/**
 * Chat Rate Limiter
 * Prevents spam and handles Firestore rate limits
 */

class ChatRateLimiter {
  constructor() {
    // Rate limit: Max 10 messages per 10 seconds per user
    this.MESSAGE_LIMIT = 10;
    this.TIME_WINDOW = 10 * 1000; // 10 seconds
    
    // Track message timestamps per user
    this.userMessageTimestamps = new Map();
    
    // Firestore quota error tracking
    this.quotaErrorCount = 0;
    this.quotaErrorResetTime = null;
    this.QUOTA_ERROR_COOLDOWN = 60 * 1000; // 1 minute cooldown after quota error
  }

  /**
   * Check if user can send a message (rate limit check)
   */
  canSendMessage(userId) {
    const now = Date.now();
    const timestamps = this.userMessageTimestamps.get(userId) || [];
    
    // Remove timestamps outside the time window
    const recentTimestamps = timestamps.filter(
      timestamp => now - timestamp < this.TIME_WINDOW
    );
    
    // Check if limit exceeded
    if (recentTimestamps.length >= this.MESSAGE_LIMIT) {
      const oldestTimestamp = recentTimestamps[0];
      const waitTime = this.TIME_WINDOW - (now - oldestTimestamp);
      return {
        allowed: false,
        waitTime: Math.ceil(waitTime / 1000), // Return in seconds
        message: `Rate limit: Please wait ${Math.ceil(waitTime / 1000)} seconds before sending another message.`,
      };
    }
    
    // Add current timestamp
    recentTimestamps.push(now);
    this.userMessageTimestamps.set(userId, recentTimestamps);
    
    return { allowed: true };
  }

  /**
   * Check if we're in quota error cooldown period
   */
  isInQuotaCooldown() {
    if (!this.quotaErrorResetTime) {
      return false;
    }
    
    const now = Date.now();
    if (now < this.quotaErrorResetTime) {
      const remaining = Math.ceil((this.quotaErrorResetTime - now) / 1000);
      return {
        inCooldown: true,
        remainingSeconds: remaining,
        message: `Service temporarily unavailable. Please try again in ${remaining} seconds.`,
      };
    }
    
    // Cooldown expired, reset
    this.quotaErrorResetTime = null;
    this.quotaErrorCount = 0;
    return { inCooldown: false };
  }

  /**
   * Record a quota error and start cooldown
   */
  recordQuotaError() {
    this.quotaErrorCount++;
    this.quotaErrorResetTime = Date.now() + this.QUOTA_ERROR_COOLDOWN;
    
    console.warn(`Firestore quota error #${this.quotaErrorCount}. Cooldown active for ${this.QUOTA_ERROR_COOLDOWN / 1000} seconds.`);
  }

  /**
   * Clear rate limit data for a user (useful for testing or manual reset)
   */
  clearUserLimit(userId) {
    this.userMessageTimestamps.delete(userId);
  }

  /**
   * Clear all rate limit data
   */
  clearAll() {
    this.userMessageTimestamps.clear();
    this.quotaErrorCount = 0;
    this.quotaErrorResetTime = null;
  }

  /**
   * Get rate limit status for a user
   */
  getStatus(userId) {
    const now = Date.now();
    const timestamps = this.userMessageTimestamps.get(userId) || [];
    const recentTimestamps = timestamps.filter(
      timestamp => now - timestamp < this.TIME_WINDOW
    );
    
    return {
      messagesInWindow: recentTimestamps.length,
      limit: this.MESSAGE_LIMIT,
      remaining: Math.max(0, this.MESSAGE_LIMIT - recentTimestamps.length),
      windowSeconds: this.TIME_WINDOW / 1000,
    };
  }
}

// Export singleton instance
export const chatRateLimiter = new ChatRateLimiter();

