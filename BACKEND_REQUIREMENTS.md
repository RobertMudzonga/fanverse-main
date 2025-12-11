# Backend Requirements for Sports App

## Current Architecture

The app currently uses:
- **Firebase Authentication** - For user sign-in/sign-up
- **Firebase Firestore** - For user profiles and chat messages
- **Local Storage (AsyncStorage)** - For favorites and settings
- **API-Sports** - External API for sports data (no backend needed)

## Backend Components Needed

### 1. **Firebase Backend (Already Partially Implemented)**

#### ✅ Currently Working:
- **Firebase Authentication** - User authentication
- **Firestore Database** - User profiles, chat messages
- **Firebase Storage** - Image uploads (if needed)

#### 🔧 Needs Enhancement:
- **Cloud Functions** - For server-side logic
- **Firestore Security Rules** - Data access control
- **Firebase Cloud Messaging (FCM)** - Push notifications

---

### 2. **Push Notification Service**

**Purpose**: Send real-time notifications for:
- Match reminders (15 min before kickoff)
- Live score updates
- League standings changes
- Favorite team updates
- Prediction reminders

**Implementation Options**:

#### Option A: Firebase Cloud Messaging (Recommended)
```javascript
// Backend: Firebase Cloud Functions
exports.sendMatchReminder = functions.firestore
  .document('matches/{matchId}')
  .onUpdate(async (change, context) => {
    // Send push notification to users who favorited this match
    const match = change.after.data();
    const users = await getUsersWithFavoriteMatch(match.id);
    
    await admin.messaging().sendToDevice(
      users.map(u => u.fcmToken),
      {
        notification: {
          title: 'Match Starting Soon',
          body: `${match.homeTeam} vs ${match.awayTeam} starts in 15 minutes`
        }
      }
    );
  });
```

**Required Setup**:
- Firebase Cloud Functions
- FCM server key
- Device token registration endpoint
- Notification scheduling service

#### Option B: Expo Push Notification Service
- Simpler setup for Expo apps
- Requires Expo account
- Limited customization

---

### 3. **User Data Synchronization**

**Current State**: Favorites stored locally only

**Needed**: Sync favorites across devices

**Backend Requirements**:
```javascript
// Firestore Structure
users/{userId}/
  favorites/
    teams: [teamId1, teamId2, ...]
    leagues: [leagueId1, ...]
    players: [playerId1, ...]
    matches: [matchId1, ...]
  settings/
    notifications: {...}
    theme: 'light' | 'dark'
    preferences: {...}
```

**API Endpoints Needed**:
- `POST /api/users/{userId}/favorites` - Add favorite
- `DELETE /api/users/{userId}/favorites/{type}/{id}` - Remove favorite
- `GET /api/users/{userId}/favorites` - Get all favorites
- `POST /api/users/{userId}/settings` - Update settings

---

### 4. **Chat & Messaging Backend**

**Current State**: Using Firestore directly

**Needs Enhancement**:
- **Real-time message delivery** (Firestore listeners work, but can be optimized)
- **Message moderation** (Cloud Functions)
- **File/image uploads** (Firebase Storage)
- **Read receipts** (Firestore updates)
- **Typing indicators** (Firestore presence)

**Firestore Structure**:
```
matchChats/{matchId}/
  messages/
    {messageId}/
      userId: string
      text: string
      timestamp: Timestamp
      type: 'text' | 'image' | 'system'
      
dms/{chatId}/
  participants: [userId1, userId2]
  messages/
    {messageId}/...
```

**Cloud Functions Needed**:
- Message validation
- Spam detection
- Auto-moderation
- Notification triggers

---

### 5. **Blog/Content Management**

**Current State**: Local state management

**Needs**: Backend storage and moderation

**Backend Requirements**:
```javascript
// Firestore Structure
blogPosts/{postId}/
  authorId: string
  title: string
  content: string
  category: string
  imageUrl: string
  likes: number
  comments: number
  createdAt: Timestamp
  published: boolean
  
comments/{commentId}/
  postId: string
  authorId: string
  text: string
  createdAt: Timestamp
```

**API Endpoints**:
- `POST /api/blog/posts` - Create post
- `GET /api/blog/posts` - List posts (with pagination)
- `PUT /api/blog/posts/{id}` - Update post
- `DELETE /api/blog/posts/{id}` - Delete post
- `POST /api/blog/posts/{id}/like` - Like post
- `POST /api/blog/posts/{id}/comments` - Add comment

**Cloud Functions**:
- Content moderation (profanity filter)
- Image processing
- Auto-publish scheduling

---

### 6. **Predictions System**

**Purpose**: Users predict match outcomes

**Backend Requirements**:
```javascript
// Firestore Structure
predictions/{predictionId}/
  userId: string
  matchId: string
  homeScore: number
  awayScore: number
  points: number (calculated after match)
  createdAt: Timestamp
  
leaderboard/
  userId: string
  totalPoints: number
  correctPredictions: number
  rank: number
```

