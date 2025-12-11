// app/(tabs)/ProfileScreen.js
// Profile Screen with real user data from Firestore and modern UI

import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, Image, TouchableOpacity, ActivityIndicator, Platform, FlatList } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { useRouter, Stack, useFocusEffect } from 'expo-router';
import { getUserPredictions } from '../../src/services/predictionService';
import { getRelativeTime } from '../../src/utils/dateUtils';

// Helper function for time ago formatting
const getTimeAgo = (date) => {
  if (!date) return 'Unknown';
  const dateObj = date instanceof Date ? date : new Date(date);
  if (isNaN(dateObj.getTime())) return 'Unknown';
  return getRelativeTime(dateObj);
};
// NOTE: Make sure these components/configs are correctly imported
import { Colors } from '../../src/constants/Colors';
import { useAuth } from '../../src/context/AuthContext';
import { db } from '../../src/config/_firebaseConfig'; 
import { useTheme } from '../../src/context/ThemeContext'; 

const ProfileScreen = () => {
    const { user, signOut } = useAuth();
    const { theme } = useTheme(); 
    const router = useRouter();
    const [loading, setLoading] = useState(true);
    const [userData, setUserData] = useState(null);
    const [activeTab, setActiveTab] = useState('Profile');
    const [userPredictions, setUserPredictions] = useState([]);
    const [predictionsLoading, setPredictionsLoading] = useState(false);

    useEffect(() => {
        loadUserData();
    }, [user]);

    // Reload data when screen comes into focus (e.g., after editing profile)
    useFocusEffect(
        useCallback(() => {
            if (user) {
                loadUserData();
                loadUserPredictions();
            }
        }, [user])
    );
    
    // Load user predictions
    const loadUserPredictions = useCallback(async () => {
        if (!user) {
            setUserPredictions([]);
            return;
        }
        
        try {
            setPredictionsLoading(true);
            const result = await getUserPredictions(user.uid, 20);
            if (result.success && result.predictions) {
                // Filter out any invalid predictions and sort by date
                const validPredictions = result.predictions
                    .filter(p => p.matchId && p.homeScore !== null && p.awayScore !== null)
                    .sort((a, b) => {
                        const timeA = a.createdAt?.getTime() || 0;
                        const timeB = b.createdAt?.getTime() || 0;
                        return timeB - timeA; // Newest first
                    });
                setUserPredictions(validPredictions);
            } else {
                setUserPredictions([]);
            }
        } catch (error) {
            console.error('Error loading user predictions:', error);
            setUserPredictions([]);
        } finally {
            setPredictionsLoading(false);
        }
    }, [user]);
    
    // Load predictions when Predictions tab is active
    useEffect(() => {
        if (activeTab === 'Predictions' && user) {
            loadUserPredictions();
        }
    }, [activeTab, user, loadUserPredictions]);

    // 💡 REMOVED: router.setOptions call from useEffect
    // The header will now be configured inside the return statement using <Stack.Screen>

    const loadUserData = async () => {
        if (!user) {
            setLoading(false);
            setUserData(null);
            return;
        }

        try {
            setLoading(true);
            
            let data = {};
            try {
                const userDoc = await getDoc(doc(db, 'users', user.uid));

                if (userDoc.exists()) {
                    data = userDoc.data();
                } else {
                    // Create basic user data if document doesn't exist
                    data = {
                        username: user.displayName || user.email?.split('@')[0] || 'User',
                        email: user.email,
                        avatar: user.photoURL || 'https://cdn-icons-png.flaticon.com/512/149/149071.png',
                        bio: `Hey, I'm a new fan on Fanverse!`,
                        following: [],
                        followers: [],
                        favoriteTeams: [],
                        predictions: 0,
                        correctPredictions: 0,
                        role: 'user',
                    };

                    // Try to create user document in background (non-blocking)
                    const { serverTimestamp } = await import('firebase/firestore');
                    await setDoc(doc(db, 'users', user.uid), {
                        ...data,
                        createdAt: serverTimestamp(),
                        updatedAt: serverTimestamp(),
                    }, { merge: true });
                }
            } catch (error) {
                // Fallback for offline/network errors - handle gracefully
                // Only log non-offline errors to reduce console noise
                const isOfflineError = error.code === 'unavailable' || 
                                      error.message?.includes('offline') || 
                                      error.message?.includes('Failed to get document because the client is offline');
                
                if (!isOfflineError) {
                    console.warn('Network/DB error, falling back to auth data:', error.message);
                }
                data = {
                    username: user.displayName || user.email?.split('@')[0] || 'User',
                    email: user.email,
                    avatar: user.photoURL || user.photoURL || 'https://cdn-icons-png.flaticon.com/512/149/149071.png',
                    bio: 'Offline: Data not fully loaded.',
                    following: [],
                    followers: [],
                    favoriteTeams: [],
                    predictions: 0,
                    correctPredictions: 0,
                };
            }
            
            // Final data structure compilation
            setUserData({
                username: data.username || data.displayName || user.displayName || user.email?.split('@')[0] || 'User',
                email: data.email || user.email,
                avatar: data.avatar || data.photoURL || user.photoURL || 'https://cdn-icons-png.flaticon.com/512/149/149071.png',
                bio: data.bio || `Hey, I'm ${data.username || 'a new user'} on Fanverse!`,
                location: data.location,
                following: data.following || [],
                followers: data.followers || [],
                favoriteTeams: data.favoriteTeams || [],
                predictions: data.predictions || 0,
                correctPredictions: data.correctPredictions || 0,
                currentStreak: data.currentStreak || 0,
                role: data.role || 'user',
            });

        } catch (error) {
            console.error('Fatal error loading user data:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleSignOut = async () => {
        try {
            await signOut();
            router.replace('/(tabs)'); 
        } catch (error) {
            console.error('Sign out error:', error);
        }
    };

    if (loading) {
        return (
            <View style={[styles.loadingContainer, { backgroundColor: theme.background }]}>
                <ActivityIndicator size="large" color={theme.primary} />
            </View>
        );
    }

    if (!user || !userData) {
        return (
            <View style={[styles.loadingContainer, { backgroundColor: theme.background }]}>
                <Text style={[styles.errorText, { color: theme.text }]}>You must be signed in to view your profile.</Text>
                <TouchableOpacity onPress={() => router.push('/(tabs)/SignInScreen')} style={[styles.signInButton, { backgroundColor: theme.primary }]}>
                    <Text style={styles.signInText}>Sign In</Text>
                </TouchableOpacity>
            </View>
        );
    }

    // Calculation for Prediction Accuracy
    const accuracy = userData.predictions > 0 
        ? Math.round((userData.correctPredictions / userData.predictions) * 100)
        : 0;

    // Helper component for rendering stats (Followers, Following, Accuracy)
    const StatBlock = ({ number, label, isAccuracy = false }) => (
        <View style={styles.statItem}>
            <Text style={[styles.statNumber, { color: isAccuracy ? theme.error : theme.text }]}>
                {number}
            </Text>
            <Text style={[styles.statLabel, { color: theme.subtleText }]}>{label}</Text>
        </View>
    );

    // Component to render tab content
    const TabContent = () => {
        switch (activeTab) {
            case 'Profile':
                return (
                    <View style={styles.contentSection}>
                        <View style={[styles.infoRow, { borderBottomColor: theme.border }]}>
                            <Text style={[styles.infoLabel, { color: theme.subtleText }]}>Email</Text>
                            <Text style={[styles.infoValue, { color: theme.text }]}>{userData.email || user.email}</Text>
                        </View>
                        <View style={[styles.infoRow, { borderBottomColor: theme.border }]}>
                            <Text style={[styles.infoLabel, { color: theme.subtleText }]}>User ID</Text>
                            <Text style={[styles.infoValue, { color: theme.text }]} numberOfLines={1}>{user.uid}</Text>
                        </View>
                        <View style={[styles.infoRow, { borderBottomColor: theme.border }]}>
                            <Text style={[styles.infoLabel, { color: theme.subtleText }]}>Account Type</Text>
                            <Text style={[styles.infoValue, { color: theme.text }]}>{userData.role.toUpperCase()}</Text>
                        </View>
                    </View>
                );
            case 'Predictions':
                return (
                    <View style={styles.contentSection}>
                        {predictionsLoading && userPredictions.length === 0 ? (
                            <View style={styles.loadingContainer}>
                                <ActivityIndicator size="small" color={theme.primary} />
                                <Text style={[styles.emptySubtext, { color: theme.subtleText, marginTop: 10 }]}>Loading predictions...</Text>
                            </View>
                        ) : userPredictions.length > 0 ? (
                            <FlatList
                                data={userPredictions.slice(0, 10)}
                                renderItem={({ item }) => {
                                    const matchName = `${item.matchInfo?.homeTeam || 'Home'} vs ${item.matchInfo?.awayTeam || 'Away'}`;
                                    const predictionScore = `${item.homeScore} - ${item.awayScore}`;
                                    const actualScore = item.actualHomeScore !== null && item.actualAwayScore !== null
                                        ? `${item.actualHomeScore} - ${item.actualAwayScore}`
                                        : 'TBD';
                                    
                                    const statusColor = item.isCorrect === true ? theme.success :
                                                       item.isCorrect === false ? theme.error :
                                                       theme.subtleText;
                                    
                                    const createdAt = item.createdAt?.toDate ? item.createdAt.toDate() : new Date(item.createdAt || Date.now());
                                    const timeAgo = getTimeAgo(createdAt);
                                    
                                    return (
                                        <TouchableOpacity
                                            style={[styles.predictionCard, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}
                                            onPress={() => router.push({
                                                pathname: '/(tabs)/MatchDetailScreen',
                                                params: { fixtureId: item.matchId }
                                            })}
                                            activeOpacity={0.7}
                                        >
                                            <View style={styles.predictionHeader}>
                                                <Text style={[styles.predictionMatchName, { color: theme.text }]} numberOfLines={1}>
                                                    {matchName}
                                                </Text>
                                                {item.points !== null && item.points > 0 && (
                                                    <View style={[styles.predictionPointsBadge, { backgroundColor: statusColor }]}>
                                                        <Text style={styles.predictionPointsText}>+{item.points}</Text>
                                                    </View>
                                                )}
                                            </View>
                                            
                                            <View style={styles.predictionScoreRow}>
                                                <View style={styles.predictionScoreItem}>
                                                    <Text style={[styles.predictionLabel, { color: theme.subtleText }]}>Predicted:</Text>
                                                    <Text style={[styles.predictionScore, { color: theme.text }]}>{predictionScore}</Text>
                                                </View>
                                                
                                                <View style={styles.predictionScoreItem}>
                                                    <Text style={[styles.predictionLabel, { color: theme.subtleText }]}>Result:</Text>
                                                    <Text style={[styles.predictionScore, { color: actualScore === 'TBD' ? theme.subtleText : theme.text }]}>
                                                        {actualScore}
                                                    </Text>
                                                </View>
                                            </View>
                                            
                                            {item.matchInfo?.leagueName && (
                                                <Text style={[styles.predictionLeague, { color: theme.subtleText }]} numberOfLines={1}>
                                                    {item.matchInfo.leagueName}
                                                </Text>
                                            )}
                                            
                                            <View style={styles.predictionFooter}>
                                                {item.isCorrect !== null && (
                                                    <View style={[styles.predictionStatusBadge, { backgroundColor: statusColor + '20' }]}>
                                                        <Ionicons 
                                                            name={item.isCorrect ? 'checkmark-circle' : 'close-circle'} 
                                                            size={14} 
                                                            color={statusColor} 
                                                        />
                                                        <Text style={[styles.predictionStatusText, { color: statusColor }]}>
                                                            {item.isCorrect ? 'Correct' : 'Incorrect'}
                                                        </Text>
                                                    </View>
                                                )}
                                                <Text style={[styles.predictionTime, { color: theme.subtleText }]}>{timeAgo}</Text>
                                            </View>
                                        </TouchableOpacity>
                                    );
                                }}
                                keyExtractor={(item) => item.id || `prediction-${item.matchId}-${item.createdAt}`}
                                scrollEnabled={false}
                                ListFooterComponent={
                                    userPredictions.length > 10 ? (
                                        <TouchableOpacity
                                            style={[styles.viewAllPredictionsButton, { borderColor: theme.border }]}
                                            onPress={() => router.push('/(tabs)/PredictionHistoryScreen')}
                                            activeOpacity={0.7}
                                        >
                                            <Text style={[styles.viewAllPredictionsText, { color: theme.primary }]}>
                                                View All Predictions ({userPredictions.length})
                                            </Text>
                                            <Ionicons name="chevron-forward" size={16} color={theme.primary} />
                                        </TouchableOpacity>
                                    ) : null
                                }
                            />
                        ) : (
                            <View style={styles.emptyPredictionsContainer}>
                                <Ionicons name="stats-chart-outline" size={48} color={theme.subtleText} />
                                <Text style={[styles.emptyText, { color: theme.text }]}>No predictions yet</Text>
                                <Text style={[styles.emptySubtext, { color: theme.subtleText }]}>
                                    Start predicting matches to see your history here!
                                </Text>
                                <TouchableOpacity
                                    style={[styles.startPredictingButton, { backgroundColor: theme.primary }]}
                                    onPress={() => router.push('/(tabs)/Predict')}
                                    activeOpacity={0.8}
                                >
                                    <Text style={styles.startPredictingText}>Start Predicting</Text>
                                </TouchableOpacity>
                            </View>
                        )}
                    </View>
                );
            case 'Stats':
                return (
                    <View style={styles.contentSection}>
                        <View style={styles.statCardGrid}>
                            <View style={[styles.statCard, { backgroundColor: theme.cardBackground }]}>
                                <Ionicons name="medal-outline" size={32} color={theme.primary} />
                                <Text style={[styles.statCardTitle, { color: theme.subtleText }]}>Total Predictions</Text>
                                <Text style={[styles.statCardValue, { color: theme.text }]}>{userData.predictions || 0}</Text>
                            </View>
                            <View style={[styles.statCard, { backgroundColor: theme.cardBackground }]}>
                                <Ionicons name="checkmark-circle-outline" size={32} color={theme.success} />
                                <Text style={[styles.statCardTitle, { color: theme.subtleText }]}>Correct Wins</Text>
                                <Text style={[styles.statCardValue, { color: theme.text }]}>{userData.correctPredictions || 0}</Text>
                            </View>
                        </View>
                        <View style={[styles.statCardWide, { backgroundColor: theme.cardBackground }]}>
                            <Ionicons name="flame-outline" size={32} color={theme.error} />
                            <Text style={[styles.statCardTitle, { color: theme.subtleText, marginTop: 10 }]}>Current Prediction Streak</Text>
                            <Text style={[styles.statCardValue, { color: theme.text }]}>{userData.currentStreak || 0} days</Text>
                        </View>
                    </View>
                );
            default:
                return null;
        }
    };

    return (
        <>
            {/* 💡 FIX: Use Stack.Screen to dynamically set header options */}
            <Stack.Screen 
                options={{ 
                    headerTitle: userData?.username ? `${userData.username}'s Profile` : 'My Profile',
                    headerRight: () => (
                        <TouchableOpacity onPress={handleSignOut} style={{ marginRight: 10 }}>
                            <Ionicons 
                                name="log-out-outline" 
                                size={24} 
                                color={theme.error || Colors.light.error} 
                            />
                        </TouchableOpacity>
                    ),
                    headerStyle: { backgroundColor: theme.background },
                    headerTintColor: theme.text,
                }} 
            />
            
            <ScrollView 
                style={[styles.container, { backgroundColor: theme.background }]}
                contentContainerStyle={styles.contentContainer}
            >
                {/* Profile Header Block */}
                <View style={[styles.profileHeader, { backgroundColor: theme.cardBackground, borderBottomColor: theme.border }]}>
                    <Image 
                        source={{ uri: userData.avatar }} 
                        style={[styles.avatar, { borderColor: theme.primary, backgroundColor: theme.cardBackground }]} 
                    />
                    <View style={styles.userInfo}>
                        <Text style={[styles.userName, { color: theme.text }]}>
                            {userData.username || 'Fanverse User'}
                            {userData.role === 'admin' && <Ionicons name="shield-checkmark" size={18} color={theme.primary} style={{ marginLeft: 5 }} />}
                        </Text>
                        {userData.bio && (
                            <Text style={[styles.userBio, { color: theme.subtleText }]}>{userData.bio}</Text>
                        )}
                        {userData.location && (
                            <Text style={[styles.userLocation, { color: theme.subtleText }]}>
                                <Ionicons name="location-outline" size={14} color={theme.subtleText} /> {userData.location}
                            </Text>
                        )}
                    </View>
                </View>

                {/* Stats Section (Following, Followers, Accuracy) */}
                <View style={[styles.statsContainer, { backgroundColor: theme.cardBackground, borderBottomColor: theme.border, borderTopColor: theme.border }]}>
                    <StatBlock number={userData.following?.length || 0} label="Following" />
                    <StatBlock number={userData.followers?.length || 0} label="Followers" />
                    <StatBlock number={`${accuracy}%`} label="Accuracy" isAccuracy={true} />
                </View>

                {/* Edit Profile Button */}
                <TouchableOpacity 
                    style={[styles.editButton, { borderColor: theme.border, backgroundColor: theme.cardBackground }]}
                    onPress={() => router.push('/EditProfileScreen')} 
                >
                    <Text style={[styles.editButtonText, { color: theme.text }]}>Edit Profile</Text>
                    <Ionicons name="chevron-forward-outline" size={20} color={theme.subtleText} />
                </TouchableOpacity>

                {/* Favorite Teams Section - Display as a horizontal scrollable strip */}
                {userData.favoriteTeams && userData.favoriteTeams.length > 0 && (
                    <View style={styles.section}>
                        <Text style={[styles.sectionHeader, { color: theme.subtleText }]}>FAVORITE TEAMS</Text>
                        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.teamsContainer}>
                            {userData.favoriteTeams.map((team, index) => (
                                <View key={team.id || index} style={[styles.teamBubble, { backgroundColor: theme.cardBackground }]}>
                                    {team.logo && (
                                        <Image source={{ uri: team.logo }} style={styles.teamLogo} resizeMode="contain" />
                                    )}
                                    <Text style={[styles.teamName, { color: theme.text }]} numberOfLines={1}>{team.name}</Text>
                                </View>
                            ))}
                        </ScrollView>
                    </View>
                )}

                {/* Tabs Section (Segmented Control look) */}
                <View style={[styles.tabsContainer, { backgroundColor: theme.cardBackground, borderBottomColor: theme.border }]}>
                    {['Profile', 'Predictions', 'Stats'].map((tabName) => (
                        <TouchableOpacity
                            key={tabName}
                            onPress={() => setActiveTab(tabName)}
                            style={[styles.tab, activeTab === tabName && { borderBottomColor: theme.primary }]}
                        >
                            <Text style={[styles.tabText, { color: activeTab === tabName ? theme.primary : theme.subtleText }]}>
                                {tabName}
                            </Text>
                        </TouchableOpacity>
                    ))}
                </View>

                {/* Tab Content */}
                <View style={styles.tabContent}>
                    <TabContent />
                </View>
                
                {/* Settings/Management Link */}
                <TouchableOpacity 
                    style={[styles.settingsLink, { backgroundColor: theme.cardBackground }]}
                    onPress={() => router.push('/(tabs)/SettingsScreen')}
                >
                    <Ionicons name="settings-outline" size={24} color={theme.text} />
                    <Text style={[styles.settingsText, { color: theme.text }]}>Account Settings</Text>
                    <Ionicons name="chevron-forward-outline" size={20} color={theme.subtleText} />
                </TouchableOpacity>

            </ScrollView>
        </>
    );
};

// --- STYLES ---

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    contentContainer: {
        paddingBottom: 20,
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    // Main Profile Header
    profileHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 20,
        paddingTop: Platform.OS === 'ios' ? 10 : 20, 
    },
    avatar: {
        width: 80,
        height: 80,
        borderRadius: 40,
        marginRight: 20,
        borderWidth: 3,
    },
    userInfo: {
        flex: 1,
    },
    userName: {
        fontSize: 22,
        fontWeight: 'bold',
        flexDirection: 'row',
        alignItems: 'center',
    },
    userBio: {
        fontSize: 14,
        marginTop: 4,
    },
    userLocation: {
        fontSize: 14,
        marginTop: 5,
    },

    // Stats Bar
    statsContainer: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        paddingVertical: 15,
        borderBottomWidth: 1,
        borderTopWidth: 1,
    },
    statItem: {
        alignItems: 'center',
        paddingHorizontal: 10,
    },
    statNumber: {
        fontSize: 18,
        fontWeight: '900',
    },
    statLabel: {
        fontSize: 12,
        marginTop: 4,
        textTransform: 'uppercase',
    },
    
    // Edit Button
    editButton: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 12,
        paddingHorizontal: 20,
        margin: 15,
        borderRadius: 10,
        borderWidth: 1,
    },
    editButtonText: {
        fontSize: 16,
        fontWeight: 'bold',
    },

    // Favorite Teams Section
    section: {
        paddingHorizontal: 15,
        marginTop: 5,
    },
    sectionHeader: {
        fontSize: 12,
        fontWeight: 'bold',
        marginBottom: 10,
        textTransform: 'uppercase',
    },
    teamsContainer: {
        paddingVertical: 5,
    },
    teamBubble: {
        flexDirection: 'row',
        alignItems: 'center',
        borderRadius: 20,
        paddingHorizontal: 12,
        paddingVertical: 8,
        marginRight: 10,
        ...(Platform.OS === 'web' ? {
            boxShadow: '0px 1px 2px rgba(0, 0, 0, 0.05)',
        } : {
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 1 },
            shadowOpacity: 0.05,
            shadowRadius: 2,
            elevation: 1,
        }),
    },
    teamLogo: {
        width: 20,
        height: 20,
        marginRight: 8,
    },
    teamName: {
        fontSize: 13,
        fontWeight: '600',
    },

    // Tabs Section
    tabsContainer: {
        flexDirection: 'row',
        marginTop: 15,
        borderBottomWidth: 1,
    },
    tab: {
        flex: 1,
        paddingVertical: 12,
        alignItems: 'center',
        borderBottomWidth: 2,
        borderBottomColor: 'transparent',
    },
    tabText: {
        fontSize: 14,
        fontWeight: '700',
    },
    tabContent: {
        paddingHorizontal: 15,
        paddingBottom: 10,
    },
    contentSection: {
        paddingVertical: 15,
    },
    
    // Tab Content Details
    infoRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingVertical: 12,
        borderBottomWidth: 1,
    },
    infoLabel: {
        fontSize: 15,
        fontWeight: '500',
    },
    infoValue: {
        fontSize: 15,
        fontWeight: '600',
        maxWidth: '60%', 
    },

    // Tab Content Stats
    statCardGrid: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 15,
    },
    statCard: {
        borderRadius: 12,
        padding: 15,
        alignItems: 'center',
        width: '48%',
        ...(Platform.OS === 'web' ? {
            boxShadow: '0px 1px 3px rgba(0, 0, 0, 0.1)',
        } : {
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 1 },
            shadowOpacity: 0.1,
            shadowRadius: 3,
            elevation: 2,
        }),
    },
    statCardWide: {
        borderRadius: 12,
        padding: 20,
        alignItems: 'center',
        ...(Platform.OS === 'web' ? {
            boxShadow: '0px 1px 3px rgba(0, 0, 0, 0.1)',
        } : {
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 1 },
            shadowOpacity: 0.1,
            shadowRadius: 3,
            elevation: 2,
        }),
        marginTop: 5,
    },
    statCardTitle: {
        fontSize: 13,
        marginTop: 8,
        textAlign: 'center',
    },
    statCardValue: {
        fontSize: 28,
        fontWeight: 'bold',
        marginTop: 5,
    },

    // Empty State / Error
    emptyText: {
        textAlign: 'center',
        fontSize: 16,
        marginTop: 30,
        fontWeight: '600',
    },
    emptySubtext: {
        textAlign: 'center',
        fontSize: 14,
        marginTop: 8,
    },
    errorText: {
        textAlign: 'center',
        fontSize: 16,
        marginTop: 40,
    },
    signInButton: {
        paddingVertical: 12,
        paddingHorizontal: 30,
        borderRadius: 8,
        marginTop: 20,
    },
    signInText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: 'bold',
    },
    // Prediction Cards Styles
    loadingContainer: {
        alignItems: 'center',
        paddingVertical: 40,
    },
    predictionCard: {
        borderRadius: 12,
        padding: 15,
        marginBottom: 12,
        borderWidth: 1,
        ...(Platform.OS === 'web' ? {
            boxShadow: '0px 1px 3px rgba(0, 0, 0, 0.1)',
        } : {
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 1 },
            shadowOpacity: 0.1,
            shadowRadius: 3,
            elevation: 2,
        }),
    },
    predictionHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 10,
    },
    predictionMatchName: {
        fontSize: 15,
        fontWeight: '600',
        flex: 1,
        marginRight: 10,
    },
    predictionPointsBadge: {
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 12,
    },
    predictionPointsText: {
        color: '#fff',
        fontSize: 12,
        fontWeight: 'bold',
    },
    predictionScoreRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 8,
    },
    predictionScoreItem: {
        flex: 1,
    },
    predictionLabel: {
        fontSize: 12,
        marginBottom: 4,
    },
    predictionScore: {
        fontSize: 16,
        fontWeight: '600',
    },
    predictionLeague: {
        fontSize: 12,
        marginBottom: 8,
    },
    predictionFooter: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginTop: 8,
    },
    predictionStatusBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 12,
    },
    predictionStatusText: {
        fontSize: 12,
        fontWeight: '600',
        marginLeft: 4,
    },
    predictionTime: {
        fontSize: 11,
    },
    emptyPredictionsContainer: {
        alignItems: 'center',
        paddingVertical: 40,
    },
    viewAllPredictionsButton: {
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        paddingVertical: 12,
        borderWidth: 1,
        borderRadius: 8,
        marginTop: 10,
    },
    viewAllPredictionsText: {
        fontSize: 14,
        fontWeight: '600',
        marginRight: 6,
    },
    startPredictingButton: {
        paddingVertical: 12,
        paddingHorizontal: 24,
        borderRadius: 8,
        marginTop: 16,
    },
    startPredictingText: {
        color: '#fff',
        fontSize: 14,
        fontWeight: '600',
    },
    // Settings Link
    settingsLink: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 15,
        paddingHorizontal: 20,
        marginHorizontal: 15,
        marginTop: 15,
        borderRadius: 10,
        ...(Platform.OS === 'web' ? {
            boxShadow: '0px 1px 2px rgba(0, 0, 0, 0.1)',
        } : {
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 1 },
            shadowOpacity: 0.1,
            shadowRadius: 2,
            elevation: 2,
        }),
    },
    settingsText: {
        flex: 1,
        marginLeft: 15,
        fontSize: 16,
        fontWeight: '600',
    }
});

export default ProfileScreen;