# Complete Endpoint Analysis - Fanverse Sports App

## Overview
This document provides a comprehensive analysis of all endpoints, API calls, routes, and services in the Fanverse Sports application.

---

## 1. External API Endpoints

### 1.1 API-Football (API-Sports) - v3.football.api-sports.io
**Base URL**: `https://v3.football.api-sports.io`  
**Authentication**: `x-apisports-key` header  
**Rate Limit**: 7,500 requests/day (Football Pro Plan), 100 requests/day (Other sports)  
**Service Files**: `src/services/apiFootballClient.js`, `src/services/apiFootball.js`, `src/services/sportsApiService.js`

#### Football Endpoints (v3)
| Endpoint | Method | Params | Description | Service Function |
|----------|--------|--------|-------------|------------------|
| `/fixtures` | GET | `id`, `live`, `date`, `league`, `season`, `team`, `next`, `last`, `from`, `to`, `status`, `timezone`, `venue`, `round` | Get fixtures | `getFixtures()`, `getFixtureById()`, `getLiveFixtures()` |
| `/fixtures/events` | GET | `fixture` | Get fixture events (goals, cards, substitutions) | `getFixtureEvents()` |
| `/fixtures/lineups` | GET | `fixture` | Get team lineups | `getFixtureLineups()` |
| `/fixtures/statistics` | GET | `fixture` | Get match statistics | `getFixtureStatistics()` |
| `/fixtures/players` | GET | `fixture`, `team` | Get fixture players | `getFixturePlayers()` |
| `/standings` | GET | `league`, `season` | Get league standings | `getStandings()` |
| `/teams` | GET | `id`, `league`, `season`, `search` | Get teams | `getTeams()`, `getTeamById()` |
| `/teams/statistics` | GET | `team`, `league`, `season` | Get team statistics | `getTeamStatistics()` |
| `/players` | GET | `id`, `team`, `league`, `season`, `search` | Get players | `getPlayers()`, `getPlayerById()` |
| `/players/topscorers` | GET | `league`, `season` | Get top scorers | `getTopScorers()` |
| `/players/topassists` | GET | `league`, `season` | Get top assists | `getTopAssists()` |
| `/players/topyellowcards` | GET | `league`, `season` | Get top yellow cards | `getTopYellowCards()` |
| `/players/topredcards` | GET | `league`, `season` | Get top red cards | `getTopRedCards()` |
| `/predictions` | GET | `fixture` | Get match predictions | `getPredictions()` |
| `/odds` | GET | `fixture`, `league`, `season`, `date`, `bookmaker`, `bet` | Get betting odds | `getOdds()`, `getLiveOdds()` |
| `/injuries` | GET | `fixture`, `team`, `player` | Get injuries | `getInjuries()`, `getFixtureInjuries()` |
| `/transfers` | GET | `team`, `player` | Get transfers | `getTransfers()`, `getTeamTransfers()`, `getPlayerTransfers()` |
| `/trophies` | GET | `team` | Get team trophies | `getTrophies()`, `getTeamTrophies()` |
| `/sidelined` | GET | `player`, `team`, `coach` | Get sidelined players | `getSidelined()` |
| `/coaches` | GET | `id`, `team`, `search` | Get coaches | `getCoaches()`, `getCoachById()` |
| `/headtohead` | GET | `h2h`, `fixture` | Get head-to-head stats | `getHeadToHead()` |
| `/leagues` | GET | `id`, `country`, `name`, `code`, `season`, `team`, `type`, `current` | Get leagues | `getLeagues()`, `getLeagueById()` |
| `/countries` | GET | `name`, `code` | Get countries | `getCountries()` |
| `/seasons` | GET | - | Get available seasons | `getSeasons()` |
| `/venues` | GET | `id`, `name`, `city`, `country` | Get venues | `getVenues()` |
| `/timezones` | GET | - | Get timezones | `getTimezones()` |
| `/rounds` | GET | `league`, `season`, `current` | Get rounds | `getRounds()` |

