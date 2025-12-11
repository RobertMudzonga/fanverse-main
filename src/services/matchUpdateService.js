/**
 * Match Update Service
 * Handles regular updates of match details in chat screens
 * Provides real-time score updates, events, and status changes
 */

import { doc, updateDoc, setDoc, getDoc, serverTimestamp, onSnapshot } from 'firebase/firestore';
import { db } from '../config/_firebaseConfig';
import { getFixtureById, getFixtures, getFixtureEvents } from './apiFootball';

/**
 * Update match info in Firestore for real-time sync across all chat users
 * Creates the document if it doesn't exist
 */
export const updateMatchInfoInFirestore = async (chatId, matchInfo) => {
  try {
    const chatRef = doc(db, 'matchChats', chatId);
    
    // Check if document exists
    const chatSnap = await getDoc(chatRef);
    
    if (chatSnap.exists()) {
      // Document exists, update it
      // Update both nested matchInfo and top-level fields for backward compatibility
      await updateDoc(chatRef, {
        matchInfo: {
          ...matchInfo,
          lastUpdated: serverTimestamp(),
        },
        // Also update top-level fields so they're accessible directly
        homeTeamLogo: matchInfo.homeTeamLogo || null,
        awayTeamLogo: matchInfo.awayTeamLogo || null,
        homeTeam: matchInfo.homeTeam || null,
        awayTeam: matchInfo.awayTeam || null,
        status: matchInfo.status || null,
        homeScore: matchInfo.homeScore ?? null,
        awayScore: matchInfo.awayScore ?? null,
      });
    } else {
      // Document doesn't exist, create it with match info
      await setDoc(chatRef, {
        id: chatId,
        type: 'match',
        fixtureId: matchInfo.fixtureId || chatId.replace('match_', ''),
        matchName: matchInfo.matchName || `${matchInfo.homeTeam || 'Team 1'} vs ${matchInfo.awayTeam || 'Team 2'}`,
        homeTeam: matchInfo.homeTeam || 'Team 1',
        awayTeam: matchInfo.awayTeam || 'Team 2',
        homeTeamLogo: matchInfo.homeTeamLogo || null,
        awayTeamLogo: matchInfo.awayTeamLogo || null,
        status: matchInfo.status || 'NS',
        homeScore: matchInfo.homeScore ?? null,
        awayScore: matchInfo.awayScore ?? null,
        matchInfo: {
          ...matchInfo,
          lastUpdated: serverTimestamp(),
        },
        createdAt: serverTimestamp(),
        lastMessageAt: null,
        participantCount: 0,
        messageCount: 0,
      }, { merge: true });
    }
  } catch (error) {
    // Only log if it's not a "document doesn't exist" error (we handle that above)
    if (!error.message?.includes('No document to update')) {
      console.error('Error updating match info in Firestore:', error);
    }
  }
};

/**
 * Subscribe to real-time match info updates from Firestore
 */
export const subscribeToMatchInfo = (chatId, callback) => {
  const chatRef = doc(db, 'matchChats', chatId);
  
  return onSnapshot(chatRef, (snap) => {
    if (snap.exists()) {
      const data = snap.data();
      if (data.matchInfo) {
        callback(data.matchInfo);
      }
    }
  }, (error) => {
    console.error('Error subscribing to match info:', error);
  });
};

/**
 * Enhanced match update with event detection
 * Uses API-Football fixtures endpoint correctly per documentation
 * Reference: https://www.api-football.com/documentation-v3#tag/Fixtures
 * 
 * @param {string|number} fixtureId - The fixture ID
 * @param {object} previousMatchInfo - Previous match state for change detection
 * @returns {Promise<{matchInfo: object, events: array}>}
 */
