# Storage Locations - Chats and Users

This document provides comprehensive information about where chats and user data are stored in the Fanverse Sports app.

## 🔥 Firebase Firestore Collections

### Chat Storage

#### 1. Match Chats
**Collection Path**: `matchChats/{chatId}`

**Chat ID Format**: `match_{fixtureId}` (e.g., `match_12345`)

**Document Structure**:
```javascript
{
  id: "match_12345",
  type: "match",
  fixtureId: "12345",
  matchName: "Team A vs Team B",
  homeTeam: "Team A",
  awayTeam: "Team B",
  homeTeamLogo: "https://...",
  awayTeamLogo: "https://...",
  leagueName: "Premier League",
  leagueId: "39",
  status: "NS" | "1H" | "HT" | "2H" | "FT",
  createdAt: Timestamp,
  lastMessageAt: Timestamp | null,
  lastMessage: string | null,
  participantCount: number,
  kickOffTime: Timestamp
}
```

**Subcollections**:
- `matchChats/{chatId}/messages/{messageId}` - Chat messages
- `matchChats/{chatId}/participants/{userId}` - Chat participants and preferences

**Message Document Structure**:
```javascript
{
  id: "messageId",
  userId: "user123",
  userName: "John Doe",
  avatar: "https://...",
  content: "Message text",
  type: "text" | "image" | "audio" | "system",
  createdAt: Timestamp,
  status: "sent" | "delivered" | "read"
}
```

**Participant Document Structure**:
```javascript
{
  userId: "user123",
  joinedAt: Timestamp,
  muteBot: boolean,
  frequencyLow: boolean,
  notifyGoals: boolean,
  notifyCards: boolean,
  notifySubs: boolean,
  notifyStatus: boolean
}
```

**Service Files**:
- `src/services/chatService.js` - Main chat service
- `src/services/chatAdapter.js` - Chat adapter with offline support

**Key Functions**:
- `getOrCreateMatchChat(fixtureId, matchInfo)` - Creates/gets match chat
- `joinMatchChat(userId, chatId)` - Adds user as participant
- `updateParticipantSettings(chatId, userId, settings)` - Updates preferences
- `getUserMatchChats(userId)` - Gets all user's match chats

---

#### 2. Direct Messages (DMs)
**Collection Path**: `dms/{dmId}`

**DM ID Format**: `dm_{smallerUserId}_{largerUserId}` (sorted IDs)

**Document Structure**:
```javascript
{
  id: "dm_user1_user2",
  type: "dm",
  participants: ["user1", "user2"],
  participantInfo: {
    "user1": {
      name: "John Doe",
      avatar: "https://..."
    },
    "user2": {
      name: "Jane Smith",
      avatar: "https://..."
    }
  },
  createdAt: Timestamp,
  lastMessageAt: Timestamp | null,
  lastMessage: string | null
}
```

**Subcollections**:
- `dms/{dmId}/messages/{messageId}` - DM messages (same structure as match chat messages)

**Service Files**:
- `src/services/chatService.js`

**Key Functions**:
- `getOrCreateDM(userId1, userId2, user1Info, user2Info)` - Creates/gets DM thread
- `getUserDMs(userId)` - Gets all user's DMs

---

### User Storage

#### 1. User Profiles
**Collection Path**: `users/{userId}`

**Document Structure** (inferred from code usage):
```javascript
{
  uid: "user123",
  email: "user@example.com",
  displayName: "John Doe",
  username: "johndoe",
  avatar: "https://...",
  photoURL: "https://...",
  createdAt: Timestamp,
  // Additional fields may include:
  // - favoriteTeams: []
  // - favoriteLeagues: []
  // - preferences: {}
}
```

**Service Files**:
- `src/services/authService.js` - Authentication and user management
- `src/context/AuthContext.js` - Auth context provider

**Key Functions**:
- `signUpWithEmail(email, password, username)` - Creates user account
- `getCurrentUser()` - Gets current authenticated user

**Note**: User profiles are created automatically during sign-up via Firebase Authentication.

---

#### 2. User Predictions
**Collection Path**: `predictions/{predictionId}`

**Document Structure**:
```javascript
{
  id: "predictionId",
  userId: "user123",
  matchId: "12345",
  homeScore: 2,
  awayScore: 1,
  points: 0, // Calculated after match
  isCorrect: false,
  calculated: false,
  matchInfo: {
    homeTeam: "Team A",
    awayTeam: "Team B",
    leagueName: "Premier League",
    fixtureDate: Timestamp
  },
  createdAt: Timestamp,
  updatedAt: Timestamp
}
```