#### Other Sports Endpoints (v1)
**Base URLs**:
- Basketball: `https://v1.basketball.api-sports.io`
- Baseball: `https://v1.baseball.api-sports.io`
- NFL: `https://v1.american-football.api-sports.io`
- Rugby: `https://v1.rugby.api-sports.io`
- Hockey: `https://v1.hockey.api-sports.io`
- Handball: `https://v1.handball.api-sports.io`
- Volleyball: `https://v1.volleyball.api-sports.io`

**Service Functions** (in `sportsApiService.js`):
- `fetchCountries(sport)`
- `fetchSeasons(sport)`
- `fetchLeagues(sport, country, season)`
- `fetchStandings(leagueId, season, sport)`
- `fetchTeams(leagueId, season, sport)`
- `fetchTeamById(teamId, sport)`
- `fetchLiveFixtures(sport)`
- `fetchFixtures(params, sport)`
- `fetchFixtureById(fixtureId, sport)`
- `fetchHeadToHead(team1Id, team2Id, sport, last)`
- `fetchFixtureEvents(fixtureId, sport)`
- `fetchFixtureLineups(fixtureId, sport)`
- `fetchFixtureStatistics(fixtureId, sport)`
- `fetchTopScorers(leagueId, season, sport)`
- `fetchPlayers(teamId, season, sport)`
- `fetchPlayerById(playerId, season, sport)`
- `fetchPlayerStatistics(playerId, leagueId, season, sport)`
- `fetchCoaches(teamId, sport)`
- `fetchCoachById(coachId, sport)`
- `fetchTeamTransfers(teamId, sport)`
- `fetchPlayerTransfers(playerId, sport)`
- `fetchTeamTrophies(teamId, sport)`
- `fetchFixtureInjuries(fixtureId, sport)`
- `fetchSidelined(playerId, sport)`
- `fetchInPlayOdds(fixtureId, sport)`
- `fetchPreMatchOdds(fixtureId, sport)`
- `fetchOddsByBookmaker(bookmakerId, leagueId, season, sport)`
- `fetchPredictions(fixtureId, sport)`
- `fetchVenues(city, sport)`
- `fetchTimezones(sport)`

### 1.2 News API - newsapi.org
**Base URL**: `https://newsapi.org/v2`  
**Authentication**: `apiKey` query parameter  
**Service File**: `src/services/newsApi.js`

| Endpoint | Method | Params | Description | Service Function |
|----------|--------|--------|-------------|------------------|
| `/top-headlines` | GET | `category`, `country`, `apiKey`, `pageSize` | Get top headlines | `fetchNewsFromApi()` |
| `/everything` | GET | `q`, `language`, `sortBy`, `apiKey`, `pageSize` | Search news | `searchNews()` |

---

## 2. Firebase/Firestore Endpoints

### 2.1 Authentication Endpoints
**Service File**: `src/services/authService.js`

| Operation | Method | Description | Service Function |
|-----------|--------|-------------|------------------|
| Email Sign In | POST | Sign in with email/password | `signInWithEmail()` |
| Email Sign Up | POST | Create account with email/password | `signUpWithEmail()` |
| Google Sign In | POST | Sign in with Google OAuth | `signInWithGoogleFirebase()` |
| Sign Out | POST | Sign out current user | `signOut()` |
| Get Current User | GET | Get authenticated user | `getCurrentUser()` |

**Firestore Collections**:
- `users/{userId}` - User profiles

### 2.2 Chat Endpoints
**Service File**: `src/services/chatService.js`, `src/services/chatAdapter.js`

