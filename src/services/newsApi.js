// src/services/newsApi.js
import axios from 'axios';
import { getDocs, collection, query, where, orderBy, addDoc, serverTimestamp } from 'firebase/firestore';

// Your API Key from NewsAPI.org
const NEWS_API_KEY = process.env.EXPO_PUBLIC_NEWS_API_KEY || 'ff2ba6dc3ff94304bee19dbd712be969';

const BASE_URL = 'https://newsapi.org/v2';

/**
 * Fetch sports news from multiple sources and countries
 */
export const fetchNewsFromApi = async (options = {}) => {
  const {
    limit = 20,
    category = 'sports',
    countries = ['us', 'gb', 'au', 'ca'], // Multiple countries for more coverage
  } = options;

  const allArticles = [];
  const seenUrls = new Set();
  let rateLimitCount = 0;

  // Fetch from multiple countries in parallel
  const countryPromises = countries.map(async (country) => {
    try {
      const response = await axios.get(`${BASE_URL}/top-headlines`, {
        params: {
          category,
          country,
          apiKey: NEWS_API_KEY,
          pageSize: 10, // Get 10 per country
        },
        timeout: 10000, // 10 second timeout
      });

      if (response.data.status === 'ok' && Array.isArray(response.data.articles)) {
        return response.data.articles.filter(article => {
          // Filter out duplicates and invalid articles
          if (!article.url || !article.title) return false;
          if (seenUrls.has(article.url)) return false;
          if (article.title === '[Removed]') return false;
          seenUrls.add(article.url);
          return true;
        });
      }
      return [];
    } catch (error) {
      // Handle rate limit errors (429) - track them
      if (error.response?.status === 429) {
        rateLimitCount++;
        // Rate limit exceeded - silently skip this country
        return [];
      }
      // Only log non-rate-limit errors
      if (error.response?.status !== 429) {
        console.warn(`Error fetching news from ${country}:`, error.message);
      }
      return [];
    }
  });

  // Wait for all requests and combine results
  const results = await Promise.all(countryPromises);
  results.forEach(articles => {
    allArticles.push(...articles);
  });

  // If all countries hit rate limits, try fallback to "everything" endpoint
  if (allArticles.length === 0 && rateLimitCount === countries.length) {
    try {
      console.log('All top-headlines requests hit rate limit, trying everything endpoint as fallback...');
      const response = await axios.get(`${BASE_URL}/everything`, {
        params: {
          q: 'sports OR football OR soccer',
          language: 'en',
          sortBy: 'publishedAt',
          apiKey: NEWS_API_KEY,
          pageSize: limit,
        },
        timeout: 10000,
      });

      if (response.data.status === 'ok' && Array.isArray(response.data.articles)) {
        const fallbackArticles = response.data.articles.filter(article => {
          if (!article.url || !article.title) return false;
          if (article.title === '[Removed]') return false;
          return true;
        });
        allArticles.push(...fallbackArticles);
      }
    } catch (fallbackError) {
      // If fallback also fails, log it but don't throw
      if (fallbackError.response?.status !== 429) {
        console.warn('Fallback news fetch also failed:', fallbackError.message);
      }
    }
  }

  // Sort by published date (newest first) and limit
  const sortedArticles = allArticles
    .sort((a, b) => {
      const dateA = new Date(a.publishedAt || 0);
      const dateB = new Date(b.publishedAt || 0);
      return dateB - dateA;
    })
    .slice(0, limit);

  return sortedArticles;
};

/**
 * Search for sports news by query
 */
export const searchNews = async (query, options = {}) => {
  const {
    limit = 20,
    sortBy = 'publishedAt',
  } = options;

  try {
    const response = await axios.get(`${BASE_URL}/everything`, {
      params: {
        q: `${query} AND (sports OR football OR soccer OR basketball OR tennis OR cricket)`,
        language: 'en',
        sortBy,
        apiKey: NEWS_API_KEY,
        pageSize: limit,
      },
      timeout: 10000,
    });

    if (response.data.status === 'ok' && Array.isArray(response.data.articles)) {
      return response.data.articles.filter(article => {
        return article.url && article.title && article.title !== '[Removed]';
      });
    }
    return [];
  } catch (error) {
    console.error('Error searching news:', error.message);
    return [];
  }
};

let db;
try {
  // attempt to reuse your existing DB export; adjust path if your project exports differently
  // many projects place firestore export in src/config/_db.js
  // if this import fails at runtime the functions below will fall back to an in-memory store.
  // eslint-disable-next-line import/no-unresolved
  db = require('../config/_db').db;
} catch (e) {
  db = null;
}

const inMemoryComments = {}; // fallback store: { [articleId]: [{ id, text, authorName, authorId, createdAt }] }

export async function fetchComments(articleId) {
  if (!articleId) return [];
  try {
    if (db && typeof getDocs === 'function') {
      const q = query(collection(db, 'newsComments'), where('articleId', '==', articleId), orderBy('createdAt', 'desc'));
      const snap = await getDocs(q);
      return snap.docs.map(d => ({ id: d.id, ...d.data(), createdAt: d.data().createdAt ? d.data().createdAt.toDate?.() || d.data().createdAt : d.data().createdAt }));
    } else {
      return (inMemoryComments[articleId] || []);
    }
  } catch (e) {
    console.warn('fetchComments error', e);
    return (inMemoryComments[articleId] || []);
  }
}

export async function postComment(articleId, { text, authorId = 'anonymous', authorName = 'Anonymous' } = {}) {
  if (!articleId || !text) throw new Error('articleId and text required');
  const payload = {
    articleId,
    text,
    authorId,
    authorName,
    createdAt: new Date(),
  };

  try {
    if (db && typeof addDoc === 'function') {
      const docRef = await addDoc(collection(db, 'newsComments'), {
        articleId,
        text,
        authorId,
        authorName,
        createdAt: serverTimestamp(),
      });
      // return local payload; createdAt will be server timestamp on Firestore
      return { id: docRef.id, ...payload };
    } else {
      const list = inMemoryComments[articleId] = inMemoryComments[articleId] || [];
      const newComment = { id: `${Date.now()}`, ...payload };
      list.unshift(newComment);
      return newComment;
    }
  } catch (e) {
    console.warn('postComment error', e);
    // fallback to in-memory
    const list = inMemoryComments[articleId] = inMemoryComments[articleId] || [];
    const newComment = { id: `${Date.now()}`, ...payload };
    list.unshift(newComment);
    return newComment;
  }
}