# Legacy Posts Collection Migration Guide

This document outlines the strategy for handling the legacy `Posts` collection and migrating to the new `blogPosts` collection.

## 📋 Current Situation

Your Firestore database has two blog post collections:

1. **`Posts`** (Legacy) - Original collection, may contain existing data
2. **`blogPosts`** (New) - Current collection aligned with your data model

Both collections have identical security rules, but `blogPosts` is the preferred collection going forward.

## 🎯 Migration Strategy

### Phase 1: Dual Support (Current State)

**Duration**: Until migration is complete

**Approach**:
- Both collections are supported in code
- New posts go to `blogPosts`
- Legacy posts remain in `Posts`
- App reads from both collections and merges results

**Code Example**:
```javascript
// src/services/blogService.js

const BLOG_COLLECTION = 'blogPosts'; // Primary collection
const LEGACY_BLOG_COLLECTION = 'Posts'; // Legacy collection

/**
 * Get all blog posts (from both collections)
 */
export const getAllBlogPosts = async () => {
  const [newPosts, legacyPosts] = await Promise.all([
    getDocs(collection(db, BLOG_COLLECTION)),
    getDocs(collection(db, LEGACY_BLOG_COLLECTION)),
  ]);

  const posts = [
    ...newPosts.docs.map(doc => ({ id: doc.id, ...doc.data(), source: 'blogPosts' })),
    ...legacyPosts.docs.map(doc => ({ id: doc.id, ...doc.data(), source: 'Posts' })),
  ];

  // Sort by createdAt
  return posts.sort((a, b) => {
    const aTime = a.createdAt?.toMillis() || 0;
    const bTime = b.createdAt?.toMillis() || 0;
    return bTime - aTime;
  });
};

/**
 * Create new blog post (always use new collection)
 */
export const createBlogPost = async (postData) => {
  const postRef = doc(collection(db, BLOG_COLLECTION));
  await setDoc(postRef, {
    ...postData,
    createdAt: serverTimestamp(),
  });
  return postRef.id;
};
```

---

### Phase 2: Data Migration (One-Time)

**When**: After confirming all new posts use `blogPosts`

**Approach**: Migrate all `Posts` documents to `blogPosts`

#### Option A: Cloud Function (Recommended)

Create `functions/src/migratePosts.ts`:

```typescript
import * as functions from 'firebase-functions';
import * as admin from 'firebase-admin';

/**
 * One-time migration function
 * Migrates all Posts to blogPosts collection
 * 
 * Security: Only callable by admins
 */
export const migratePostsToBlogPosts = functions.https.onCall(async (data, context) => {
  // Verify admin
  if (!context.auth || !context.auth.token.admin) {
    throw new functions.https.HttpsError(
      'permission-denied',
      'Only admins can run migration'
    );
  }

  const db = admin.firestore();
  const batch = db.batch();
  const batchSize = 500; // Firestore batch limit
  let migrated = 0;
  let errors = 0;

  try {
    // Get all Posts
    const postsSnapshot = await db.collection('Posts').get();

    console.log(`Found ${postsSnapshot.size} posts to migrate`);

    // Process in batches
    for (let i = 0; i < postsSnapshot.docs.length; i++) {
      const postDoc = postsSnapshot.docs[i];
      const postData = postDoc.data();

      // Create document in blogPosts with same ID
      const newPostRef = db.collection('blogPosts').doc(postDoc.id);
      batch.set(newPostRef, {
        ...postData,
        migratedFrom: 'Posts',
        migratedAt: admin.firestore.FieldValue.serverTimestamp(),
      });

      // Migrate subcollections (comments, likes)
      if (i % batchSize === 0 && i > 0) {
        await batch.commit();
        console.log(`Migrated ${i} posts...`);
        batch = db.batch();
      }
    }

    // Commit remaining
    if (postsSnapshot.docs.length % batchSize !== 0) {
      await batch.commit();
    }

    // Migrate subcollections
    for (const postDoc of postsSnapshot.docs) {
      await migratePostSubcollections(postDoc.id);
    }

    migrated = postsSnapshot.size;
    console.log(`✅ Migration complete: ${migrated} posts migrated`);

    return {
      success: true,
      migrated,
      errors,
    };
  } catch (error: any) {
    console.error('Migration error:', error);
    throw new functions.https.HttpsError('internal', error.message);
  }
});

/**
 * Migrate subcollections (comments, likes) for a post
 */
async function migratePostSubcollections(postId: string) {
  const db = admin.firestore();

  // Migrate comments
  const commentsSnapshot = await db
    .collection('Posts')
    .doc(postId)
    .collection('comments')
    .get();

  const commentsBatch = db.batch();
  commentsSnapshot.docs.forEach((commentDoc) => {
    const newCommentRef = db
      .collection('blogPosts')
      .doc(postId)
      .collection('comments')
      .doc(commentDoc.id);
    commentsBatch.set(newCommentRef, {
      ...commentDoc.data(),
      migratedFrom: 'Posts',
    });
  });
  await commentsBatch.commit();

  // Migrate likes
  const likesSnapshot = await db
    .collection('Posts')
    .doc(postId)
    .collection('likes')
    .get();

  const likesBatch = db.batch();
  likesSnapshot.docs.forEach((likeDoc) => {
    const newLikeRef = db
      .collection('blogPosts')
      .doc(postId)
      .collection('likes')
      .doc(likeDoc.id);
    likesBatch.set(newLikeRef, {
      ...likeDoc.data(),
      migratedFrom: 'Posts',
    });
  });
  await likesBatch.commit();
}
```

