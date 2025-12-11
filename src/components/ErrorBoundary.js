/**
 * Error Boundary Component
 * Catches React errors and displays a fallback UI
 * Works without ThemeProvider to catch errors at the root level
 */
import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, useColorScheme } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../constants/Colors';

class ErrorBoundaryClass extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null, errorInfo: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true };
  }

  componentDidCatch(error, errorInfo) {
    console.error('ErrorBoundary caught an error:', error, errorInfo);
    this.setState({
      error,
      errorInfo,
    });
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null, errorInfo: null });
  };

  render() {
    if (this.state.hasError) {
      return (
        <ErrorFallback 
          error={this.state.error}
          onReset={this.handleReset}
          colorScheme={this.props.colorScheme}
        />
      );
    }

    return this.props.children;
  }
}

const ErrorFallback = ({ error, onReset, colorScheme }) => {
  // Use system color scheme if ThemeProvider is not available
  const scheme = colorScheme || 'light';
  const theme = Colors[scheme] || Colors.light;

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <Ionicons name="alert-circle" size={64} color={theme.error} />
      <Text style={[styles.title, { color: theme.text }]}>Something went wrong</Text>
      <Text style={[styles.message, { color: theme.subtleText }]}>
        {error?.message || 'An unexpected error occurred'}
      </Text>
      <TouchableOpacity
        style={[styles.button, { backgroundColor: theme.primary }]}
        onPress={onReset}
      >
        <Text style={styles.buttonText}>Try Again</Text>
      </TouchableOpacity>
    </View>
  );
};

// Wrapper component - works with ThemeProvider (now moved inside in _layout.tsx)
export const ErrorBoundary = ({ children }) => {
  // Use system color scheme as fallback (ThemeProvider is now above ErrorBoundary)
  const colorScheme = useColorScheme() || 'light';
  
  return (
    <ErrorBoundaryClass colorScheme={colorScheme}>
      {children}
    </ErrorBoundaryClass>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginTop: 20,
    marginBottom: 10,
  },
  message: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 30,
  },
  button: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default ErrorBoundary;