export const fetchMatchDetailsWithEvents = async (fixtureId, previousMatchInfo = null) => {
  try {
    // Use /fixtures endpoint with id parameter (per API documentation)
    // GET /fixtures?id={fixtureId}
    const data = await getFixtureById(fixtureId);
    if (!data) return { matchInfo: null, events: [] };

    // Extract fixture data according to API-Football response structure
    const fixture = data.fixture || {};
    const teams = data.teams || {};
    const goals = data.goals || {};
    const league = data.league || {};
    const score = data.score || {};

    const matchInfo = {
      // Team information
      homeTeam: teams.home?.name || '',
      awayTeam: teams.away?.name || '',
      homeTeamId: teams.home?.id || null,
      awayTeamId: teams.away?.id || null,
      homeLogo: teams.home?.logo || null,
      awayLogo: teams.away?.logo || null,
      
      // Score information
      homeScore: goals.home ?? score.fulltime?.home ?? null,
      awayScore: goals.away ?? score.fulltime?.away ?? null,
      homeScoreHalftime: score.halftime?.home ?? null,
      awayScoreHalftime: score.halftime?.away ?? null,
      homeScoreExtra: score.extratime?.home ?? null,
      awayScoreExtra: score.extratime?.away ?? null,
      homeScorePenalty: score.penalty?.home ?? null,
      awayScorePenalty: score.penalty?.away ?? null,
      
      // Fixture status and timing
      status: fixture.status?.short || 'NS',
      statusLong: fixture.status?.long || null,
      statusElapsed: fixture.status?.elapsed || null,
      time: fixture.status?.elapsed || null,
      
      // Fixture details
      venue: fixture.venue?.name || null,
      venueId: fixture.venue?.id || null,
      referee: fixture.referee || null,
      timezone: fixture.timezone || 'UTC',
      date: fixture.date || null,
      
      // League information
      round: league.round || null,
      leagueName: league.name || null,
      leagueId: league.id || null,
      leagueCountry: league.country || null,
      leagueLogo: league.logo || null,
      leagueFlag: league.flag || null,
      season: league.season || null,
      
      // Match identifiers
      fixtureId: fixtureId,
      fixtureDate: fixture.date || null,
      timestamp: new Date(),
    };

    // Fetch fixture events for detailed event information
    // GET /fixtures/events?fixture={fixtureId}
    let fixtureEvents = [];
    try {
      const eventsData = await getFixtureEvents(fixtureId);
      fixtureEvents = Array.isArray(eventsData) ? eventsData : [];
    } catch (error) {
      console.warn('Error fetching fixture events:', error);
    }

    // Detect events (score changes, status changes)
    const events = [];
    if (previousMatchInfo) {
      // Score change detection
      if (
        previousMatchInfo.homeScore !== matchInfo.homeScore ||
        previousMatchInfo.awayScore !== matchInfo.awayScore
      ) {
        const scoreChange = {
          type: 'score_change',
          message: `${matchInfo.homeTeam} ${matchInfo.homeScore} - ${matchInfo.awayScore} ${matchInfo.awayTeam}`,
          timestamp: new Date(),
          homeScore: matchInfo.homeScore,
          awayScore: matchInfo.awayScore,
        };
        events.push(scoreChange);
      }

      // Status change detection
      if (previousMatchInfo.status !== matchInfo.status) {
        const statusMessages = {
          'NS': 'Not Started',
          '1H': 'First Half',
          'HT': 'Half Time',
          '2H': 'Second Half',
          'ET': 'Extra Time',
          'P': 'Penalty In Progress',
          'FT': 'Match Finished',
          'AET': 'Match Finished After Extra Time',
          'PEN': 'Match Finished After Penalty',
          'SUSP': 'Match Suspended',
          'INT': 'Match Interrupted',
          'ABAN': 'Match Abandoned',
          'CANC': 'Match Cancelled',
          'POST': 'Match Postponed',
          'TBD': 'Time To Be Defined',
          'LIVE': 'Match Live',
          'PST': 'Match Postponed',
        };
        
        events.push({
          type: 'status_change',
          message: statusMessages[matchInfo.status] || `Match status: ${matchInfo.statusLong || matchInfo.status}`,
          status: matchInfo.status,
          statusLong: matchInfo.statusLong,
          timestamp: new Date(),
        });
      }

      // Detect new events from fixture events API
      if (fixtureEvents.length > 0 && previousMatchInfo.lastEventTime) {
        const newEvents = fixtureEvents.filter(event => {
          const eventTime = new Date(event.time?.elapsed * 60000); // Convert minutes to timestamp
          return eventTime > previousMatchInfo.lastEventTime;
        });
        
        newEvents.forEach(event => {
          events.push({
            type: 'match_event',
            eventType: event.type,
            detail: event.detail,
            comments: event.comments,
            player: event.player?.name,
            team: event.team?.name,
            time: event.time?.elapsed,
            timestamp: new Date(),
          });
        });
      }
    }

    // Store latest event time for next comparison
    if (fixtureEvents.length > 0) {
      const latestEvent = fixtureEvents[fixtureEvents.length - 1];
      matchInfo.lastEventTime = new Date(latestEvent.time?.elapsed * 60000);
    }

    return { matchInfo, events, fixtureEvents };
  } catch (error) {
    console.error('Error fetching match details:', error);
    return { matchInfo: null, events: [], fixtureEvents: [] };
  }
};

