# League Filter Implementation

## Overview
The app now filters matches and leagues to show only:
- **Major European Leagues** (Premier League, La Liga, Serie A, Bundesliga, Ligue 1, etc.)
- **Saudi Pro League**
- **South African League** (Premier Soccer League)
- **Zimbabwean League** (when available)
- **AFCON** (Africa Cup of Nations)
- **UEFA Competitions** (Champions League, Europa League, Conference League)
- **International Matches** (World Cup, Euros, Copa America, Nations League, etc.)

## Implementation Details

### 1. League Filter Configuration
**File:** `src/constants/leagueFilter.js`

This file contains:
- Lists of allowed league IDs organized by category
- Helper functions to check if a league is allowed
- `filterAllowedLeagues()` function to filter league arrays

### 2. Updated Services

#### `src/services/sportsApiService.js`
- `fetchLeagues()` now filters results for football
- Only returns allowed leagues

#### `src/services/footballApi.js`
- `fetchLeagues()` now filters results for football
- Only returns allowed leagues

#### `src/services/apiFootball.js`
- `getLeagues()` now filters results when fetching all leagues
- Preserves behavior when searching for specific leagues

### 3. Updated Screens

#### `app/(tabs)/MatchesScreen.js`
- Automatically uses filtered leagues from `fetchLeagues()`
- Only shows matches from allowed leagues

#### `app/(tabs)/LeaguesScreen.js`
- Filters leagues using `filterAllowedLeagues()`
- Only displays allowed leagues in the list

## League IDs Included

### Major European Leagues
- **39** - Premier League (England)
- **140** - La Liga (Spain)
- **135** - Serie A (Italy)
- **78** - Bundesliga (Germany)
- **61** - Ligue 1 (France)
- **88** - Eredivisie (Netherlands)
- **203** - Super Lig (Turkey)
- **94** - Primeira Liga (Portugal)
- **144** - Jupiler Pro League (Belgium)
- **179** - Premiership (Scotland)
- And more...

### Saudi Pro League
- **307** - Saudi Professional League

### South African League
- **384** - Premier Soccer League (South Africa)

### AFCON
- **5** - Africa Cup of Nations

### UEFA Competitions
- **2** - UEFA Champions League
- **3** - UEFA Europa League
- **848** - UEFA Europa Conference League

### International Matches
- **1** - World Cup
- **5** - Africa Cup of Nations
- **10** - Copa America
- **12** - European Championship
- **15** - CONCACAF Gold Cup
- **16** - Asian Cup
- **19** - UEFA Nations League
- And more...

## How It Works

1. **League Fetching**: When leagues are fetched from the API, they're automatically filtered
2. **Match Fetching**: Matches are only fetched for allowed leagues
3. **Fallback**: If league ID is not available, the filter checks league name and country
4. **Performance**: Filtering happens server-side where possible, client-side as fallback

## Customization

To add or remove leagues, edit `src/constants/leagueFilter.js`:

```javascript
// Add a league ID to the appropriate array
export const MAJOR_EUROPEAN_LEAGUES = [
  39,   // Premier League
  // Add more IDs here
];
```

## Notes

- Filtering only applies to **football** - other sports are not filtered
- The filter uses both league ID and name/country matching for reliability
- If a league ID changes in the API, the name-based fallback will catch it
- Zimbabwe league IDs may need to be updated when available

## Testing

1. Navigate to **Matches** tab - should only show matches from allowed leagues
2. Navigate to **Leagues** tab - should only show allowed leagues
3. Search for a league - should only return allowed leagues
4. Check console - no errors should appear