| Operation | Method | Firestore Path | Description | Service Function |
|-----------|--------|----------------|-------------|------------------|
| Get/Create Match Chat | GET/POST | `matchChats/{chatId}` | Get or create match chat thread | `getOrCreateMatchChat()` |
| Join Match Chat | POST | `matchChats/{chatId}/participants/{userId}` | Join a match chat | `joinMatchChat()` |
| Get User Match Chats | GET | `matchChats` (query) | Get all user's match chats | `getUserMatchChats()` |
| Get/Create DM | GET/POST | `dms/{dmId}` | Get or create direct message thread | `getOrCreateDM()` |
| Get User DMs | GET | `dms` (query) | Get all user's DMs | `getUserDMs()` |
| Send Message | POST | `matchChats/{chatId}/messages` or `dms/{dmId}/messages` | Send chat message | `chatAdapter.sendMessage()` |
| Get Messages | GET | `matchChats/{chatId}/messages` (query) | Get chat messages | `chatAdapter.getLocalMessagesAsync()`, `chatAdapter.listenRemoteMessages()` |
| Load More Messages | GET | `matchChats/{chatId}/messages` (query with pagination) | Load older messages | `chatAdapter.loadMoreRemoteMessages()` |
| Update Last Message | PUT | `matchChats/{chatId}` or `dms/{dmId}` | Update chat's last message | `updateChatLastMessage()` |
| Subscribe Participant Settings | SUBSCRIBE | `matchChats/{chatId}/participants/{userId}` | Real-time participant settings | `subscribeParticipantSettings()` |
| Update Participant Settings | PUT | `matchChats/{chatId}/participants/{userId}` | Update user preferences | `updateParticipantSettings()` |

**Firestore Collections**:
- `matchChats/{chatId}` - Match chat threads
- `matchChats/{chatId}/messages/{messageId}` - Chat messages
- `matchChats/{chatId}/participants/{userId}` - Chat participants
- `dms/{dmId}` - Direct message threads
- `dms/{dmId}/messages/{messageId}` - DM messages

### 2.3 Blog Endpoints
**Service File**: `src/services/blogService.js`

| Operation | Method | Firestore Path | Description | Service Function |
|-----------|--------|----------------|-------------|------------------|
| Create Blog Post | POST | `blogPosts/{postId}` | Create new blog post | `createBlogPost()` |
| Get Blog Posts | GET | `blogPosts` (query) | Get blog posts with filters | `getBlogPosts()` |
| Get Blog Post | GET | `blogPosts/{postId}` | Get single blog post | `getBlogPostById()` |
| Update Blog Post | PUT | `blogPosts/{postId}` | Update blog post | `updateBlogPost()` |
| Delete Blog Post | DELETE | `blogPosts/{postId}` | Delete blog post | `deleteBlogPost()` |
| Subscribe to Posts | SUBSCRIBE | `blogPosts` (query) | Real-time blog posts | `subscribeToBlogPosts()` |
| Like Post | POST | `blogPosts/{postId}/likes/{userId}` | Like a blog post | `likeBlogPost()` |
| Check Like | GET | `blogPosts/{postId}/likes/{userId}` | Check if user liked | `hasUserLikedPost()` |
| Add Comment | POST | `blogPosts/{postId}/comments/{commentId}` | Add comment to post | `addComment()` |
| Get Comments | GET | `blogPosts/{postId}/comments` (query) | Get post comments | `getComments()` |
| Subscribe to Comments | SUBSCRIBE | `blogPosts/{postId}/comments` (query) | Real-time comments | `subscribeToComments()` |
| Delete Comment | DELETE | `blogPosts/{postId}/comments/{commentId}` | Delete comment | `deleteComment()` |
| Get User Posts | GET | `blogPosts` (query by userId) | Get user's blog posts | `getUserBlogPosts()` |

**Firestore Collections**:
- `blogPosts/{postId}` - Blog posts
- `blogPosts/{postId}/comments/{commentId}` - Post comments
- `blogPosts/{postId}/likes/{userId}` - Post likes

### 2.4 Prediction Endpoints
**Service File**: `src/services/predictionService.js`

