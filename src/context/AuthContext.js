// src/context/AuthContext.js
// Guest Mode Authentication Context
// Users can browse without signing up. Signup required only for interactive features.

import React, { createContext, useState, useEffect, useContext } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '../config/_firebaseConfig';
import { signOut as authSignOut, signInWithEmail, signUpWithEmail, signInWithGoogleFirebase } from '../services/authService';

export const AuthContext = createContext(null);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isGuest, setIsGuest] = useState(true); // Default to guest mode

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setIsGuest(!firebaseUser); // If no Firebase user, user is a guest
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const signIn = async (email, password) => {
    const result = await signInWithEmail(email, password);
    if (result.success) {
      setUser(result.user);
      setIsGuest(false);
    }
    return result;
  };

  const signUp = async (email, password, username) => {
    const result = await signUpWithEmail(email, password, username);
    if (result.success) {
      setUser(result.user);
      setIsGuest(false);
    }
    return result;
  };

  const signInWithGoogle = async () => {
    const result = await signInWithGoogleFirebase();
    if (result.success) {
      setUser(result.user);
      setIsGuest(false);
    }
    return result;
  };

  const signOut = async () => {
    const result = await authSignOut();
    if (result.success) {
      setUser(null);
      setIsGuest(true);
    }
    return result;
  };

  const value = {
    user,
    isGuest,
    loading,
    signIn,
    signUp,
    signInWithGoogle,
    signOut,
    setUser, // To be called after successful login/signup
    setIsGuest,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