**Deploy and Run**:
```bash
firebase deploy --only functions:migratePostsToBlogPosts

# Call from client or Admin SDK
const migratePosts = httpsCallable(getFunctions(), 'migratePostsToBlogPosts');
await migratePosts();
```

#### Option B: Admin Script

Create `scripts/migratePosts.js`:

```javascript
const admin = require('firebase-admin');
const serviceAccount = require('../path/to/serviceAccountKey.json');

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
});

const db = admin.firestore();

async function migratePosts() {
  try {
    const postsSnapshot = await db.collection('Posts').get();
    console.log(`Found ${postsSnapshot.size} posts to migrate`);

    const batch = db.batch();
    let count = 0;

    for (const postDoc of postsSnapshot.docs) {
      const newPostRef = db.collection('blogPosts').doc(postDoc.id);
      batch.set(newPostRef, {
        ...postDoc.data(),
        migratedFrom: 'Posts',
        migratedAt: admin.firestore.FieldValue.serverTimestamp(),
      });

      count++;
      if (count % 500 === 0) {
        await batch.commit();
        console.log(`Migrated ${count} posts...`);
        batch = db.batch();
      }
    }

    if (count % 500 !== 0) {
      await batch.commit();
    }

    console.log(`✅ Migration complete: ${count} posts migrated`);
  } catch (error) {
    console.error('Migration error:', error);
  }
}

migratePosts();
```

**Run**:
```bash
node scripts/migratePosts.js
```

---

### Phase 3: Update Code (After Migration)

**After confirming migration is complete**:

1. **Update blogService.js**:
```javascript
// Remove legacy collection support
const BLOG_COLLECTION = 'blogPosts'; // Only use this

export const getAllBlogPosts = async () => {
  const snapshot = await getDocs(collection(db, BLOG_COLLECTION));
  return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
};
```

2. **Update Firestore Rules**:
```javascript
// Option 1: Remove Posts rules entirely
// (After confirming no data remains)

// Option 2: Keep Posts rules but mark as deprecated
match /Posts/{postId} {
  // DEPRECATED: Use blogPosts instead
  // This collection is read-only for backward compatibility
  allow read: if isAuthenticated();
  allow write: if false; // Prevent new writes
}
```

3. **Update UI Components**:
- Remove any references to `Posts` collection
- Update queries to only use `blogPosts`

---

### Phase 4: Archive Legacy Collection (Optional)