| Operation | Method | Firestore Path | Description | Service Function |
|-----------|--------|----------------|-------------|------------------|
| Submit Prediction | POST | `predictions/{predictionId}` | Submit match prediction | `submitPrediction()` |
| Get User Prediction | GET | `predictions` (query) | Get user's prediction for match | `getUserPrediction()` |
| Get User Predictions | GET | `predictions` (query) | Get all user's predictions | `getUserPredictions()` |
| Get Match Predictions | GET | `predictions` (query) | Get all predictions for match | `getMatchPredictions()` |
| Calculate Points | PUT | `predictions/{predictionId}` | Calculate prediction points | `calculatePredictionPoints()` |
| Get Top Predictors | GET | `leaderboard` (query) | Get leaderboard | `getTopPredictors()` |

**Firestore Collections**:
- `predictions/{predictionId}` - User predictions
- `leaderboard/{userId}` - Leaderboard entries

### 2.5 Notification Endpoints
**Service File**: `src/services/notificationService.js`

| Operation | Method | Firestore Path | Description | Service Function |
|-----------|--------|----------------|-------------|------------------|
| Get User Notifications | GET | `notifications` (query) | Get user notifications | `getUserNotifications()` |
| Subscribe to Notifications | SUBSCRIBE | `notifications` (query) | Real-time notifications | `subscribeToUserNotifications()` |
| Mark as Read | PUT | `notifications/{notificationId}` | Mark notification as read | `markNotificationAsRead()` |
| Mark All as Read | PUT | `notifications` (batch update) | Mark all as read | `markAllNotificationsAsRead()` |
| Create Notification | POST | `notifications/{notificationId}` | Create notification | `createNotification()` |
| Delete Notification | DELETE | `notifications/{notificationId}` | Delete notification | `deleteNotification()` |
| Get Unread Count | GET | `notifications` (query) | Get unread count | `getUnreadNotificationCount()` |

**Firestore Collections**:
- `notifications/{notificationId}` - User notifications

### 2.6 News Comments Endpoints
**Service File**: `src/services/newsApi.js`

| Operation | Method | Firestore Path | Description | Service Function |
|-----------|--------|----------------|-------------|------------------|
| Get Comments | GET | `newsComments` (query) | Get article comments | `fetchComments()` |
| Post Comment | POST | `newsComments/{commentId}` | Post comment on article | `postComment()` |

**Firestore Collections**:
- `newsComments/{commentId}` - News article comments

### 2.7 Community Endpoints
**Service File**: `src/services/communityService.js`

| Operation | Method | Description | Service Function |
|-----------|--------|-------------|------------------|
| Get Community Highlights | GET | Get highlights from blogs, chats, news | `fetchCommunityHighlights()` |

---

## 3. Local Storage Endpoints

### 3.1 MMKV/AsyncStorage
**Service File**: `src/lib/mmkvStorage.js`

| Operation | Method | Description | Service Function |
|-----------|--------|-------------|------------------|
| Set String | PUT | Store string value | `mmkvStorage.setString()` |
| Get String | GET | Get string value | `mmkvStorage.getString()` |
| Set Number | PUT | Store number value | `mmkvStorage.setNumber()` |
| Get Number | GET | Get number value | `mmkvStorage.getNumber()` |
| Set Boolean | PUT | Store boolean value | `mmkvStorage.setBoolean()` |
| Get Boolean | GET | Get boolean value | `mmkvStorage.getBoolean()` |
| Set Object | PUT | Store JSON object | `mmkvStorage.setObject()` |
| Get Object | GET | Get JSON object | `mmkvStorage.getObject()` |
| Delete | DELETE | Delete key | `mmkvStorage.delete()` |
| Contains | GET | Check if key exists | `mmkvStorage.contains()` |
| GetAll Keys | GET | Get all keys | `mmkvStorage.getAllKeys()` |
| Clear All | DELETE | Clear all data | `mmkvStorage.clearAll()` |

**Cache Keys**:
- `cached_matches` - Cached match data
- `cached_live_matches` - Cached live matches
- `cached_upcoming_matches` - Cached upcoming matches
- `cached_news` - Cached news articles
- `cached_predictions` - Cached predictions
- `cached_chat_messages` - Cached chat messages
- `user_preferences` - User preferences
- `theme_preference` - Theme preference
- `pending_writes_{chatId}` - Pending chat messages

