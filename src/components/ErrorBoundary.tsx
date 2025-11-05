// 📄 ErrorBoundary.tsx — Error boundary component that catches React errors and displays user-friendly error screens.

import React, { Component, ErrorInfo, ReactNode } from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { Title, Body, Caption } from './ui/Text';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error?: Error;
}

/**
 * Error boundary component that catches React errors and displays user-friendly error screens.
 * Provides fallback UI when child components throw errors during rendering.
 */
class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false };
  }

  /**
   * Updates component state when an error occurs in child components.
   */
  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  /**
   * Logs error information when an error is caught by the boundary.
   */
  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('🚨 ErrorBoundary caught:', error, errorInfo);
  }

  /**
   * Resets the error state to allow the component to re-render normally.
   */
  handleRetry = () => {
    this.setState({ hasError: false, error: undefined });
  };

  render() {
    if (this.state.hasError) {
      // Show custom fallback UI if available
      if (this.props.fallback) {
        return this.props.fallback;
      }

      // Default error screen
      return (
        <View style={styles.container}>
          <Title size="xl" color="error" style={styles.title}>🚨 An Error Occurred</Title>
          <Body color="secondary" style={styles.message}>
            An unexpected error occurred in the application. Please try again.
          </Body>
          {__DEV__ && this.state.error && (
            <Caption color="tertiary" style={styles.errorDetails}>
              Error: {this.state.error.message}
            </Caption>
          )}
          <TouchableOpacity style={styles.retryButton} onPress={this.handleRetry}>
            <Body color="inverse" style={styles.retryButtonText}>🔄 Try Again</Body>
          </TouchableOpacity>
        </View>
      );
    }

    return this.props.children;
  }
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#f5f5f5',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#d32f2f',
    marginBottom: 16,
    textAlign: 'center',
  },
  message: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 24,
  },
  errorDetails: {
    fontSize: 12,
    color: '#999',
    textAlign: 'center',
    marginBottom: 24,
    fontFamily: 'monospace',
  },
  retryButton: {
    backgroundColor: '#2196F3',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  retryButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '500',
  },
});

export default ErrorBoundary;
