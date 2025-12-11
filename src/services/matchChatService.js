// src/services/matchChatService.js
// Service to get matches with most chats and popular matches

import { collection, query, getDocs, orderBy, limit, where } from 'firebase/firestore';
import { db } from '../config/_firebaseConfig';
import { fetchFixtures } from '../services/sportsApiService';
import { getFixtureById } from '../services/apiFootball';

/**
 * Get match with the most messages (most active chat)
 * Returns the match with highest message count
 */
export const getMatchWithMostChats = async (limitCount = 10) => {
  try {
    const matchChatsRef = collection(db, 'matchChats');
    const matchChatsSnapshot = await getDocs(matchChatsRef);
    
    // Get message counts for each match chat
    // Use participantCount as a proxy for activity, or check lastMessageAt
    const matchChatCounts = await Promise.all(
      matchChatsSnapshot.docs.map(async (chatDoc) => {
        const chatData = chatDoc.data();
        const chatId = chatDoc.id;
        
        // Use participantCount as a proxy for activity (faster than counting all messages)
        // If participantCount is not available, we'll use a lightweight message count check
        let messageCount = chatData.participantCount || 0;
        
        // If participantCount is 0 or not available, do a quick message count
        if (messageCount === 0) {
          try {
            // Only count recent messages (last 100) for performance
            const messagesRef = collection(db, `matchChats/${chatId}/messages`);
            const recentMessagesQuery = query(messagesRef, orderBy('createdAt', 'desc'), limit(100));
            const messagesSnapshot = await getDocs(recentMessagesQuery);
            messageCount = messagesSnapshot.size;
          } catch (error) {
            // If query fails, use lastMessageAt as indicator
            messageCount = chatData.lastMessageAt ? 1 : 0;
          }
        }
        
        return {
          chatId,
          chatData,
          messageCount,
          fixtureId: chatData.fixtureId,
          lastMessageAt: chatData.lastMessageAt,
        };
      })
    );
    
    // Sort by message count (descending), then by lastMessageAt (most recent first)
    const sortedMatches = matchChatCounts
      .sort((a, b) => {
        // First sort by message count
        if (b.messageCount !== a.messageCount) {
          return b.messageCount - a.messageCount;
        }
        // Then by last message time
        const timeA = a.lastMessageAt?.toMillis() || 0;
        const timeB = b.lastMessageAt?.toMillis() || 0;
        return timeB - timeA;
      })
      .slice(0, limitCount);
    
    // Fetch current match data from API for top matches
    const matchesWithData = await Promise.all(
      sortedMatches.map(async (match) => {
        try {
          if (match.fixtureId) {
            const fixture = await getFixtureById(match.fixtureId);
            if (fixture) {
              return {
                ...match,
                matchInfo: {
                  id: match.fixtureId,
                  homeTeam: fixture.teams?.home?.name || match.chatData.homeTeam,
                  awayTeam: fixture.teams?.away?.name || match.chatData.awayTeam,
                  homeTeamLogo: fixture.teams?.home?.logo || match.chatData.homeTeamLogo,
                  awayTeamLogo: fixture.teams?.away?.logo || match.chatData.awayTeamLogo,
                  homeScore: fixture.goals?.home ?? null,
                  awayScore: fixture.goals?.away ?? null,
                  status: fixture.fixture?.status?.short || match.chatData.status || 'NS',
                  time: fixture.fixture?.status?.elapsed || null,
                  leagueName: fixture.league?.name || match.chatData.leagueName,
                  leagueId: fixture.league?.id?.toString() || match.chatData.leagueId,
                  kickOffTime: fixture.fixture?.date ? new Date(fixture.fixture.date) : null,
                },
              };
            }
          }
        } catch (error) {
          console.warn(`Error fetching fixture ${match.fixtureId}:`, error);
        }
        
        // Fallback to chat data if API fails
        return {
          ...match,
          matchInfo: {
            id: match.fixtureId,
            homeTeam: match.chatData.homeTeam,
            awayTeam: match.chatData.awayTeam,
            homeTeamLogo: match.chatData.homeTeamLogo,
            awayTeamLogo: match.chatData.awayTeamLogo,
            homeScore: null,
            awayScore: null,
            status: match.chatData.status || 'NS',
            time: null,
            leagueName: match.chatData.leagueName,
            leagueId: match.chatData.leagueId,
            kickOffTime: match.chatData.kickOffTime?.toDate() || null,
          },
        };
      })
    );
    
    return matchesWithData.filter(m => m.matchInfo);
  } catch (error) {
    // Handle permission errors gracefully for guest users
    if (error.code === 'permission-denied' || error.message?.includes('permissions')) {
      // Guest users don't have permission - return empty array silently
      return [];
    }
    console.error('Error getting match with most chats:', error);
    return [];
  }
};

/**
 * Get the most popular live match globally
 * Based on API data - prioritizes high-profile leagues and live status
 */