### 3.2 Local Cache Service
**Service File**: `src/services/localCache.js`

| Operation | Method | Description | Service Function |
|-----------|--------|-------------|------------------|
| Get Cached | GET | Get cached value | `getCached()` |
| Set Cached | PUT | Cache value with TTL | `setCached()` |
| Clear Expired | DELETE | Clear expired cache | `clearExpiredCache()` |
| Clear All | DELETE | Clear all cache | `clearAllCache()` |

### 3.3 SQLite (Local Database)
**Service File**: `src/providers/LocalDBProvider.js`

**Tables**:
- `chat_messages` - Local chat message storage
  - Columns: `id`, `chatId`, `userId`, `userName`, `avatar`, `content`, `type`, `createdAt`, `status`

---

## 4. App Routes (Expo Router)

### 4.1 Tab Routes
**Base Path**: `/(tabs)/`

| Route | Screen | Description |
|-------|--------|-------------|
| `/` | `index.js` | Home screen |
| `/NewsScreen` | `NewsScreen.js` | News feed |
| `/NewsDetailScreen` | `NewsDetailScreen.js` | News article detail |
| `/MatchesScreen` | `MatchesScreen.js` | Matches list |
| `/MatchDetailScreen` | `MatchDetailScreen.js` | Match details |
| `/MatchChatScreen` | `MatchChatScreen.js` | Match chat |
| `/ChatsScreen` | `ChatsScreen.js` | All chats |
| `/Predict` | `Predict.js` | Predictions |
| `/BlogScreen` | `BlogScreen.js` | Blog feed |
| `/AddBlogPostScreen` | `AddBlogPostScreen.js` | Create blog post |
| `/StandingsScreen` | `StandingsScreen.js` | League standings |
| `/LeaguesScreen` | `LeaguesScreen.js` | Leagues list |
| `/LeagueMatchesScreen` | `LeagueMatchesScreen.js` | League matches |
| `/TeamDetailScreen` | `TeamDetailScreen.js` | Team details |
| `/PlayerDetailScreen` | `PlayerDetailScreen.js` | Player details |
| `/TopScorersScreen` | `TopScorersScreen.js` | Top scorers |
| `/SearchScreen` | `SearchScreen.js` | Search |
| `/ProfileScreen` | `ProfileScreen.js` | User profile |
| `/FavoritesScreen` | `FavoritesScreen.js` | Favorites |
| `/NotificationsScreen` | `NotificationsScreen.js` | Notifications |
| `/SettingsScreen` | `SettingsScreen.js` | Settings |
| `/SignInScreen` | `SignInScreen.js` | Sign in |
| `/SignUpScreen` | `SignUpScreen.js` | Sign up |

### 4.2 Navigation Patterns
- `router.push({ pathname: '/(tabs)/ScreenName', params: {...} })` - Navigate with params
- `router.replace()` - Replace current screen
- `router.back()` - Go back

---

## 5. TanStack Query Hooks

**Service File**: `src/hooks/useApiFootball.js`

| Hook | Query Key | Description |
|------|-----------|-------------|
| `useFixtures(params, options)` | `['apiFootball', 'fixtures', params]` | Get fixtures |
| `useLiveFixtures(options)` | `['apiFootball', 'live']` | Get live fixtures |
| `useFixture(fixtureId, options)` | `['apiFootball', 'fixtures', fixtureId]` | Get fixture by ID |
| `useFixtureEvents(fixtureId, options)` | `['apiFootball', 'fixtures', fixtureId, 'events']` | Get fixture events |
| `useFixtureLineups(fixtureId, options)` | `['apiFootball', 'fixtures', fixtureId, 'lineups']` | Get fixture lineups |
| `useFixtureStatistics(fixtureId, options)` | `['apiFootball', 'fixtures', fixtureId, 'statistics']` | Get fixture statistics |
| `usePredictions(fixtureId, options)` | `['apiFootball', 'predictions', fixtureId]` | Get predictions |
| `useStandings(leagueId, season, options)` | `['apiFootball', 'standings', leagueId, season]` | Get standings |
| `useTeams(params, options)` | `['apiFootball', 'teams', params]` | Get teams |
| `useTeam(teamId, options)` | `['apiFootball', 'teams', teamId]` | Get team by ID |
| `usePlayers(params, options)` | `['apiFootball', 'players', params]` | Get players |
| `useOdds(params, options)` | `['apiFootball', 'odds', params]` | Get odds |