**Service Files**:
- `src/services/predictionService.js`

---

#### 3. Leaderboard
**Collection Path**: `leaderboard/{userId}`

**Document Structure**:
```javascript
{
  userId: "user123",
  name: "John Doe",
  avatar: "https://...",
  totalPoints: 150,
  correctPredictions: 12,
  totalPredictions: 20,
  updatedAt: Timestamp
}
```

**Service Files**:
- `src/services/predictionService.js`

---

#### 4. User Notifications
**Collection Path**: `notifications/{notificationId}`

**Document Structure**:
```javascript
{
  id: "notificationId",
  userId: "user123",
  type: "general" | "match_reminder" | "score_update" | "prediction_result",
  title: "Notification Title",
  message: "Notification message",
  read: false,
  readAt: Timestamp | null,
  data: {}, // Additional data
  createdAt: Timestamp
}
```

**Service Files**:
- `src/services/notificationService.js`

---

## 💾 Local Storage (MMKV/AsyncStorage)

### Storage Keys

**Cache Keys** (defined in `src/lib/mmkvStorage.js`):
```javascript
CACHE_KEYS = {
  MATCHES: 'cached_matches',
  LIVE_MATCHES: 'cached_live_matches',
  UPCOMING_MATCHES: 'cached_upcoming_matches',
  NEWS: 'cached_news',
  PREDICTIONS: 'cached_predictions',
  CHAT_MESSAGES: 'cached_chat_messages',
  USER_PREFERENCES: 'user_preferences',
  THEME: 'theme_preference'
}
```

### Chat-Specific Local Storage

**Pending Messages** (per chat):
- Key Format: `pending_writes_{chatId}`
- Storage: MMKV/AsyncStorage
- Structure: Array of message objects with `optimisticId`

**Local Chat Messages**:
- Key Format: `cached_chat_messages_{chatId}`
- Storage: MMKV/AsyncStorage
- Structure: Array of message objects

**Service Files**:
- `src/services/chatAdapter.js` - Handles local message caching
- `src/lib/mmkvStorage.js` - Storage utilities

**Key Functions** (in `chatAdapter.js`):
- `getLocalMessagesAsync(limit)` - Gets cached messages
- `setLocalMessages(messages)` - Caches messages
- `mergeLocalMessages(newMessages)` - Merges new messages
- `getPendingWrites()` - Gets pending offline messages
- `addPendingWrite(message)` - Queues message for sync
- `syncPendingMessages()` - Syncs pending messages when online

---

## 🗄️ SQLite Database (Native Only)

**Database Name**: `fanverse.db`

**Table**: `chat_messages`

**Schema**:
```sql
CREATE TABLE IF NOT EXISTS chat_messages (
  id TEXT PRIMARY KEY NOT NULL,
  chatId TEXT NOT NULL,
  userId TEXT NOT NULL,
  userName TEXT,
  avatar TEXT,
  content TEXT,
  type TEXT,
  createdAt INTEGER,
  status TEXT DEFAULT 'sent'
);

CREATE INDEX IF NOT EXISTS idx_chat_messages_chatId_createdAt 
ON chat_messages (chatId, createdAt DESC);
```

**Service Files**:
- `src/providers/LocalDBProvider.js` - SQLite initialization
- `src/services/chatAdapter.js` - Uses SQLite for structured storage

**Note**: SQLite is only available on native platforms (iOS/Android), not on web.

---

## 📍 Firebase Configuration

**Config File**: `src/config/_firebaseConfig.js`

**Firebase Project**: `fanverse-27944` (from `.firebaserc`)

**Collections Used**:
1. `matchChats` - Match chat threads
2. `dms` - Direct message threads
3. `users` - User profiles
4. `predictions` - User predictions
5. `leaderboard` - Prediction leaderboard
6. `notifications` - User notifications
7. `blogPosts` - Blog posts
8. `newsComments` - News article comments
9. `apiCache` - API response cache

---

## 🔍 Query Patterns

### Getting User's Chats
```javascript
// Match chats
const matchChats = await getUserMatchChats(userId);
// Queries: matchChats collection, checks participants subcollection

// DMs
const dms = await getUserDMs(userId);
// Queries: dms collection with where('participants', 'array-contains', userId)
```

### Getting Chat Messages
```javascript
// Via chatAdapter (recommended)
const adapter = new ChatAdapter(chatId, 'match');
const messages = await adapter.getLocalMessagesAsync(50); // Local first
adapter.listenRemoteMessages((messages) => { /* real-time */ });

// Direct Firestore query
const messagesRef = collection(db, `matchChats/${chatId}/messages`);
const q = query(messagesRef, orderBy('createdAt', 'desc'), limit(50));
```

