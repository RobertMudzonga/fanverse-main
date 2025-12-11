# Fanverse QA Runbook

## Pre-Testing Checklist

- [ ] App builds successfully
- [ ] All dependencies installed
- [ ] Environment variables configured
- [ ] Firebase project connected
- [ ] API-Football key configured

## Test Scenarios

### 1. Cold Start Test
**Objective**: Verify app shows cached data immediately

**Steps**:
1. Clear app data/cache
2. Close app completely
3. Open app
4. Navigate to Home screen

**Expected**:
- Home screen shows skeleton loaders immediately
- Cached data appears within 100ms if available
- Network data loads in background and updates UI
- No blank screens

**Pass Criteria**: ✅ Skeleton shows → Cached data appears → Network data updates

---

### 2. Chat Offline Test
**Objective**: Verify chat works fully offline

**Steps**:
1. Open app with internet connection
2. Navigate to a match chat
3. Wait for messages to load
4. Turn off internet (airplane mode)
5. Send a message
6. Turn internet back on
7. Wait for sync

**Expected**:
- Chat opens instantly with cached messages (even offline)
- Message appears immediately (optimistic UI)
- Message shows as "pending" or similar indicator
- When online, message syncs and gets server ID
- No duplicate messages

**Pass Criteria**: ✅ Offline chat works → Message queues → Syncs on reconnect

---

### 3. Realtime Updates Test
**Objective**: Verify realtime message updates

**Steps**:
1. Open chat on Device A
2. Open same chat on Device B (or web)
3. Send message from Device B
4. Observe Device A

**Expected**:
- Message appears on Device A within 1-2 seconds
- No need to refresh or reload
- Message appears in correct order
- No duplicate messages

**Pass Criteria**: ✅ Message appears in realtime without refresh

---

### 4. API Rate Limiting Test
**Objective**: Verify API rate limit handling

**Steps**:
1. Rapidly navigate between screens that fetch API-Football data
2. Monitor network requests
3. Check for rate limit errors

**Expected**:
- Requests are batched/deduplicated
- Rate limit errors are handled gracefully
- Cached data is shown when rate limited
- Retry with exponential backoff

**Pass Criteria**: ✅ No rate limit errors crash app → Cached data shown → Retry works

---

### 5. Skeleton Loaders Test
**Objective**: Verify no blank screens during loading

**Steps**:
1. Clear cache
2. Navigate to each screen:
   - Home
   - Matches
   - News
   - Predict
   - Chat
3. Observe loading states

**Expected**:
- Skeleton loaders appear immediately
- No blank/white screens
- Smooth transition from skeleton to content
- Loading indicators for network requests

**Pass Criteria**: ✅ All screens show skeletons → No blank screens

---

### 6. Duplicate Keys Test
**Objective**: Verify no duplicate key warnings

**Steps**:
1. Open app
2. Navigate through all screens with lists
3. Check console for warnings
4. Test with:
   - Chat messages
   - Match lists
   - News articles
   - Predictions

**Expected**:
- No "Encountered two children with the same key" warnings
- Lists render correctly
- No duplicate items visible

**Pass Criteria**: ✅ No console warnings → Lists render correctly

---

### 7. Authentication Test
**Objective**: Verify auth persistence

**Steps**:
1. Sign in with Google OAuth
2. Close app completely
3. Reopen app
4. Check if still signed in

**Expected**:
- User remains signed in after app restart
- Session persists across app restarts
- Token refresh works automatically

**Pass Criteria**: ✅ Auth persists → Session maintained

---

### 8. Image Loading Test
**Objective**: Verify image optimization

**Steps**:
1. Navigate to screens with images (news, teams, matches)
2. Observe loading behavior
3. Check network usage

**Expected**:
- Images load progressively
- Placeholders show during load
- Cached images load instantly
- No image loading errors

**Pass Criteria**: ✅ Images load smoothly → Caching works

---

### 9. Error Handling Test
**Objective**: Verify graceful error handling

**Steps**:
1. Turn off internet
2. Navigate through app
3. Try to perform actions
4. Turn internet back on

**Expected**:
- Error messages are user-friendly
- App doesn't crash
- Retry mechanisms work
- Cached data shown when available

**Pass Criteria**: ✅ Errors handled gracefully → No crashes

---

### 10. Performance Test
**Objective**: Verify app performance

**Steps**:
1. Use app normally for 10 minutes
2. Monitor:
   - Memory usage
   - CPU usage
   - Network requests
   - List scrolling smoothness

**Expected**:
- Memory usage stable (no leaks)
- Smooth scrolling (60fps)
- Efficient network usage
- No performance degradation

**Pass Criteria**: ✅ Performance remains stable

---

## Known Issues & Workarounds

### Issue: MMKV not available in Expo Go
**Workaround**: App automatically falls back to AsyncStorage

### Issue: SQLite requires native build
**Workaround**: SQLite initialization is optional, app works without it

### Issue: Sentry may not work in Expo Go
**Workaround**: Sentry only initializes if DSN is provided

---

## Test Results Template

```
Date: ___________
Tester: ___________
Build: ___________

Test 1: Cold Start - [ ] Pass [ ] Fail
Test 2: Chat Offline - [ ] Pass [ ] Fail
Test 3: Realtime Updates - [ ] Pass [ ] Fail
Test 4: Rate Limiting - [ ] Pass [ ] Fail
Test 5: Skeleton Loaders - [ ] Pass [ ] Fail
Test 6: Duplicate Keys - [ ] Pass [ ] Fail
Test 7: Authentication - [ ] Pass [ ] Fail
Test 8: Image Loading - [ ] Pass [ ] Fail
Test 9: Error Handling - [ ] Pass [ ] Fail
Test 10: Performance - [ ] Pass [ ] Fail

Notes:
_______________________________________
_______________________________________
```

---

## Regression Testing

After each release, run all tests above to ensure no regressions.

## Critical Path Tests

For quick smoke testing, run these 3 critical tests:
1. Cold Start Test
2. Chat Offline Test
3. Skeleton Loaders Test

If these pass, the core architecture is working correctly.