---

## 6. API Caching Endpoints

### 6.1 Firestore Cache
**Service File**: `src/services/apiCache.js`

| Operation | Method | Firestore Path | Description | Service Function |
|-----------|--------|----------------|-------------|------------------|
| Get Cache | GET | `apiCache/{cacheKey}` | Get cached API response | `getCache()` |
| Set Cache | PUT | `apiCache/{cacheKey}` | Cache API response | `setCache()` |
| Clear Cache | DELETE | `apiCache/{cacheKey}` | Clear specific cache | `clearCache()` |
| Clear All Cache | DELETE | `apiCache` (query) | Clear all cache | `clearAllCache()` |
| Get Cache Size | GET | `apiCache` (query) | Get cache size | `getCacheSize()` |
| Clean Expired | DELETE | `apiCache` (query) | Clean expired cache | `cleanExpiredCache()` |

**Cache Types**:
- `DEFAULT` - Default cache (5 minutes TTL)
- `LIVE` - Live data cache (1 minute TTL)
- `STATIC` - Static data cache (30 minutes TTL)
- `FIXTURE` - Fixture cache (5 minutes TTL)

---

## 7. Firebase Cloud Functions

**Service File**: `functions/src/apiCache.js`

| Function | Type | Description |
|----------|------|-------------|
| `apiProxy` | HTTP | Proxy API requests with caching |
| `updateLiveScores` | HTTP | Update live scores (scheduled) |
| `cleanupCache` | HTTP | Clean up expired cache (scheduled) |

---

## 8. Summary Statistics

### Total Endpoints by Category:
- **External APIs**: 50+ endpoints (API-Football, News API)
- **Firestore Operations**: 40+ operations
- **Local Storage**: 10+ operations
- **App Routes**: 24 screens
- **TanStack Query Hooks**: 10+ hooks
- **Cache Operations**: 6 operations

### Rate Limits:
- **API-Football (Football)**: 7,500 requests/day
- **API-Football (Other Sports)**: 100 requests/day
- **News API**: Varies by plan
- **Firestore**: Based on Firebase plan
- **Local Storage**: No limits

### Caching Strategy:
- **Live Data**: 1 minute TTL
- **Fixtures**: 5 minutes TTL
- **Static Data**: 30 minutes TTL
- **Default**: 5 minutes TTL

---

## 9. Recommendations

1. **Consolidate API Services**: Multiple API service files exist (`apiFootball.js`, `apiFootballClient.js`, `apiFootballComplete.js`, `sportsApiService.js`). Consider consolidating.

2. **Standardize Error Handling**: Implement consistent error handling across all endpoints.

3. **Add Request Interceptors**: Centralize request/response interceptors for all API calls.

4. **Implement Retry Logic**: Add retry logic for failed requests (partially implemented).

5. **Monitor Rate Limits**: Track API usage to avoid hitting rate limits.

6. **Optimize Cache Strategy**: Review and optimize cache TTLs based on usage patterns.

7. **Document API Contracts**: Add JSDoc comments for all service functions.

8. **Add TypeScript**: Consider migrating to TypeScript for better type safety.

---

## 10. Endpoint Health Status

✅ **Working**:
- All API-Football endpoints
- All Firestore operations
- Local storage operations
- App routes
- TanStack Query hooks

⚠️ **Needs Attention**:
- News API (rate limiting)
- Firebase Cloud Functions (deployment)
- Push notifications (requires dev build)

❌ **Not Implemented**:
- DM chat screen route (referenced but not found)
- Some advanced API-Football endpoints

---

*Last Updated: 2025-01-26*
*Total Endpoints Analyzed: 100+*