### Getting User Data
```javascript
// Current user (from Auth)
const { user } = useAuth(); // Returns Firebase Auth user

// User profile from Firestore
const userRef = doc(db, 'users', userId);
const userSnap = await getDoc(userRef);
```

---

## 🗂️ File Locations

### Chat Services
- `src/services/chatService.js` - Main chat service (Firestore operations)
- `src/services/chatAdapter.js` - Chat adapter (offline-first, local + remote)
- `src/services/chatServiceEnhanced.js` - Enhanced chat features (reactions, typing, etc.)

### User Services
- `src/services/authService.js` - Authentication and user management
- `src/context/AuthContext.js` - Auth context (provides user state)

### Storage Utilities
- `src/lib/mmkvStorage.js` - MMKV/AsyncStorage wrapper
- `src/services/localCache.js` - Generic caching service
- `src/providers/LocalDBProvider.js` - SQLite provider

### Firebase Config
- `src/config/_firebaseConfig.js` - Firebase initialization
- `.firebaserc` - Firebase project configuration

---

## 📊 Data Flow

### Sending a Message
1. **Optimistic UI**: Message added to local state immediately
2. **Local Storage**: Message saved to MMKV/AsyncStorage with `optimisticId`
3. **Firestore**: Message sent to `matchChats/{chatId}/messages/{messageId}`
4. **Sync**: If offline, message queued in `pending_writes_{chatId}`
5. **Update**: Chat's `lastMessage` and `lastMessageAt` updated

### Loading Messages
1. **Local First**: Load from MMKV/AsyncStorage (instant UI)
2. **Remote Sync**: Subscribe to Firestore real-time updates
3. **Merge**: Merge remote messages with local cache
4. **Deduplication**: Remove duplicates based on message ID

### User Authentication
1. **Sign Up/In**: Firebase Authentication creates user
2. **Profile Creation**: User document created in `users/{userId}` (if needed)
3. **Session Persistence**: Firebase Auth handles session automatically
4. **Context**: `AuthContext` provides user state to app

---

## 🔐 Security Rules (Firestore)

**Recommended Rules** (should be in `firestore.rules`):
```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Users can read/write their own profile
    match /users/{userId} {
      allow read: if request.auth != null;
      allow write: if request.auth != null && request.auth.uid == userId;
    }
    
    // Match chats - anyone authenticated can read/write
    match /matchChats/{chatId} {
      allow read, write: if request.auth != null;
      match /messages/{messageId} {
        allow read, write: if request.auth != null;
      }
      match /participants/{userId} {
        allow read: if request.auth != null;
        allow write: if request.auth != null && request.auth.uid == userId;
      }
    }
    
    // DMs - only participants can read/write
    match /dms/{dmId} {
      allow read, write: if request.auth != null && 
        request.auth.uid in resource.data.participants;
      match /messages/{messageId} {
        allow read, write: if request.auth != null && 
          request.auth.uid in get(/databases/$(database)/documents/dms/$(dmId)).data.participants;
      }
    }
    
    // Predictions - users can read/write their own
    match /predictions/{predictionId} {
      allow read: if request.auth != null;
      allow write: if request.auth != null && 
        request.auth.uid == resource.data.userId;
    }
  }
}
```

---

## 📝 Summary

### Chat Storage Locations:
1. **Firestore**: `matchChats/{chatId}/messages/{messageId}` and `dms/{dmId}/messages/{messageId}`
2. **MMKV/AsyncStorage**: `cached_chat_messages_{chatId}` and `pending_writes_{chatId}`
3. **SQLite**: `chat_messages` table (native only)

### User Storage Locations:
1. **Firebase Auth**: User authentication data
2. **Firestore**: `users/{userId}` - User profiles
3. **MMKV/AsyncStorage**: `user_preferences` - User preferences and settings
4. **Firestore**: `predictions/{predictionId}` - User predictions
5. **Firestore**: `leaderboard/{userId}` - Leaderboard entries
6. **Firestore**: `notifications/{notificationId}` - User notifications

### Key Service Files:
- `src/services/chatService.js` - Firestore chat operations
- `src/services/chatAdapter.js` - Offline-first chat with local caching
- `src/services/authService.js` - User authentication
- `src/lib/mmkvStorage.js` - Local storage utilities
- `src/providers/LocalDBProvider.js` - SQLite database provider

---

*Last Updated: 2025-01-26*