**After migration and code updates**:

1. **Export legacy data** (backup):
```bash
gcloud firestore export gs://your-bucket/backup/Posts
```

2. **Delete legacy collection** (if desired):
```javascript
// Admin script to delete Posts collection
const deleteCollection = async (collectionPath) => {
  const snapshot = await db.collection(collectionPath).get();
  const batch = db.batch();
  
  snapshot.docs.forEach((doc) => {
    batch.delete(doc.ref);
  });
  
  await batch.commit();
  console.log(`Deleted ${snapshot.size} documents from ${collectionPath}`);
};

await deleteCollection('Posts');
```

---

## 🔍 Verification Steps

### Before Migration

1. **Count documents**:
```javascript
const postsCount = await db.collection('Posts').count().get();
const blogPostsCount = await db.collection('blogPosts').count().get();
console.log(`Posts: ${postsCount.data().count}, blogPosts: ${blogPostsCount.data().count}`);
```

2. **Check for duplicates**:
```javascript
// Find posts that exist in both collections
const postsSnapshot = await db.collection('Posts').get();
const blogPostsSnapshot = await db.collection('blogPosts').get();

const postsIds = new Set(postsSnapshot.docs.map(d => d.id));
const blogPostsIds = new Set(blogPostsSnapshot.docs.map(d => d.id));

const duplicates = [...postsIds].filter(id => blogPostsIds.has(id));
console.log(`Duplicate IDs: ${duplicates.length}`);
```

### After Migration

1. **Verify all posts migrated**:
```javascript
const postsCount = await db.collection('Posts').count().get();
const blogPostsCount = await db.collection('blogPosts').count().get();

console.log(`Posts (legacy): ${postsCount.data().count}`);
console.log(`blogPosts (new): ${blogPostsCount.data().count}`);

// Should match (or blogPosts should have more if new posts were created)
```

2. **Test app functionality**:
- Create new post → Should go to `blogPosts`
- Read posts → Should show all posts
- Update post → Should work correctly
- Delete post → Should work correctly

---

## ⚠️ Considerations

### 1. **Data Consistency**

- Ensure `authorId` field exists in both collections
- Handle different field names if any (e.g., `authorUid` vs `authorId`)
- Preserve timestamps (`createdAt`, `updatedAt`)

### 2. **Subcollections**

- Migrate `comments` subcollection
- Migrate `likes` subcollection
- Preserve document IDs for consistency

### 3. **References**

- Update any code that references `Posts` collection
- Update any hardcoded collection paths
- Check for Firestore queries using `Posts`

### 4. **Rollback Plan**

- Keep `Posts` collection rules active during migration
- Don't delete `Posts` until migration is verified
- Have a rollback script ready

### 5. **User Impact**

- Migration should be transparent to users
- No downtime required
- Posts remain accessible during migration

---

## 📊 Migration Checklist

- [ ] **Phase 1**: Implement dual support in code
- [ ] **Phase 1**: Test reading from both collections
- [ ] **Phase 1**: Verify new posts go to `blogPosts`
- [ ] **Phase 2**: Create migration script/function
- [ ] **Phase 2**: Test migration on staging/dev
- [ ] **Phase 2**: Backup `Posts` collection
- [ ] **Phase 2**: Run migration on production
- [ ] **Phase 2**: Verify all posts migrated
- [ ] **Phase 3**: Update code to use only `blogPosts`
- [ ] **Phase 3**: Update Firestore rules
- [ ] **Phase 3**: Test all blog functionality
- [ ] **Phase 4**: Archive/delete `Posts` collection (optional)

---

## 🚀 Quick Start

**For immediate migration**:

1. **Run migration script**:
```bash
node scripts/migratePosts.js
```

2. **Verify migration**:
```bash
# Check document counts match
```

3. **Update code**:
- Remove `Posts` collection references
- Use only `blogPosts`

4. **Update rules** (optional):
- Mark `Posts` as read-only
- Or remove `Posts` rules entirely

---

*Last Updated: 2025-01-26*

