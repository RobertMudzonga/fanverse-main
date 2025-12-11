// src/components/AuthModal.js
// Tabbed Sign In/Sign Up Modal Component

import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, ActivityIndicator, Alert, Modal, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../constants/Colors';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';

const AuthModal = ({ visible, onClose }) => {
  const { theme } = useTheme();
  const { signIn, signUp, signInWithGoogle } = useAuth();
  const [activeTab, setActiveTab] = useState('signin'); // 'signin' or 'signup'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSignIn = async () => {
    if (!email.trim() || !password.trim()) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }

    setLoading(true);
    try {
      const result = await signIn(email, password);
      if (result.success) {
        Alert.alert('Success', 'Signed in successfully!');
        onClose();
        setEmail('');
        setPassword('');
      } else {
        Alert.alert('Sign-in Failed', result.error || 'An error occurred during sign in');
      }
    } catch (error) {
      console.error('Sign-in error:', error);
      Alert.alert('Sign-in Failed', error.message || 'An error occurred during sign in');
    } finally {
      setLoading(false);
    }
  };

  const handleSignUp = async () => {
    if (!username.trim() || !email.trim() || !password.trim()) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }

    if (password.length < 6) {
      Alert.alert('Error', 'Password must be at least 6 characters');
      return;
    }

    setLoading(true);
    try {
      const result = await signUp(email, password, username);
      if (result.success) {
        Alert.alert('Success', 'Account created successfully!');
        onClose();
        setEmail('');
        setPassword('');
        setUsername('');
      } else {
        Alert.alert('Sign-up Failed', result.error || 'An error occurred during sign up');
      }
    } catch (error) {
      console.error('Sign-up error:', error);
      Alert.alert('Sign-up Failed', error.message || 'An error occurred during sign up');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setLoading(true);
    try {
      const result = await signInWithGoogle();
      if (result.success) {
        Alert.alert('Success', 'Signed in with Google!');
        onClose();
      } else {
        Alert.alert('Google Sign-in Failed', result.error || 'Failed to sign in with Google');
      }
    } catch (error) {
      console.error('Google sign-in error:', error);
      Alert.alert('Error', error.message || 'Failed to sign in with Google');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View style={[styles.modalContent, { backgroundColor: theme.cardBackground }]}>
          {/* Header */}
          <View style={[styles.modalHeader, { borderBottomColor: theme.inputBorder }]}>
            <Text style={[styles.modalTitle, { color: theme.text }]}>Welcome to FanVerse</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <Ionicons name="close" size={24} color={theme.text} />
            </TouchableOpacity>
          </View>

          {/* Tabs */}
          <View style={[styles.tabContainer, { borderBottomColor: theme.inputBorder }]}>
            <TouchableOpacity
              style={[styles.tab, activeTab === 'signin' && [styles.activeTab, { borderBottomColor: theme.primary }]]}
              onPress={() => setActiveTab('signin')}
            >
              <Text style={[styles.tabText, { color: theme.subtleText }, activeTab === 'signin' && [styles.activeTabText, { color: theme.primary }]]}>
                Sign In
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.tab, activeTab === 'signup' && [styles.activeTab, { borderBottomColor: theme.primary }]]}
              onPress={() => setActiveTab('signup')}
            >
              <Text style={[styles.tabText, { color: theme.subtleText }, activeTab === 'signup' && [styles.activeTabText, { color: theme.primary }]]}>
                Sign Up
              </Text>
            </TouchableOpacity>
          </View>

          {/* Content */}
          <View style={styles.content}>
            {activeTab === 'signin' ? (
              <>
                <TextInput
                  style={[styles.input, { backgroundColor: theme.background, color: theme.text, borderColor: theme.inputBorder }]}
                  placeholder="Email"
                  placeholderTextColor={theme.placeholderText}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  value={email}
                  onChangeText={setEmail}
                  editable={!loading}
                />
                <TextInput
                  style={[styles.input, { backgroundColor: theme.background, color: theme.text, borderColor: theme.inputBorder }]}
                  placeholder="Password"
                  placeholderTextColor={theme.placeholderText}
                  secureTextEntry
                  value={password}
                  onChangeText={setPassword}
                  editable={!loading}
                />
                <TouchableOpacity
                  style={[styles.button, { backgroundColor: theme.primary }, loading && styles.buttonDisabled]}
                  onPress={handleSignIn}
                  disabled={loading}
                >
                  {loading ? (
                    <ActivityIndicator color="#fff" />
                  ) : (
                    <Text style={styles.buttonText}>Sign In</Text>
                  )}
                </TouchableOpacity>

                <View style={styles.divider}>
                  <View style={[styles.dividerLine, { backgroundColor: theme.inputBorder }]} />
                  <Text style={[styles.dividerText, { color: theme.subtleText }]}>OR</Text>
                  <View style={[styles.dividerLine, { backgroundColor: theme.inputBorder }]} />
                </View>

                <TouchableOpacity
                  style={[styles.googleButton, { backgroundColor: theme.cardBackground, borderColor: theme.inputBorder }, loading && styles.buttonDisabled]}
                  onPress={handleGoogleSignIn}
                  disabled={loading}
                >
                  <Ionicons name="logo-google" size={20} color="#4285F4" />
                  <Text style={[styles.googleButtonText, { color: theme.text }]}>Sign in with Google</Text>
                </TouchableOpacity>
              </>
            ) : (
              <>
                <TextInput
                  style={[styles.input, { backgroundColor: theme.background, color: theme.text, borderColor: theme.inputBorder }]}
                  placeholder="Username"
                  placeholderTextColor={theme.placeholderText}
                  autoCapitalize="none"
                  value={username}
                  onChangeText={setUsername}
                  editable={!loading}
                />
                <TextInput
                  style={[styles.input, { backgroundColor: theme.background, color: theme.text, borderColor: theme.inputBorder }]}
                  placeholder="Email"
                  placeholderTextColor={theme.placeholderText}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  value={email}
                  onChangeText={setEmail}
                  editable={!loading}
                />
                <TextInput
                  style={[styles.input, { backgroundColor: theme.background, color: theme.text, borderColor: theme.inputBorder }]}
                  placeholder="Password (min. 6 characters)"
                  placeholderTextColor={theme.placeholderText}
                  secureTextEntry
                  value={password}
                  onChangeText={setPassword}
                  editable={!loading}
                />
                <TouchableOpacity
                  style={[styles.button, { backgroundColor: theme.primary }, loading && styles.buttonDisabled]}
                  onPress={handleSignUp}
                  disabled={loading}
                >
                  {loading ? (
                    <ActivityIndicator color="#fff" />
                  ) : (
                    <Text style={styles.buttonText}>Sign Up</Text>
                  )}
                </TouchableOpacity>

                <View style={styles.divider}>
                  <View style={[styles.dividerLine, { backgroundColor: theme.inputBorder }]} />
                  <Text style={[styles.dividerText, { color: theme.subtleText }]}>OR</Text>
                  <View style={[styles.dividerLine, { backgroundColor: theme.inputBorder }]} />
                </View>

                <TouchableOpacity
                  style={[styles.googleButton, { backgroundColor: theme.cardBackground, borderColor: theme.inputBorder }, loading && styles.buttonDisabled]}
                  onPress={handleGoogleSignIn}
                  disabled={loading}
                >
                  <Ionicons name="logo-google" size={20} color="#4285F4" />
                  <Text style={[styles.googleButtonText, { color: theme.text }]}>Sign up with Google</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    borderRadius: 20,
    width: '90%',
    maxWidth: 400,
    maxHeight: '90%',
    ...(Platform.OS === 'web' ? {
      boxShadow: '0px 2px 4px rgba(0, 0, 0, 0.25)',
    } : {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.25,
      shadowRadius: 4,
      elevation: 5,
    }),
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  closeButton: {
    padding: 5,
  },
  tabContainer: {
    flexDirection: 'row',
    borderBottomWidth: 1,
  },
  tab: {
    flex: 1,
    paddingVertical: 15,
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  activeTab: {
    // borderBottomColor set dynamically
  },
  tabText: {
    fontSize: 16,
    fontWeight: '600',
  },
  activeTabText: {
    fontWeight: 'bold',
  },
  content: {
    padding: 20,
  },
  input: {
    borderRadius: 10,
    padding: 15,
    marginBottom: 15,
    fontSize: 16,
    borderWidth: 1,
  },
  button: {
    borderRadius: 10,
    padding: 15,
    alignItems: 'center',
    marginTop: 5,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 20,
  },
  dividerLine: {
    flex: 1,
    height: 1,
  },
  dividerText: {
    marginHorizontal: 15,
    fontSize: 14,
  },
  googleButton: {
    flexDirection: 'row',
    borderRadius: 10,
    padding: 15,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  googleButtonText: {
    marginLeft: 10,
    fontSize: 16,
    fontWeight: '600',
  },
});

export default AuthModal;

