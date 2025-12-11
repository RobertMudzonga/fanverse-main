import React, { useEffect, useState, useMemo, useCallback } from 'react';
import { View, FlatList, TouchableOpacity, Text, ActivityIndicator, StyleSheet, Image, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { fetchNewsFromApi } from '../../src/services/newsApi';
import { useTheme } from '../../src/context/ThemeContext';
import { t } from '../../src/utils/i18n';
import { SkeletonNewsCard, SkeletonLoader } from '../../src/components/SkeletonLoader';

export default function NewsScreen() {
  const router = useRouter();
  const { theme } = useTheme();
  const [loading, setLoading] = useState(true);
  const [articles, setArticles] = useState([]);
  const [error, setError] = useState(null);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        setError(null);
        const data = await fetchNewsFromApi({ limit: 50 });
        if (mounted) {
          // Map the API response to match expected format
          const mappedArticles = (data || []).map((article, index) => ({
            id: article.url || `article-${index}`,
            title: article.title,
            summary: article.description,
            description: article.description,
            content: article.content,
            image: article.urlToImage,
            url: article.url,
            source: article.source?.name || 'Unknown',
            publishedAt: article.publishedAt,
          }));
          setArticles(mappedArticles);
        }
      } catch (e) {
        console.error('Failed to load articles', e);
        if (mounted) {
          setError(e.message || 'Failed to load news articles');
          setArticles([]);
        }
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => (mounted = false);
  }, []);

  const handleArticlePress = useCallback((article) => {
    // Navigate to NewsDetailScreen instead of opening modal
    router.push({
      pathname: '/(tabs)/NewsDetailScreen',
      params: {
        newsItem: JSON.stringify(article),
      },
    });
  }, [router]);

  // Show skeleton loaders while loading
  const renderItem = useCallback(({ item }) => (
    <TouchableOpacity 
      onPress={() => handleArticlePress(item)} 
      style={[s.card, { backgroundColor: theme.cardBackground }]}
      activeOpacity={0.7}
    >
      {item.image ? (
        <Image 
          source={{ uri: item.image }} 
          style={s.thumb}
          resizeMode="cover"
        />
      ) : (
        <View style={[s.thumb, { backgroundColor: theme.subtleBackground, justifyContent: 'center', alignItems: 'center' }]}>
          <Text style={{ color: theme.subtleText, fontSize: 12 }}>No Image</Text>
        </View>
      )}
      <View style={{ flex: 1, marginLeft: 10 }}>
        <Text numberOfLines={2} style={[s.title, { color: theme.text }]}>{item.title}</Text>
        <Text numberOfLines={2} style={[s.summary, { color: theme.subtleText }]}>
          {item.summary || item.description || ''}
        </Text>
        {item.source && (
          <Text style={[s.source, { color: theme.subtleText }]}>{item.source}</Text>
        )}
      </View>
    </TouchableOpacity>
  ), [theme, handleArticlePress]);

  const keyExtractor = useCallback((item) => String(item.id), []);

  if (loading && articles.length === 0) {
    return (
      <View style={[s.container, { backgroundColor: theme.background }]}>
        <FlatList
          data={Array.from({ length: 5 })}
          keyExtractor={(_, index) => `skeleton-${index}`}
          renderItem={() => <SkeletonNewsCard />}
          contentContainerStyle={s.listContent}
        />
      </View>
    );
  }

  if (error) {
    return (
      <View style={[s.center, { backgroundColor: theme.background }]}>
        <Text style={[s.errorText, { color: theme.text }]}>{error}</Text>
        <TouchableOpacity 
          style={[s.retryButton, { backgroundColor: theme.primary }]} 
          onPress={() => {
            setLoading(true);
            setError(null);
            // Trigger reload
            const mounted = true;
            (async () => {
              try {
                const data = await fetchNewsFromApi({ limit: 50 });
                const mappedArticles = (data || []).map((article, index) => ({
                  id: article.url || `article-${index}`,
                  title: article.title,
                  summary: article.description,
                  description: article.description,
                  content: article.content,
                  image: article.urlToImage,
                  url: article.url,
                  source: article.source?.name || 'Unknown',
                  publishedAt: article.publishedAt,
                }));
                setArticles(mappedArticles);
              } catch (e) {
                setError(e.message || 'Failed to load news articles');
              } finally {
                setLoading(false);
              }
            })();
          }}
        >
          <Text style={s.retryButtonText}>{t('retry')}</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (articles.length === 0) {
    return (
      <View style={[s.center, { backgroundColor: theme.background }]}>
        <Text style={[s.errorText, { color: theme.subtleText }]}>No news articles available</Text>
      </View>
    );
  }

  return (
    <View style={[s.container, { backgroundColor: theme.background }]}>
      {loading && articles.length > 0 && (
        <View style={s.loadingOverlay}>
          <ActivityIndicator size="small" color={theme.primary} />
        </View>
      )}
      <FlatList
        data={articles}
        keyExtractor={keyExtractor}
        renderItem={renderItem}
        contentContainerStyle={s.listContent}
        ListEmptyComponent={
          !loading ? (
            <View style={[s.center, { paddingVertical: 40 }]}>
              <Text style={[s.errorText, { color: theme.subtleText }]}>No news articles available</Text>
            </View>
          ) : null
        }
      />
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 20 },
  listContent: { padding: 12 },
  loadingOverlay: {
    position: 'absolute',
    top: 10,
    right: 10,
    zIndex: 1000,
    backgroundColor: 'rgba(0,0,0,0.1)',
    borderRadius: 20,
    padding: 8,
  },
  card: { 
    flexDirection: 'row', 
    padding: 12, 
    borderRadius: 8, 
    marginBottom: 12, 
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  thumb: { width: 90, height: 60, borderRadius: 6 },
  title: { fontWeight: '700', marginBottom: 4, fontSize: 14 },
  summary: { fontSize: 12, lineHeight: 16 },
  source: { fontSize: 10, marginTop: 4, fontStyle: 'italic' },
  errorText: { fontSize: 16, textAlign: 'center', marginBottom: 20 },
  retryButton: { 
    paddingHorizontal: 20, 
    paddingVertical: 10, 
    borderRadius: 8,
  },
  retryButtonText: { color: '#fff', fontWeight: '600' },
});