export const getMostPopularLiveMatch = async () => {
  try {
    // Fetch live matches
    const liveMatches = await fetchFixtures({ live: 'all' }, 'football');
    
    if (!liveMatches || liveMatches.length === 0) {
      return null;
    }
    
    // Prioritize matches from major leagues (Champions League, Premier League, etc.)
    const majorLeagueIds = [2, 3, 39, 140, 135, 78, 61]; // Champions League, Europa, Premier League, La Liga, Serie A, Bundesliga, Ligue 1
    const prioritizedMatches = liveMatches
      .map(match => {
        const leagueId = match.league?.id || match.leagueId;
        const isMajorLeague = majorLeagueIds.includes(Number(leagueId));
        const priority = isMajorLeague ? 100 : 50;
        
        return {
          ...match,
          priority,
          leagueId: leagueId?.toString(),
        };
      })
      .sort((a, b) => b.priority - a.priority);
    
    if (prioritizedMatches.length > 0) {
      const topMatch = prioritizedMatches[0];
      const fixtureDate = topMatch.fixture?.date || topMatch.date;
      const parsedDate = fixtureDate ? new Date(fixtureDate) : new Date();
      
      return {
        id: (topMatch.fixture?.id || topMatch.id)?.toString(),
        homeTeam: topMatch.teams?.home?.name || topMatch.homeTeam?.name || 'TBD',
        awayTeam: topMatch.teams?.away?.name || topMatch.awayTeam?.name || 'TBD',
        homeScore: topMatch.goals?.home ?? topMatch.score?.home ?? null,
        awayScore: topMatch.goals?.away ?? topMatch.score?.away ?? null,
        homeTeamLogo: topMatch.teams?.home?.logo || topMatch.homeTeam?.logo,
        awayTeamLogo: topMatch.teams?.away?.logo || topMatch.awayTeam?.logo,
        leagueName: topMatch.league?.name || topMatch.leagueName || 'Unknown',
        leagueId: topMatch.leagueId,
        status: topMatch.fixture?.status?.short || topMatch.status?.short || 'LIVE',
        kickOffTime: parsedDate,
        time: topMatch.fixture?.status?.elapsed || topMatch.status?.elapsed || null,
        sport: 'football',
      };
    }
    
    return null;
  } catch (error) {
    console.error('Error getting most popular live match:', error);
    return null;
  }
};

/**
 * Get the biggest upcoming match of the day
 * Prioritizes high-profile leagues and matches happening today
 */
export const getBiggestUpcomingMatch = async () => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(today.getDate() + 1);
    
    // Fetch upcoming matches for today
    const upcomingMatches = await fetchFixtures({
      from: today.toISOString().split('T')[0],
      to: tomorrow.toISOString().split('T')[0],
    }, 'football');
    
    if (!upcomingMatches || upcomingMatches.length === 0) {
      return null;
    }
    
    // Filter to only upcoming matches (not started)
    const notStartedMatches = upcomingMatches.filter(match => {
      const status = match.fixture?.status?.short || match.status?.short || 'NS';
      return status === 'NS' || status === 'TBD';
    });
    
    if (notStartedMatches.length === 0) {
      return null;
    }
    
    // Prioritize matches from major leagues
    const majorLeagueIds = [2, 3, 39, 140, 135, 78, 61, 848]; // Champions League, Europa, Premier League, etc.
    const prioritizedMatches = notStartedMatches
      .map(match => {
        const leagueId = match.league?.id || match.leagueId;
        const isMajorLeague = majorLeagueIds.includes(Number(leagueId));
        const priority = isMajorLeague ? 100 : 50;
        
        return {
          ...match,
          priority,
          leagueId: leagueId?.toString(),
        };
      })
      .sort((a, b) => b.priority - a.priority);
    
    if (prioritizedMatches.length > 0) {
      const topMatch = prioritizedMatches[0];
      const fixtureDate = topMatch.fixture?.date || topMatch.date;
      const parsedDate = fixtureDate ? new Date(fixtureDate) : new Date();
      
      return {
        id: (topMatch.fixture?.id || topMatch.id)?.toString(),
        homeTeam: topMatch.teams?.home?.name || topMatch.homeTeam?.name || 'TBD',
        awayTeam: topMatch.teams?.away?.name || topMatch.awayTeam?.name || 'TBD',
        homeScore: null,
        awayScore: null,
        homeTeamLogo: topMatch.teams?.home?.logo || topMatch.homeTeam?.logo,
        awayTeamLogo: topMatch.teams?.away?.logo || topMatch.awayTeam?.logo,
        leagueName: topMatch.league?.name || topMatch.leagueName || 'Unknown',
        leagueId: topMatch.leagueId,
        status: topMatch.fixture?.status?.short || topMatch.status?.short || 'NS',
        kickOffTime: parsedDate,
        time: null,
        sport: 'football',
      };
    }
    
    return null;
  } catch (error) {
    // Handle permission errors gracefully for guest users
    if (error.code === 'permission-denied' || error.message?.includes('permissions')) {
      // Guest users don't have permission - return null silently
      return null;
    }
    console.error('Error getting biggest upcoming match:', error);
    return null;
  }
};

/**
 * Get the featured match for home screen
 * Priority: Match with most chats > Most popular live match > Biggest upcoming match
 */
export const getFeaturedMatch = async () => {
  try {
    // 1. Try to get match with most chats
    const matchesWithChats = await getMatchWithMostChats(1);
    if (matchesWithChats.length > 0 && matchesWithChats[0].messageCount > 0) {
      console.log('✅ Featured match: Match with most chats', matchesWithChats[0].messageCount, 'messages');
      return matchesWithChats[0].matchInfo;
    }
    
    // 2. Fallback to most popular live match
    const liveMatch = await getMostPopularLiveMatch();
    if (liveMatch) {
      console.log('✅ Featured match: Most popular live match');
      return liveMatch;
    }
    
    // 3. Fallback to biggest upcoming match
    const upcomingMatch = await getBiggestUpcomingMatch();
    if (upcomingMatch) {
      console.log('✅ Featured match: Biggest upcoming match');
      return upcomingMatch;
    }
    
    console.log('⚠️ No featured match found');
    return null;
  } catch (error) {
    // Handle permission errors gracefully for guest users
    if (error.code === 'permission-denied' || error.message?.includes('permissions')) {
      // Guest users don't have permission - return null silently
      return null;
    }
    console.error('Error getting featured match:', error);
    return null;
  }
};

