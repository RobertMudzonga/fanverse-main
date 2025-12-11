# API-Football Fixtures Endpoint Implementation

## Overview
The match update service now correctly uses the [API-Football Fixtures endpoints](https://www.api-football.com/documentation-v3#tag/Fixtures) according to the official documentation.

## Endpoints Used

### 1. GET /fixtures?id={fixtureId}
**Purpose**: Fetch specific fixture details by ID

**Usage**:
```javascript
const fixture = await getFixtureById(fixtureId);
```

**Response Structure** (per API documentation):
```javascript
{
  fixture: {
    id: number,
    referee: string,
    timezone: string,
    date: string,
    timestamp: number,
    venue: {
      id: number,
      name: string,
      city: string
    },
    status: {
      long: string,
      short: string,
      elapsed: number
    }
  },
  league: {
    id: number,
    name: string,
    country: string,
    logo: string,
    flag: string,
    season: number,
    round: string
  },
  teams: {
    home: {
      id: number,
      name: string,
      logo: string,
      winner: boolean
    },
    away: {
      id: number,
      name: string,
      logo: string,
      winner: boolean
    }
  },
  goals: {
    home: number,
    away: number
  },
  score: {
    halftime: { home: number, away: number },
    fulltime: { home: number, away: number },
    extratime: { home: number, away: number },
    penalty: { home: number, away: number }
  }
}
```

### 2. GET /fixtures/events?fixture={fixtureId}
**Purpose**: Fetch detailed match events (goals, cards, substitutions, etc.)

**Usage**:
```javascript
const events = await getFixtureEvents(fixtureId);
```

**Response Structure**:
```javascript
[
  {
    time: {
      elapsed: number,
      extra: number
    },
    team: {
      id: number,
      name: string,
      logo: string
    },
    player: {
      id: number,
      name: string
    },
    assist: {
      id: number,
      name: string
    },
    type: string, // "Goal", "Card", "subst"
    detail: string, // "Normal Goal", "Yellow Card", etc.
    comments: string
  }
]
```

## Implementation Details

### Data Extraction

The service now correctly extracts all available data from the API response:

#### Team Information
- `teams.home.name` / `teams.away.name`
- `teams.home.id` / `teams.away.id`
- `teams.home.logo` / `teams.away.logo`

#### Score Information
- `goals.home` / `goals.away` (current score)
- `score.halftime.home` / `score.halftime.away` (half-time score)
- `score.fulltime.home` / `score.fulltime.away` (full-time score)
- `score.extratime.home` / `score.extratime.away` (extra time score)
- `score.penalty.home` / `score.penalty.away` (penalty score)

#### Fixture Status
- `fixture.status.short` (e.g., "1H", "HT", "2H", "FT")
- `fixture.status.long` (e.g., "First Half", "Half Time")
- `fixture.status.elapsed` (minutes elapsed)

#### Venue & Match Details
- `fixture.venue.name` / `fixture.venue.id`
- `fixture.referee`
- `fixture.timezone`
- `fixture.date`

#### League Information
- `league.id` / `league.name`
- `league.country`
- `league.logo` / `league.flag`
- `league.season`
- `league.round`

## Event Detection

### Score Changes
Detects when `goals.home` or `goals.away` changes:
```javascript
{
  type: 'score_change',
  message: 'Team A 2 - 1 Team B',
  homeScore: 2,
  awayScore: 1,
  timestamp: Date
}
```

### Status Changes
Detects when `fixture.status.short` changes:
```javascript
{
  type: 'status_change',
  message: 'Second Half',
  status: '2H',
  statusLong: 'Second Half',
  timestamp: Date
}
```

### Match Events
Detects new events from `/fixtures/events` endpoint:
```javascript
{
  type: 'match_event',
  eventType: 'Goal',
  detail: 'Normal Goal',
  player: 'Player Name',
  team: 'Team Name',
  time: 45,
  timestamp: Date
}
```

## Status Codes

According to API-Football documentation, status codes include:
- `NS` - Not Started
- `1H` - First Half
- `HT` - Half Time
- `2H` - Second Half
- `ET` - Extra Time
- `P` - Penalty In Progress
- `FT` - Match Finished
- `AET` - Match Finished After Extra Time
- `PEN` - Match Finished After Penalty
- `SUSP` - Match Suspended
- `INT` - Match Interrupted
- `ABAN` - Match Abandoned
- `CANC` - Match Cancelled
- `POST` - Match Postponed
- `TBD` - Time To Be Defined
- `LIVE` - Match Live
- `PST` - Match Postponed

## Error Handling

### Retry Logic
- Exponential backoff on errors
- Max 5 retries
- Fallback to longer update intervals on persistent errors

### API Rate Limits
- Respects API rate limits
- Uses Firestore sync to reduce redundant API calls
- Shares updates across all users in chat

## Performance Optimizations

1. **Firestore Sync**: Match info stored in Firestore, shared across users
2. **Smart Intervals**: Update frequency based on match status
   - Live: 15 seconds
   - Upcoming: 30 seconds
   - Finished: 5 minutes
3. **Event Caching**: Only processes new events since last update
4. **Parallel Requests**: Fixture data and events fetched in parallel

## References

- [API-Football Fixtures Documentation](https://www.api-football.com/documentation-v3#tag/Fixtures)
- [API-Football Events Documentation](https://www.api-football.com/documentation-v3#tag/Fixtures/operation/get-fixtures-events)