**API Endpoints**:
- `POST /api/predictions` - Submit prediction
- `GET /api/predictions/user/{userId}` - User's predictions
- `GET /api/leaderboard` - Top predictors
- `POST /api/matches/{matchId}/calculate-points` - Calculate scores after match

**Cloud Functions**:
- Auto-calculate points when match ends
- Update leaderboard
- Award badges/achievements

---

### 7. **Analytics & Tracking**

**Purpose**: User behavior, app performance

**Backend Requirements**:
- **Firebase Analytics** (already available)
- Custom event tracking
- Error logging (Firebase Crashlytics)
- Performance monitoring

---

## Recommended Backend Stack

### Primary: Firebase (Recommended)
✅ **Pros**:
- Already integrated
- Real-time database (Firestore)
- Authentication built-in
- Cloud Functions for serverless logic
- Push notifications (FCM)
- Free tier available
- Easy to scale

**Services Needed**:
1. **Firebase Authentication** ✅ (Already set up)
2. **Cloud Firestore** ✅ (Already set up)
3. **Cloud Functions** ⚠️ (Needs setup)
4. **Cloud Messaging (FCM)** ⚠️ (Needs setup)
5. **Cloud Storage** ✅ (Available)
6. **Firebase Analytics** ✅ (Available)

### Alternative: Custom Node.js/Express Backend
**Use if you need**:
- More control over business logic
- Complex data processing
- Integration with multiple services
- Custom API design

**Tech Stack**:
- **Node.js + Express** - API server
- **MongoDB/PostgreSQL** - Database
- **Redis** - Caching & real-time features
- **Socket.io** - WebSocket for real-time chat
- **Bull Queue** - Job scheduling (notifications)
- **AWS S3/Cloudinary** - Image storage

---

## Implementation Priority

### Phase 1: Essential (MVP)
1. ✅ Firebase Authentication (Done)
2. ✅ Firestore for user data (Done)
3. ⚠️ **Push Notifications** (High Priority)
4. ⚠️ **Favorites Sync** (Medium Priority)

### Phase 2: Enhanced Features
5. ⚠️ **Blog Backend** (Medium Priority)
6. ⚠️ **Chat Moderation** (Low Priority)
7. ⚠️ **Predictions System** (Medium Priority)

### Phase 3: Advanced
8. ⚠️ **Analytics Dashboard** (Low Priority)
9. ⚠️ **Admin Panel** (Low Priority)
10. ⚠️ **Content Moderation AI** (Low Priority)

---

## Quick Start: Firebase Cloud Functions

### 1. Install Firebase CLI
```bash
npm install -g firebase-tools
firebase login
```

### 2. Initialize Functions
```bash
cd SportApp1
firebase init functions
```

### 3. Example Function: Send Match Reminder
```javascript
// functions/index.js
const functions = require('firebase-functions');
const admin = require('firebase-admin');
admin.initializeApp();

exports.sendMatchReminder = functions.https.onCall(async (data, context) => {
  const { matchId, minutesBefore } = data;
  
  // Get match details from API-Sports
  // Get users who favorited this match
  // Send push notifications
  
  return { success: true };
});
```

### 4. Deploy
```bash
firebase deploy --only functions
```

---

## Cost Estimation

### Firebase Free Tier (Spark Plan)
- **Authentication**: 50K MAU free
- **Firestore**: 1GB storage, 50K reads/day
- **Cloud Functions**: 2M invocations/month
- **FCM**: Unlimited notifications

### Firebase Paid Tier (Blaze Plan - Pay as you go)
- **Firestore**: $0.06/GB storage, $0.06/100K reads
- **Cloud Functions**: $0.40/million invocations
- **FCM**: Free (included)

**Estimated Monthly Cost** (for 10K active users):
- Firestore: ~$5-10
- Functions: ~$2-5
- **Total: ~$7-15/month**

---

## Next Steps

1. **Set up Firebase Cloud Functions**
   ```bash
   firebase init functions
   ```

2. **Implement Push Notification Service**
   - Register device tokens
   - Create notification scheduler
   - Test with Expo Push Notifications

3. **Sync Favorites to Firestore**
   - Update `favoritesStore.js` to sync with Firestore
   - Add offline support

4. **Set up Firestore Security Rules**
   - Protect user data
   - Control chat access
   - Moderate blog posts

5. **Deploy and Test**
   - Test in development
   - Deploy to production
   - Monitor with Firebase Console

---

## Resources

- [Firebase Documentation](https://firebase.google.com/docs)
- [Cloud Functions Guide](https://firebase.google.com/docs/functions)
- [FCM Setup Guide](https://firebase.google.com/docs/cloud-messaging)
- [Firestore Security Rules](https://firebase.google.com/docs/firestore/security/get-started)
- [Expo Push Notifications](https://docs.expo.dev/push-notifications/overview/)

