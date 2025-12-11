# API-Football API Key Configuration

## API Key
**Key:** `5fd9f14a93a7678d2f1db91469d843df`

**Account:** teamfanversesports@gmail.com  
**Status:** Active  
**Member Since:** 2025-11-13  
**Last Connection:** 2025-11-29

## Subscription Details

### Football (Soccer)
- **Plan:** Pro
- **Requests Used:** 3,802 / 7,500 per day
- **Limit Per Day:** 7,500 requests
- **Subscription End:** 2025-12-13T19:11:06+00:00
- **Status:** Active ✅

### Other Sports (Free Plans)
All other sports have **Free** plans with:
- **Limit Per Day:** 100 requests
- **Subscription End:** 2026-11-13T00:00:00+00:00
- **Status:** Active ✅

**Available Sports:**
- AFL
- Baseball
- Basketball
- Formula-1
- Handball
- Hockey
- MMA
- NBA
- NFL
- Rugby
- Volleyball

## Configuration

### Environment Variable
Set in `.env` file:
```bash
EXPO_PUBLIC_API_SPORTS_KEY=5fd9f14a93a7678d2f1db91469d843df
```

### Files Using API Key

1. **src/services/apiFootball.js**
   - Uses: `process.env.EXPO_PUBLIC_API_SPORTS_KEY || '5fd9f14a93a7678d2f1db91469d843df'`
   - Header: `x-apisports-key`

2. **src/services/footballApi.js**
   - Hardcoded: `5fd9f14a93a7678d2f1db91469d843df`
   - Header: `x-apisports-key`

3. **src/services/sportsApiService.js**
   - Hardcoded: `5fd9f14a93a7678d2f1db91469d843df`
   - Header: `x-apisports-key`

4. **src/services/apiFootballClient.js**
   - Uses: `process.env.EXPO_PUBLIC_API_SPORTS_KEY`

5. **src/services/apiService.js**
   - Uses: `process.env.EXPO_PUBLIC_API_SPORTS_KEY || '5fd9f14a93a7678d2f1db91469d843df'`

6. **src/services/apiFootballComplete.js**
   - Uses: `process.env.EXPO_PUBLIC_API_SPORTS_KEY || '5fd9f14a93a7678d2f1db91469d843df'`

7. **src/services/sportsApi.js**
   - Uses: `process.env.EXPO_PUBLIC_API_SPORTS_KEY || '5fd9f14a93a7678d2f1db91469d843df'`

## API Endpoints

### Football (v3.football.api-sports.io)
- Base URL: `https://v3.football.api-sports.io`
- Authentication: Header `x-apisports-key: 5fd9f14a93a7678d2f1db91469d843df`
- Rate Limit: 7,500 requests/day (Pro plan)

### Other Sports
- Basketball: `https://v1.basketball.api-sports.io`
- Baseball: `https://v1.baseball.api-sports.io`
- NBA: `https://v1.basketball.api-sports.io`
- NFL: `https://v1.american-football.api-sports.io`
- Rugby: `https://v1.rugby.api-sports.io`
- Hockey: `https://v1.hockey.api-sports.io`
- Handball: `https://v1.handball.api-sports.io`
- Volleyball: `https://v1.volleyball.api-sports.io`
- MMA: `https://v1.mma.api-sports.io`
- Formula 1: `https://v1.formula-1.api-sports.io`
- AFL: `https://v1.afl.api-sports.io`
- Rate Limit: 100 requests/day each (Free plan)

## Usage Recommendations

### Football API (7,500 requests/day)
- **Current Usage:** ~3,802 requests/day
- **Remaining:** ~3,698 requests/day
- **Optimization:**
  - Use Firestore caching for match data
  - Share updates across users (already implemented)
  - Batch requests where possible
  - Cache league/team data

### Other Sports (100 requests/day each)
- **Current Usage:** 0 requests/day
- **Recommendation:** Use sparingly or upgrade if needed

## Rate Limit Management

### Current Implementation
1. **Firestore Sync:** Match updates shared across users
2. **Smart Intervals:** Update frequency based on match status
3. **Error Handling:** Retry with exponential backoff
4. **Caching:** League/team data cached

### Best Practices
- ✅ Cache frequently accessed data
- ✅ Batch multiple requests
- ✅ Use Firestore for real-time sync
- ✅ Monitor request usage
- ✅ Implement request queuing for high-traffic periods

## Dashboard Access
- **URL:** https://dashboard.api-football.com/profile?access
- **Account:** teamfanversesports@gmail.com
- **Reset API Key:** Available in dashboard (red "Reset my API-KEY" button)

## Notes
- API key is currently hardcoded in some files as fallback
- Environment variable should be set for production
- Football subscription expires: 2025-12-13 (renew before then)
- Other sports subscriptions expire: 2026-11-13

