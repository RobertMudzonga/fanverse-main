// src/components/PredictionModal.js
// Modal component for making predictions

import React, { useState, useEffect } from 'react';
import {
  Modal,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
  ScrollView,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../constants/Colors';
import { submitPrediction, getUserPrediction } from '../services/predictionService';
import { getPredictions } from '../services/apiFootball';
import { getEnhancedPredictions, getCommunityPredictions, getPredictionTrends } from '../services/predictionEnhancements';

const PredictionModal = ({ visible, onClose, match, user, onPredictionSubmitted }) => {
  const [homeScore, setHomeScore] = useState('');
  const [awayScore, setAwayScore] = useState('');
  const [loading, setLoading] = useState(false);
  const [apiPrediction, setApiPrediction] = useState(null);
  const [existingPrediction, setExistingPrediction] = useState(null);
  const [loadingPrediction, setLoadingPrediction] = useState(true);
  const [communityPredictions, setCommunityPredictions] = useState(null);
  const [predictionTrends, setPredictionTrends] = useState(null);

  useEffect(() => {
    if (visible && match && user) {
      loadData();
    } else {
      // Reset when modal closes
      setHomeScore('');
      setAwayScore('');
      setApiPrediction(null);
      setExistingPrediction(null);
    }
  }, [visible, match, user]);

  const loadData = async () => {
    setLoadingPrediction(true);
    try {
      // Load existing user prediction
      if (user && match?.id) {
        const predictionResult = await getUserPrediction(user.uid, match.id);
        if (predictionResult.success && predictionResult.prediction) {
          setExistingPrediction(predictionResult.prediction);
          setHomeScore(String(predictionResult.prediction.homeScore));
          setAwayScore(String(predictionResult.prediction.awayScore));
        }
      }

      // Load enhanced API prediction with all details
      if (match?.id) {
        try {
          const enhancedPred = await getEnhancedPredictions(match.id);
          if (enhancedPred) {
            setApiPrediction(enhancedPred);
          }
        } catch (error) {
          console.warn('Failed to load enhanced API prediction:', error);
        }

        // Load community predictions
        try {
          const community = await getCommunityPredictions(match.id, 10);
          if (community.success) {
            setCommunityPredictions(community);
          }
        } catch (error) {
          console.warn('Failed to load community predictions:', error);
        }

        // Load prediction trends
        try {
          const trends = await getPredictionTrends(match.id);
          setPredictionTrends(trends);
        } catch (error) {
          console.warn('Failed to load prediction trends:', error);
        }
      }
    } catch (error) {
      console.error('Error loading prediction data:', error);
    } finally {
      setLoadingPrediction(false);
    }
  };

  const handleSubmit = async () => {
    const home = parseInt(homeScore);
    const away = parseInt(awayScore);

    if (isNaN(home) || isNaN(away)) {
      Alert.alert('Invalid Input', 'Please enter valid numbers for both scores');
      return;
    }

    if (home < 0 || away < 0) {
      Alert.alert('Invalid Input', 'Scores cannot be negative');
      return;
    }

    if (!user || !match) {
      Alert.alert('Error', 'User or match information is missing');
      return;
    }

    setLoading(true);
    try {
      const result = await submitPrediction(
        user.uid,
        match.id,
        home,
        away,
        {
          homeTeam: match.homeTeam,
          awayTeam: match.awayTeam,
          leagueName: match.leagueName,
          fixtureDate: match.kickOffTime,
        }
      );

      if (result.success) {
        Alert.alert(
          'Success',
          result.isUpdate 
            ? 'Your prediction has been updated!' 
            : 'Your prediction has been submitted!',
          [{ text: 'OK', onPress: () => {
            onPredictionSubmitted?.();
            onClose();
          }}]
        );
      } else {
        Alert.alert('Error', result.error || 'Failed to submit prediction');
      }
    } catch (error) {
      console.error('Error submitting prediction:', error);
      Alert.alert('Error', 'Failed to submit prediction. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickSelect = (home, away) => {
    setHomeScore(String(home));
    setAwayScore(String(away));
  };

  if (!match) return null;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={styles.modalContainer}>
          <View style={styles.header}>
            <Text style={styles.title}>Make Your Prediction</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <Ionicons name="close" size={24} color={Colors.light.text} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
            {/* Match Info */}
            <View style={styles.matchInfo}>
              <View style={styles.teamContainer}>
                <Text style={styles.teamName}>{match.homeTeam}</Text>
                <Text style={styles.vsText}>VS</Text>
                <Text style={styles.teamName}>{match.awayTeam}</Text>
              </View>
              <Text style={styles.leagueName}>{match.leagueName}</Text>
            </View>

            {/* API Prediction Suggestion */}
            {loadingPrediction ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="small" color={Colors.light.primary} />
              </View>
            ) : (
              <>
                {/* Enhanced API Prediction with full details */}
                {apiPrediction && (
                  <View style={styles.apiPredictionCard}>
                    <Text style={styles.apiPredictionTitle}>🤖 AI Prediction</Text>
                    <View style={styles.apiPredictionContent}>
                      {/* Winner Prediction */}
                      <View style={styles.predictionRow}>
                        <Text style={styles.predictionLabel}>Winner:</Text>
                        <Text style={styles.apiPredictionText}>
                          {apiPrediction.winner?.name || 'Draw'}
                        </Text>
                      </View>
                      
                      {/* Score Prediction */}
                      {apiPrediction.goals?.home !== null && (
                        <View style={styles.predictionRow}>
                          <Text style={styles.predictionLabel}>Score:</Text>
                          <Text style={styles.apiPredictionScore}>
                            {Math.max(0, apiPrediction.goals.home ?? 0)} - {Math.max(0, apiPrediction.goals.away ?? 0)}
                          </Text>
                        </View>
                      )}
                      
                      {/* Win Probabilities */}
                      {apiPrediction.percent && (
                        <View style={styles.percentContainer}>
                          <View style={styles.percentBar}>
                            <View style={[styles.percentFill, { width: `${apiPrediction.percent.home || 0}%`, backgroundColor: Colors.light.primary }]} />
                            <Text style={styles.percentText}>
                              {apiPrediction.percent.home || 0}% Home
                            </Text>
                          </View>
                          <View style={styles.percentBar}>
                            <View style={[styles.percentFill, { width: `${apiPrediction.percent.draw || 0}%`, backgroundColor: '#999' }]} />
                            <Text style={styles.percentText}>
                              {apiPrediction.percent.draw || 0}% Draw
                            </Text>
                          </View>
                          <View style={styles.percentBar}>
                            <View style={[styles.percentFill, { width: `${apiPrediction.percent.away || 0}%`, backgroundColor: Colors.light.secondary }]} />
                            <Text style={styles.percentText}>
                              {apiPrediction.percent.away || 0}% Away
                            </Text>
                          </View>
                        </View>
                      )}
                      
                      {/* Advice */}
                      {apiPrediction.advice && (
                        <Text style={styles.apiPredictionAdvice}>
                          💡 {apiPrediction.advice}
                        </Text>
                      )}
                      
                      {/* Both Teams Score */}
                      {apiPrediction.bothTeamsScore && (
                        <View style={styles.btsContainer}>
                          <Text style={styles.btsLabel}>
                            Both Teams Score: {apiPrediction.bothTeamsScore.home && apiPrediction.bothTeamsScore.away ? 'Yes' : 'No'}
                          </Text>
                        </View>
                      )}
                    </View>
                  </View>
                )}

                {/* Prediction Trends - Most Popular */}
                {predictionTrends && predictionTrends.mostPopular && (
                  <View style={styles.trendsCard}>
                    <Text style={styles.trendsTitle}>📊 Most Popular Prediction</Text>
                    <Text style={styles.trendsScore}>
                      {predictionTrends.mostPopular.score}
                    </Text>
                    <Text style={styles.trendsCount}>
                      {predictionTrends.mostPopular.count} {predictionTrends.mostPopular.count === 1 ? 'person' : 'people'} predicted this
                    </Text>
                  </View>
                )}

                {/* Community Predictions - Show Real User Data */}
                {communityPredictions && communityPredictions.total > 0 && (
                  <View style={styles.communityCard}>
                    <Text style={styles.communityTitle}>👥 Community Predictions</Text>
                    <Text style={styles.communityCount}>
                      {communityPredictions.total} {communityPredictions.total === 1 ? 'prediction' : 'predictions'} from real users
                    </Text>
                    
                    {/* Show Individual User Predictions */}
                    {communityPredictions.predictions && communityPredictions.predictions.length > 0 && (
                      <View style={styles.userPredictionsList}>
                        {communityPredictions.predictions.slice(0, 5).map((pred, index) => (
                          <View key={pred.id || index} style={styles.userPredictionItem}>
                            <View style={styles.userPredictionHeader}>
                              {pred.userAvatar ? (
                                <Image 
                                  source={{ uri: pred.userAvatar }} 
                                  style={styles.userPredictionAvatar}
                                />
                              ) : (
                                <View style={[styles.userPredictionAvatar, styles.avatarPlaceholder]}>
                                  <Text style={styles.avatarInitial}>
                                    {(pred.userName || 'U')[0].toUpperCase()}
                                  </Text>
                                </View>
                              )}
                              <Text style={styles.userPredictionName} numberOfLines={1}>
                                {pred.userName || 'Anonymous'}
                              </Text>
                            </View>
                            <View style={styles.userPredictionScore}>
                              <Text style={styles.userPredictionScoreText}>
                                {pred.homeScore} - {pred.awayScore}
                              </Text>
                              {pred.points !== null && pred.points > 0 && (
                                <View style={styles.pointsBadge}>
                                  <Text style={styles.pointsBadgeText}>+{pred.points}pts</Text>
                                </View>
                              )}
                              {pred.isCorrect === true && (
                                <Ionicons name="checkmark-circle" size={16} color="#4CAF50" />
                              )}
                              {pred.isCorrect === false && (
                                <Ionicons name="close-circle" size={16} color="#f44336" />
                              )}
                            </View>
                          </View>
                        ))}
                        {communityPredictions.total > 5 && (
                          <Text style={styles.morePredictionsText}>
                            +{communityPredictions.total - 5} more predictions
                          </Text>
                        )}
                      </View>
                    )}
                    
                    {/* Show Score Groups Summary */}
                    {communityPredictions.scoreGroups && communityPredictions.scoreGroups.length > 0 && (
                      <View style={styles.scoreGroupsContainer}>
                        <Text style={styles.scoreGroupsTitle}>Most Popular Predictions</Text>
                        {communityPredictions.scoreGroups.slice(0, 3).map((group, index) => (
                          <View key={index} style={styles.scoreGroup}>
                            <Text style={styles.scoreGroupScore}>{group.score}</Text>
                            <Text style={styles.scoreGroupCount}>
                              {group.count} {group.count === 1 ? 'person' : 'people'}
                            </Text>
                          </View>
                        ))}
                      </View>
                    )}
                  </View>
                )}

                {/* Existing Prediction */}
                {existingPrediction && (
                  <View style={styles.existingPredictionCard}>
                    <Text style={styles.existingPredictionTitle}>Your Current Prediction</Text>
                    <Text style={styles.existingPredictionScore}>
                      {existingPrediction.homeScore} - {existingPrediction.awayScore}
                    </Text>
                  </View>
                )}

                {/* Score Input */}
                <View style={styles.inputSection}>
                  <Text style={styles.inputLabel}>Predict the Score</Text>
                  <View style={styles.scoreInputContainer}>
                    <View style={styles.scoreInputWrapper}>
                      <Text style={styles.teamLabel}>{match.homeTeam}</Text>
                      <TextInput
                        style={styles.scoreInput}
                        value={homeScore}
                        onChangeText={setHomeScore}
                        keyboardType="number-pad"
                        placeholder="0"
                        maxLength={2}
                        placeholderTextColor={Colors.light.subtleText}
                      />
                    </View>
                    <Text style={styles.separator}>-</Text>
                    <View style={styles.scoreInputWrapper}>
                      <Text style={styles.teamLabel}>{match.awayTeam}</Text>
                      <TextInput
                        style={styles.scoreInput}
                        value={awayScore}
                        onChangeText={setAwayScore}
                        keyboardType="number-pad"
                        placeholder="0"
                        maxLength={2}
                        placeholderTextColor={Colors.light.subtleText}
                      />
                    </View>
                  </View>
                </View>

                {/* Quick Select Buttons */}
                <View style={styles.quickSelectSection}>
                  <Text style={styles.quickSelectLabel}>Quick Select</Text>
                  <View style={styles.quickSelectButtons}>
                    <TouchableOpacity
                      style={styles.quickSelectButton}
                      onPress={() => handleQuickSelect(1, 0)}
                    >
                      <Text style={styles.quickSelectText}>1-0</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.quickSelectButton}
                      onPress={() => handleQuickSelect(2, 1)}
                    >
                      <Text style={styles.quickSelectText}>2-1</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.quickSelectButton}
                      onPress={() => handleQuickSelect(1, 1)}
                    >
                      <Text style={styles.quickSelectText}>1-1</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.quickSelectButton}
                      onPress={() => handleQuickSelect(0, 0)}
                    >
                      <Text style={styles.quickSelectText}>0-0</Text>
                    </TouchableOpacity>
                    {apiPrediction?.goals?.home !== null && (
                      <TouchableOpacity
                        style={[styles.quickSelectButton, styles.useApiButton]}
                        onPress={() => {
                          const apiHome = Math.max(0, apiPrediction.goals.home ?? 0);
                          const apiAway = Math.max(0, apiPrediction.goals.away ?? 0);
                          handleQuickSelect(apiHome, apiAway);
                        }}
                      >
                        <Text style={styles.quickSelectText}>Use AI</Text>
                      </TouchableOpacity>
                    )}
                    {predictionTrends?.mostPopular && (
                      <TouchableOpacity
                        style={[styles.quickSelectButton, styles.trendButton]}
                        onPress={() => {
                          const [home, away] = predictionTrends.mostPopular.score.split('-').map(Number);
                          handleQuickSelect(home, away);
                        }}
                      >
                        <Text style={styles.quickSelectText}>Popular</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                </View>
              </>
            )}
          </ScrollView>

          {/* Submit Button */}
          <View style={styles.footer}>
            <TouchableOpacity
              style={[styles.submitButton, loading && styles.submitButtonDisabled]}
              onPress={handleSubmit}
              disabled={loading || !homeScore || !awayScore}
            >
              {loading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.submitButtonText}>
                  {existingPrediction ? 'Update Prediction' : 'Submit Prediction'}
                </Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContainer: {
    backgroundColor: Colors.light.background,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '90%',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: Colors.light.inputBorder,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: Colors.light.text,
  },
  closeButton: {
    padding: 4,
  },
  content: {
    padding: 20,
  },
  matchInfo: {
    alignItems: 'center',
    marginBottom: 20,
  },
  teamContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  teamName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: Colors.light.text,
    marginHorizontal: 10,
  },
  vsText: {
    fontSize: 14,
    color: Colors.light.subtleText,
  },
  leagueName: {
    fontSize: 14,
    color: Colors.light.subtleText,
  },
  loadingContainer: {
    padding: 20,
    alignItems: 'center',
  },
  apiPredictionCard: {
    backgroundColor: Colors.light.cardBackground,
    borderRadius: 12,
    padding: 15,
    marginBottom: 20,
    borderLeftWidth: 4,
    borderLeftColor: Colors.light.primary,
  },
  apiPredictionTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: Colors.light.primary,
    marginBottom: 8,
  },
  apiPredictionContent: {
    marginTop: 8,
  },
  apiPredictionText: {
    fontSize: 16,
    color: Colors.light.text,
    marginBottom: 4,
  },
  apiPredictionScore: {
    fontSize: 18,
    fontWeight: 'bold',
    color: Colors.light.primary,
    marginBottom: 4,
  },
  apiPredictionAdvice: {
    fontSize: 12,
    color: Colors.light.subtleText,
    fontStyle: 'italic',
    marginTop: 4,
  },
  existingPredictionCard: {
    backgroundColor: Colors.light.cardBackground,
    borderRadius: 12,
    padding: 15,
    marginBottom: 20,
    borderWidth: 2,
    borderColor: Colors.light.primary,
  },
  existingPredictionTitle: {
    fontSize: 12,
    color: Colors.light.subtleText,
    marginBottom: 4,
  },
  existingPredictionScore: {
    fontSize: 24,
    fontWeight: 'bold',
    color: Colors.light.primary,
  },
  inputSection: {
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.light.text,
    marginBottom: 15,
  },
  scoreInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
  },
  scoreInputWrapper: {
    alignItems: 'center',
    flex: 1,
  },
  teamLabel: {
    fontSize: 14,
    color: Colors.light.subtleText,
    marginBottom: 8,
    textAlign: 'center',
  },
  scoreInput: {
    width: 80,
    height: 80,
    borderWidth: 2,
    borderColor: Colors.light.primary,
    borderRadius: 12,
    fontSize: 32,
    fontWeight: 'bold',
    textAlign: 'center',
    color: Colors.light.text,
    backgroundColor: Colors.light.cardBackground,
  },
  separator: {
    fontSize: 32,
    fontWeight: 'bold',
    color: Colors.light.text,
    marginHorizontal: 20,
  },
  quickSelectSection: {
    marginBottom: 20,
  },
  quickSelectLabel: {
    fontSize: 14,
    color: Colors.light.subtleText,
    marginBottom: 10,
  },
  quickSelectButtons: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  quickSelectButton: {
    backgroundColor: Colors.light.cardBackground,
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.light.inputBorder,
  },
  useApiButton: {
    backgroundColor: Colors.light.primary + '20',
    borderColor: Colors.light.primary,
  },
  trendButton: {
    backgroundColor: '#4CAF50' + '20',
    borderColor: '#4CAF50',
  },
  quickSelectText: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.light.text,
  },
  predictionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  predictionLabel: {
    fontSize: 14,
    color: Colors.light.subtleText,
    fontWeight: '600',
  },
  percentContainer: {
    marginTop: 12,
    marginBottom: 8,
  },
  percentBar: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
    height: 20,
    backgroundColor: Colors.light.inputBorder,
    borderRadius: 10,
    overflow: 'hidden',
  },
  percentFill: {
    height: '100%',
    borderRadius: 10,
  },
  percentText: {
    position: 'absolute',
    left: 8,
    fontSize: 11,
    fontWeight: '600',
    color: '#fff',
    zIndex: 1,
  },
  btsContainer: {
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: Colors.light.inputBorder,
  },
  btsLabel: {
    fontSize: 12,
    color: Colors.light.subtleText,
  },
  trendsCard: {
    backgroundColor: Colors.light.cardBackground,
    borderRadius: 12,
    padding: 15,
    marginBottom: 20,
    borderLeftWidth: 4,
    borderLeftColor: '#4CAF50',
  },
  trendsTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#4CAF50',
    marginBottom: 8,
  },
  trendsScore: {
    fontSize: 24,
    fontWeight: 'bold',
    color: Colors.light.text,
    marginBottom: 4,
  },
  trendsCount: {
    fontSize: 12,
    color: Colors.light.subtleText,
  },
  communityCard: {
    backgroundColor: Colors.light.cardBackground,
    borderRadius: 12,
    padding: 15,
    marginBottom: 20,
  },
  communityTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: Colors.light.text,
    marginBottom: 4,
  },
  userPredictionsList: {
    marginTop: 12,
    marginBottom: 12,
  },
  userPredictionItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 8,
    backgroundColor: Colors.light.background,
    marginBottom: 6,
  },
  userPredictionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  userPredictionAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    marginRight: 8,
  },
  avatarPlaceholder: {
    backgroundColor: Colors.light.primary + '30',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarInitial: {
    color: Colors.light.primary,
    fontWeight: 'bold',
    fontSize: 14,
  },
  userPredictionName: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.light.text,
    flex: 1,
  },
  userPredictionScore: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  userPredictionScoreText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: Colors.light.text,
  },
  pointsBadge: {
    backgroundColor: '#4CAF50',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 10,
  },
  pointsBadgeText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: 'bold',
  },
  morePredictionsText: {
    fontSize: 12,
    color: Colors.light.subtleText,
    textAlign: 'center',
    marginTop: 8,
    fontStyle: 'italic',
  },
  scoreGroupsTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.light.subtleText,
    marginTop: 8,
    marginBottom: 8,
  },
  communityCount: {
    fontSize: 12,
    color: Colors.light.subtleText,
    marginBottom: 12,
  },
  scoreGroupsContainer: {
    flexDirection: 'row',
    gap: 8,
  },
  scoreGroup: {
    flex: 1,
    backgroundColor: Colors.light.background,
    borderRadius: 8,
    padding: 10,
    alignItems: 'center',
  },
  scoreGroupScore: {
    fontSize: 18,
    fontWeight: 'bold',
    color: Colors.light.text,
    marginBottom: 4,
  },
  scoreGroupCount: {
    fontSize: 11,
    color: Colors.light.subtleText,
  },
  userPredictionsList: {
    marginTop: 12,
    marginBottom: 12,
  },
  userPredictionItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 8,
    backgroundColor: Colors.light.background,
    marginBottom: 6,
  },
  userPredictionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  userPredictionAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    marginRight: 8,
  },
  avatarPlaceholder: {
    backgroundColor: Colors.light.primary + '30',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarInitial: {
    color: Colors.light.primary,
    fontWeight: 'bold',
    fontSize: 14,
  },
  userPredictionName: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.light.text,
    flex: 1,
  },
  userPredictionScore: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  userPredictionScoreText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: Colors.light.text,
  },
  pointsBadge: {
    backgroundColor: '#4CAF50',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 10,
  },
  pointsBadgeText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: 'bold',
  },
  morePredictionsText: {
    fontSize: 12,
    color: Colors.light.subtleText,
    textAlign: 'center',
    marginTop: 8,
    fontStyle: 'italic',
  },
  scoreGroupsTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.light.subtleText,
    marginTop: 8,
    marginBottom: 8,
  },
  footer: {
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: Colors.light.inputBorder,
  },
  submitButton: {
    backgroundColor: Colors.light.primary,
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  submitButtonDisabled: {
    opacity: 0.6,
  },
  submitButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
});

export default PredictionModal;

