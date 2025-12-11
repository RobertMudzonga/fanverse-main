import { Ionicons } from '@expo/vector-icons';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { ActivityIndicator, Image, Linking, ScrollView, StyleSheet, Text, TouchableOpacity, View, Platform } from 'react-native';
import { WebView } from 'react-native-webview';
import { useTheme } from '../../src/context/ThemeContext';
import { Colors } from '../../src/constants/Colors';

const NewsDetailScreen = () => {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { theme } = useTheme();
  
  // Parse the news item data from params
  let newsItem = null;
  try {
    if (params.newsItem) {
      newsItem = typeof params.newsItem === 'string' 
        ? JSON.parse(params.newsItem) 
        : params.newsItem;
    }
  } catch (e) {
    console.error('Failed to parse news item:', e);
  }

  if (!newsItem) {
    return (
      <View style={[styles.container, { backgroundColor: theme.background }]}>
        <View style={[styles.header, { backgroundColor: theme.cardBackground, borderBottomColor: theme.inputBorder }]}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color={theme.text} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: theme.text }]}>News Article</Text>
          <View style={styles.placeholder} />
        </View>
        <View style={styles.errorContainer}>
          <Text style={[styles.errorText, { color: theme.subtleText }]}>Article not found</Text>
        </View>
      </View>
    );
  }

  const formatDate = (date) => {
    if (!date) return '';
    try {
      const dateObj = date instanceof Date ? date : new Date(date);
      return dateObj.toLocaleDateString('en-US', { 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch (e) {
      return '';
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: theme.cardBackground, borderBottomColor: theme.inputBorder }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color={theme.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: theme.text }]} numberOfLines={1}>
          {newsItem.source || 'News'}
        </Text>
        <TouchableOpacity 
          onPress={() => {
            // Option to open in external browser if needed
            if (newsItem.url) {
              Linking.openURL(newsItem.url).catch(err => {
                console.error('Failed to open URL:', err);
              });
            }
          }}
          style={styles.externalButton}
        >
          <Ionicons name="open-outline" size={24} color={theme.primary} />
        </TouchableOpacity>
      </View>

      {/* Article Content */}
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Article Header */}
        <View style={[styles.articleHeader, { backgroundColor: theme.cardBackground }]}>
          {(newsItem.imageUrl || newsItem.image) && (
            <Image 
              source={{ uri: newsItem.imageUrl || newsItem.image }} 
              style={styles.articleImage}
              resizeMode="cover"
            />
          )}
          <View style={styles.articleMeta}>
            <Text style={[styles.articleTitle, { color: theme.text }]}>{newsItem.title}</Text>
            <View style={styles.metaInfo}>
              <Text style={[styles.sourceText, { color: theme.primary }]}>{newsItem.source}</Text>
              {newsItem.createdAt && (
                <Text style={[styles.dateText, { color: theme.subtleText }]}>{formatDate(newsItem.createdAt)}</Text>
              )}
            </View>
          </View>
        </View>

        {/* WebView for Article Content */}
        {newsItem.url ? (
          <View style={styles.webViewContainer}>
            <WebView
              source={{ uri: newsItem.url }}
              style={styles.webView}
              startInLoadingState={true}
              renderLoading={() => (
                <View style={[styles.loadingContainer, { backgroundColor: theme.cardBackground }]}>
                  <ActivityIndicator size="large" color={theme.primary} />
                  <Text style={[styles.loadingText, { color: theme.subtleText }]}>Loading article...</Text>
                </View>
              )}
              onError={(syntheticEvent) => {
                const { nativeEvent } = syntheticEvent;
                console.error('WebView error: ', nativeEvent);
              }}
            />
          </View>
        ) : (
          <View style={styles.noContentContainer}>
            <Ionicons name="document-text-outline" size={48} color={theme.subtleText} />
            <Text style={[styles.noContentText, { color: theme.subtleText }]}>No content available</Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 15,
    paddingVertical: 12,
    borderBottomWidth: 1,
    ...(Platform.OS === 'web' ? {
      boxShadow: '0px 2px 4px rgba(0, 0, 0, 0.1)',
    } : {
      elevation: 2,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.1,
      shadowRadius: 4,
    }),
  },
  backButton: {
    padding: 5,
  },
  headerTitle: {
    flex: 1,
    fontSize: 18,
    fontWeight: 'bold',
    marginHorizontal: 10,
    textAlign: 'center',
  },
  externalButton: {
    padding: 5,
  },
  placeholder: {
    width: 34,
  },
  scrollView: {
    flex: 1,
  },
  articleHeader: {
    marginBottom: 10,
  },
  articleImage: {
    width: '100%',
    height: 250,
  },
  articleMeta: {
    padding: 20,
  },
  articleTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 15,
    lineHeight: 32,
  },
  metaInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sourceText: {
    fontSize: 14,
    fontWeight: '600',
  },
  dateText: {
    fontSize: 12,
  },
  webViewContainer: {
    height: 800,
    marginHorizontal: 15,
    marginBottom: 20,
    borderRadius: 10,
    overflow: 'hidden',
    backgroundColor: '#fff', // WebView needs explicit background
    ...(Platform.OS === 'web' ? {
      boxShadow: '0px 2px 4px rgba(0, 0, 0, 0.1)',
    } : {
      elevation: 2,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.1,
      shadowRadius: 4,
    }),
  },
  webView: {
    flex: 1,
  },
  loadingContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 10,
    fontSize: 14,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorText: {
    fontSize: 16,
  },
  noContentContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  noContentText: {
    marginTop: 15,
    fontSize: 16,
  },
});

export default NewsDetailScreen;

