// src/hooks/useApiFootball.js
// TanStack Query Hooks for API-Football Integration

import { useQuery, useInfiniteQuery } from '@tanstack/react-query';
import {
  getFixtures,
  getLiveFixtures,
  getFixtureById,
  getFixtureEvents,
  getFixtureLineups,
  getFixtureStatistics,
  getPredictions,
  getStandings,
  getTeams,
  getTeamById,
  getPlayers,
  getOdds,
} from '../services/apiFootballClient';

// Query keys factory
export const apiFootballKeys = {
  all: ['apiFootball'],
  fixtures: () => [...apiFootballKeys.all, 'fixtures'],
  fixture: (id) => [...apiFootballKeys.fixtures(), id],
  live: () => [...apiFootballKeys.all, 'live'],
  standings: (leagueId, season) => [...apiFootballKeys.all, 'standings', leagueId, season],
  teams: () => [...apiFootballKeys.all, 'teams'],
  team: (id) => [...apiFootballKeys.teams(), id],
  predictions: (fixtureId) => [...apiFootballKeys.all, 'predictions', fixtureId],
};

/**
 * Get fixtures with caching and auto-refresh
 */
export const useFixtures = (params = {}, options = {}) => {
  return useQuery({
    queryKey: [...apiFootballKeys.fixtures(), params],
    queryFn: () => getFixtures(params),
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes
    ...options,
  });
};

/**
 * Get live fixtures (refreshes frequently)
 */
export const useLiveFixtures = (options = {}) => {
  return useQuery({
    queryKey: apiFootballKeys.live(),
    queryFn: () => getLiveFixtures(),
    staleTime: 60 * 1000, // 1 minute for live data
    gcTime: 5 * 60 * 1000,
    refetchInterval: 60 * 1000, // Auto-refresh every minute
    ...options,
  });
};

/**
 * Get single fixture by ID
 */
export const useFixture = (fixtureId, options = {}) => {
  return useQuery({
    queryKey: apiFootballKeys.fixture(fixtureId),
    queryFn: () => getFixtureById(fixtureId),
    enabled: !!fixtureId,
    staleTime: 5 * 60 * 1000,
    ...options,
  });
};

/**
 * Get fixture events (goals, cards, substitutions)
 */
export const useFixtureEvents = (fixtureId, options = {}) => {
  return useQuery({
    queryKey: [...apiFootballKeys.fixture(fixtureId), 'events'],
    queryFn: () => getFixtureEvents(fixtureId),
    enabled: !!fixtureId,
    staleTime: 2 * 60 * 1000, // 2 minutes for live events
    ...options,
  });
};

/**
 * Get fixture lineups
 */
export const useFixtureLineups = (fixtureId, options = {}) => {
  return useQuery({
    queryKey: [...apiFootballKeys.fixture(fixtureId), 'lineups'],
    queryFn: () => getFixtureLineups(fixtureId),
    enabled: !!fixtureId,
    staleTime: 10 * 60 * 1000, // 10 minutes (lineups don't change often)
    ...options,
  });
};

/**
 * Get fixture statistics
 */
export const useFixtureStatistics = (fixtureId, options = {}) => {
  return useQuery({
    queryKey: [...apiFootballKeys.fixture(fixtureId), 'statistics'],
    queryFn: () => getFixtureStatistics(fixtureId),
    enabled: !!fixtureId,
    staleTime: 5 * 60 * 1000,
    ...options,
  });
};

/**
 * Get predictions for a fixture
 */
export const usePredictions = (fixtureId, options = {}) => {
  return useQuery({
    queryKey: apiFootballKeys.predictions(fixtureId),
    queryFn: () => getPredictions(fixtureId),
    enabled: !!fixtureId,
    staleTime: 15 * 60 * 1000, // 15 minutes (predictions don't change often)
    ...options,
  });
};

/**
 * Get standings for a league
 */
export const useStandings = (leagueId, season, options = {}) => {
  return useQuery({
    queryKey: apiFootballKeys.standings(leagueId, season),
    queryFn: () => getStandings(leagueId, season),
    enabled: !!leagueId && !!season,
    staleTime: 30 * 60 * 1000, // 30 minutes (standings update less frequently)
    ...options,
  });
};

/**
 * Get teams with infinite scroll support
 */
export const useTeams = (params = {}, options = {}) => {
  return useInfiniteQuery({
    queryKey: [...apiFootballKeys.teams(), params],
    queryFn: ({ pageParam = 1 }) => getTeams({ ...params, page: pageParam }),
    getNextPageParam: (lastPage, allPages) => {
      // Adjust based on API pagination response
      if (lastPage?.length === 0) return undefined;
      return allPages.length + 1;
    },
    initialPageParam: 1,
    staleTime: 30 * 60 * 1000,
    ...options,
  });
};

/**
 * Get single team by ID
 */
export const useTeam = (teamId, options = {}) => {
  return useQuery({
    queryKey: apiFootballKeys.team(teamId),
    queryFn: () => getTeamById(teamId),
    enabled: !!teamId,
    staleTime: 30 * 60 * 1000,
    ...options,
  });
};

/**
 * Get players with infinite scroll
 */
export const usePlayers = (params = {}, options = {}) => {
  return useInfiniteQuery({
    queryKey: [...apiFootballKeys.all, 'players', params],
    queryFn: ({ pageParam = 1 }) => getPlayers({ ...params, page: pageParam }),
    getNextPageParam: (lastPage, allPages) => {
      if (lastPage?.length === 0) return undefined;
      return allPages.length + 1;
    },
    initialPageParam: 1,
    staleTime: 30 * 60 * 1000,
    ...options,
  });
};

/**
 * Get odds for fixtures
 */
export const useOdds = (params = {}, options = {}) => {
  return useQuery({
    queryKey: [...apiFootballKeys.all, 'odds', params],
    queryFn: () => getOdds(params),
    staleTime: 5 * 60 * 1000,
    ...options,
  });
};