/**
 * Create a match update manager for a specific chat
 */
export class MatchUpdateManager {
  constructor(chatId, fixtureId, onUpdate, onEvent) {
    this.chatId = chatId;
    this.fixtureId = fixtureId;
    this.onUpdate = onUpdate;
    this.onEvent = onEvent;
    this.updateInterval = null;
    this.firestoreUnsubscribe = null;
    this.previousMatchInfo = null;
    this.isLive = false;
  }

  /**
   * Start regular updates
   */
  start() {
    // Initial fetch
    this.updateMatchInfo();

    // Set up interval based on match status
    this.scheduleNextUpdate();

    // Subscribe to Firestore updates (for real-time sync across users)
    this.subscribeToFirestore();
    
    // Reset retry count on successful start
    this.retryCount = 0;
  }

  /**
   * Update match info from API
   * Uses API-Football fixtures endpoint correctly per documentation
   * Reference: https://www.api-football.com/documentation-v3#tag/Fixtures
   */
  async updateMatchInfo() {
    try {
      // For live matches, we could use /fixtures?live=all for better performance
      // But since we need specific fixture, we use /fixtures?id={fixtureId}
      // This follows the API documentation: GET /fixtures?id={id}
      
      // Fetch match details with events using proper API endpoints
      const { matchInfo, events, fixtureEvents } = await fetchMatchDetailsWithEvents(
        this.fixtureId,
        this.previousMatchInfo
      );

      if (matchInfo) {
        // Update Firestore for real-time sync
        await updateMatchInfoInFirestore(this.chatId, matchInfo);

        // Call update callback
        if (this.onUpdate) {
          this.onUpdate(matchInfo);
        }

        // Handle events (score changes, status changes, match events)
        events.forEach(event => {
          if (this.onEvent) {
            this.onEvent(event);
          }
        });

        // Update previous state
        this.previousMatchInfo = matchInfo;
        this.isLive = this.isMatchLive(matchInfo.status);

        // Reset retry count on success
        this.retryCount = 0;

        // Reschedule based on new status
        this.scheduleNextUpdate();
      }
    } catch (error) {
      console.error('Error updating match info:', error);
      // On error, retry with exponential backoff (max 60 seconds)
      const retryDelay = Math.min(60000, (this.retryCount || 0) * 5000);
      this.retryCount = (this.retryCount || 0) + 1;
      
      // Only retry if we haven't exceeded max retries
      if (this.retryCount < 5) {
        setTimeout(() => this.updateMatchInfo(), retryDelay);
      } else {
        console.error('Max retries reached for match update');
        // Fall back to longer interval
        this.scheduleNextUpdate();
      }
    }
  }

  /**
   * Subscribe to Firestore updates
   */
  subscribeToFirestore() {
    this.firestoreUnsubscribe = subscribeToMatchInfo(this.chatId, (matchInfo) => {
      // Only update if it's newer than our current state
      if (!this.previousMatchInfo || 
          matchInfo.timestamp > this.previousMatchInfo.timestamp) {
        if (this.onUpdate) {
          this.onUpdate(matchInfo);
        }
        this.previousMatchInfo = matchInfo;
      }
    });
  }

  /**
   * Schedule next update based on match status
   */
  scheduleNextUpdate() {
    if (this.updateInterval) {
      clearInterval(this.updateInterval);
    }

    const status = this.previousMatchInfo?.status || 'NS';
    let interval;

    if (this.isMatchLive(status)) {
      // Live match: update every 10 seconds for better real-time sync
      interval = 10000;
    } else if (['FT', 'AET', 'PEN', 'CANC', 'POST'].includes(status)) {
      // Finished/Cancelled: update every 5 minutes (in case of corrections)
      interval = 300000;
    } else {
      // Upcoming: update every 30 seconds (to catch when match starts)
      interval = 30000;
    }

    this.updateInterval = setInterval(() => {
      this.updateMatchInfo();
    }, interval);
  }

  /**
   * Check if match is live
   */
  isMatchLive(status) {
    return ['1H', '2H', 'HT', 'ET', 'P', 'LIVE', 'BT'].includes(status);
  }

  /**
   * Stop updates
   */
  stop() {
    if (this.updateInterval) {
      clearInterval(this.updateInterval);
      this.updateInterval = null;
    }
    if (this.firestoreUnsubscribe) {
      this.firestoreUnsubscribe();
      this.firestoreUnsubscribe = null;
    }
  }
}

