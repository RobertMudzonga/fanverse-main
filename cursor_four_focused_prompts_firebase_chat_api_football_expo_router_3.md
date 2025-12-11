# Cursor Focused Prompts — Four Variants

This document contains four ready-to-paste Cursor prompts, each targeted at a single major area you requested. Pick any and paste into Cursor to run. Each prompt assumes Cursor already has access to the Fanvers project and the logs you shared.

---

## 1) 🔹 **Firebase-Focused Prompt**

You are the Firebase specialist for the Fanvers React Native app. Your job is to identify, fix, and harden every Firebase-related part of the app (Auth, Firestore, Realtime, Storage, Messaging). Apply changes directly to the codebase and provide clear commit messages.

### Scope & Goals
- Enable fast, resilient offline support for Firestore and Realtime Database.
- Make chats fully realtime and reliable under flaky networks.
- Fix `Failed to get document because the client is offline` and other offline errors.
- Harden auth flows (Google OAuth, token refresh, session persistence).
- Optimize Storage usage for images and media.
- Reduce Firestore reads/writes and save costs.
- Provide migration steps to modular Firebase SDK where needed.

### Tasks (Actionable)
1. Upgrade to the latest recommended modular Firebase SDK and refactor existing imports.
2. Enable Firestore persistence with appropriate tab manager and persistent cache strategies. Add fallback for Expo environments.
3. Replace any `getDoc` reads for chat with `onSnapshot` listeners and controlled `unsubscribe` logic.
4. Implement offline write queue: writes are queued locally (MMKV/SQLite) and flushed when online; retries with exponential backoff.
5. Add batched writes where appropriate. Use transactions for counters and critical updates.
6. Detect and handle permission denied / unauthenticated errors gracefully; show user-friendly UI and automatically attempt re-authentication where appropriate.
7. For Storage: add resumable uploads, client-side image compression, and CDN-friendly pathing.
8. Add robust logging for Firebase errors and a debug mode toggle.
9. Provide migration notes and a test plan (manual steps + unit/integration tests) to validate offline + realtime behavior.

---

## 2) 🔹 **Chat Architecture Refactor Prompt**

You are the chat architect. Refactor the chat system to be realtime-first, offline-capable, and performant for both one-on-one and match group chats.

### Scope & Goals
- Make chats load instantly from local DB (MMKV/SQLite) and hydrate/reconcile with server.
- Ensure no duplicate message keys and fix unique-id assignment.
- Implement pagination, efficient list rendering (FlashList), and message deduplication.
- Reduce battery and network usage by using efficient listeners and conditional polling.

### Tasks (Actionable)
1. Create a chat adapter layer that abstracts data source (local DB vs Firestore). Implement methods: `getLocalMessages`, `listenRemoteMessages`, `sendMessage`, `syncPendingMessages`, `deleteMessage`.
2. Use MMKV for fast key-value caching of recent messages and SQLite for full chat history. Provide migration/seed procedure.
3. On screen mount: read local messages → render immediately → subscribe to remote onSnapshot → apply diffs/merges (idempotent). Use vector clocks or timestamps + senderId to dedupe.
4. Implement optimistic UI for sending messages; store pending state and retry queue. Use exponential backoff for failed sends.
5. Key generation rules: use server-assigned ids when acknowledged; else use `local-{uuidv4()}` and swap on ack.
6. Use FlashList/RecyclerListView for message lists and add `inverted` property for chat UX. Ensure keyExtractor uses stable ids.
7. Reduce listeners: use single listener per chat room; multiplex updates on the client side for multiple open chats.
8. Add tests to simulate offline, reconnect, duplicate delivery and message ordering.

---

## 3) 🔹 **API-Football Maximization Prompt**

You are the API-Football integration expert. Integrate and optimize use of the API-Football v3 endpoints so the app shows authoritative, fast, and cached sports data.

### Scope & Goals
- Use the most relevant endpoints (fixtures, livescores, players, teams, standings, odds, predictions) efficiently.
- Use TanStack Query for caching, deduping, and background refresh.
- Implement pagination and rate-limit protections.

### Tasks (Actionable)
1. Map endpoints to app features: home cards (live + upcoming), match detail (lineups, stats), predictions, odds, team pages, standings.
2. Create a centralized `apiFootballClient` using `axios` with interceptors for rate-limit handling, retries, and caching headers.
3. Integrate TanStack Query with a shared `QueryClient`. Use `useQuery` and `useInfiniteQuery` as appropriate. Store expensive responses in MMKV for instant hydration.
4. Implement background refresh: stale-while-revalidate strategy with short TTL for live data, longer for static info (team profiles).
5. Implement server-side or client-side batching for players and fixtures requests where API supports it.
6. Show partial cached results immediately and update when new data arrives. Always present skeleton UIs until data is hydrated.
7. Handle edge cases: missing data, 429 responses, and API key rotation errors. Provide graceful fallbacks and user messages.
8. Add E2E tests for fixture pagination, live updates, and rate-limit scenarios.

---

## 4) 🔹 **Expo Router 3 Best Practices & Migration Prompt**

You are the Expo Router 3 migration and optimization specialist. Ensure the app uses Expo Router 3 features correctly and doesn't block renders or cause navigation errors.

### Scope & Goals
- Ensure tab layout and nested navigators are correctly implemented to avoid blank screens.
- Fix `_layout.tsx` and tabs that throw errors during initial render.
- Optimize route-based code-splitting and lazy-loading.

### Tasks (Actionable)
1. Audit router usage: `Stack`, `Tabs`, `Slot`, `Link`, and dynamic routes. Fix improper usage contributing to blank screens.
2. Ensure all layout files export proper default layouts and that `Tabs` screenOptions are safe (no direct theme access that causes render before provider mounts).
3. Convert heavy screens to dynamic imports and use `lazy` loading with placeholders.
4. Review `AppEntry` and `RootLayout` for provider order (Theme, Auth, QueryClient); make sure providers wrap the router before any screen renders.
5. Fix issues where components rely on `useAuth` or `useTheme` in layout-level screenOptions — move such hooks inside components or use stable defaults until providers mount.
6. Add error boundaries to route-level components to catch and recover from render-time exceptions.
7. Provide migration checklist and automated codemods where helpful.

---

### Final instruction for Cursor
Run the chosen prompt, apply changes, and produce clear commit messages and a short migration/test plan. Provide diffs and a list of modified files after completion.

