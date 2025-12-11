// app/_layout.tsx
// Root Layout - Wraps entire app with all providers in safe order
// Order: Sentry → ErrorBoundary → Auth → Theme → Query → LocalDB → Router

import React, { useEffect } from 'react';
import { Stack } from 'expo-router';
import { QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from '../src/context/AuthContext';
import { ThemeProvider } from '../src/context/ThemeContext';
import { LocalDBProvider } from '../src/providers/LocalDBProvider';
import ErrorBoundary from '../src/components/ErrorBoundary';
import { queryClient } from '../src/lib/queryClient';
import { initSentry } from '../src/lib/sentry';

export default function RootLayout() {
  // Initialize Sentry on app start
  useEffect(() => {
    initSentry();
  }, []);

  return (
    <ErrorBoundary>
      <AuthProvider>
        <ThemeProvider>
          <QueryClientProvider client={queryClient}>
            <LocalDBProvider>
              <Stack screenOptions={{ headerShown: false }} />
            </LocalDBProvider>
          </QueryClientProvider>
        </ThemeProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}

