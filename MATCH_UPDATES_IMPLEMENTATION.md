# Regular Match Updates in Chat - Implementation

## Overview
The chat screens now have enhanced regular updates for match details, providing real-time score updates, event detection, and synchronized updates across all users in a chat.

## Features Implemented

### 1. **Intelligent Update Intervals**
- **Live Matches**: Updates every **15 seconds** for active matches
- **Upcoming Matches**: Updates every **30 seconds** (to catch when match starts)
- **Finished Matches**: Updates every **5 minutes** (for potential corrections)

### 2. **Real-time Synchronization**
- Match info is stored in Firestore (`matchChats/{chatId}/matchInfo`)
- All users in the chat see updates simultaneously
- Reduces API calls by sharing updates across users

### 3. **Event Detection**
- **Score Changes**: Detects when goals are scored
- **Status Changes**: Detects match status transitions (1H, HT, 2H, FT, etc.)
- **Event Logging**: Logs all events for potential system messages

### 4. **Match Update Manager**
A dedicated service class (`MatchUpdateManager`) handles:
- Automatic scheduling based on match status
- Firestore synchronization
- Event detection and callbacks
- Cleanup on component unmount

## Implementation Details

### Files Created/Modified

#### 1. `src/services/matchUpdateService.js` (NEW)
Contains:
- `MatchUpdateManager` class - Main update manager
- `fetchMatchDetailsWithEvents()` - Fetches match data and detects events
- `updateMatchInfoInFirestore()` - Syncs match info to Firestore
- `subscribeToMatchInfo()` - Real-time Firestore listener

#### 2. `app/(tabs)/MatchChatScreen.js` (MODIFIED)
- Replaced simple interval polling with `MatchUpdateManager`
- Added real-time Firestore sync
- Enhanced match info state management

## How It Works

### Update Flow

1. **Initial Load**
   - Match info fetched immediately
   - Stored in Firestore for sync
   - Update interval scheduled based on match status

2. **Regular Updates**
   - API called at scheduled intervals
   - Match info compared with previous state
   - Events detected (score changes, status changes)
   - Updates synced to Firestore
   - UI updated via callback

3. **Real-time Sync**
   - Firestore listener watches for updates
   - When one user's update syncs, all users see it
   - Reduces redundant API calls

4. **Event Handling**
   - Score changes trigger events
   - Status changes trigger events
   - Events can be used for system messages or notifications

### Update Intervals

```javascript
// Live match (1H, 2H, HT, ET, P, LIVE, BT)
interval = 15000; // 15 seconds

// Upcoming match (NS, TBD, PST)
interval = 30000; // 30 seconds

// Finished match (FT, AET, PEN, CANC, POST)
interval = 300000; // 5 minutes
```

## Match Info Structure

```javascript
{
  homeTeam: string,
  awayTeam: string,
  homeLogo: string,
  awayLogo: string,
  homeScore: number,
  awayScore: number,
  status: string, // 'NS', '1H', 'HT', '2H', 'FT', etc.
  time: number, // Elapsed time in minutes
  venue: string,
  referee: string,
  round: string,
  leagueName: string,
  leagueId: number,
  fixtureId: string,
  timestamp: Date,
}
```

## Event Types

### Score Change Event
```javascript
{
  type: 'score_change',
  message: 'Team A 2 - 1 Team B',
  timestamp: Date
}
```

### Status Change Event
```javascript
{
  type: 'status_change',
  message: 'Second half started',
  timestamp: Date
}
```

## Benefits

1. **Reduced API Calls**: Firestore sync means one user's update benefits all users
2. **Faster Updates**: Live matches update every 15 seconds
3. **Event Detection**: Automatic detection of important match events
4. **Real-time Sync**: All users see updates simultaneously
5. **Efficient**: Updates only when needed (less frequent for finished matches)

## Future Enhancements

Potential improvements:
1. **System Messages**: Automatically post score changes as system messages
2. **Push Notifications**: Notify users of important events
3. **Visual Indicators**: Highlight score changes with animations
4. **Match Events API**: Fetch detailed events (goals, cards, substitutions)
5. **Caching**: Cache match info to reduce API calls further

## Testing

To test the implementation:

1. **Open a match chat** for a live match
2. **Wait 15 seconds** - score should update automatically
3. **Open same chat in another device/browser** - should sync updates
4. **Check console** - should see match events logged
5. **Check Firestore** - `matchChats/{chatId}/matchInfo` should update

## Notes

- Updates are automatic and require no user action
- Firestore sync ensures all users see the same match info
- Event detection helps identify important match moments
- Update intervals adjust automatically based on match status
- Cleanup is handled automatically on component unmount

