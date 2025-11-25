// 📄 useErrorModal.ts — Hook for managing error modal state and providing convenient error display functions.

import { useState, useCallback } from 'react';

export interface ErrorModalState {
  visible: boolean;
  title: string;
  message: string;
  type: 'error' | 'warning' | 'info' | 'success';
  showRetry: boolean;
  onRetry?: () => void;
  retryText: string;
  closeText: string;
}

export interface GeneralModalState extends ErrorModalState {
  children?: React.ReactNode;
  showCloseButton: boolean;
  closeOnBackdrop: boolean;
  size: 'small' | 'medium' | 'large' | 'fullscreen';
  scrollable: boolean;
}

/**
 * Hook for managing error modal state and providing convenient error display functions.
 * Supports different error types and can be used as a general modal hook.
 */
export const useErrorModal = () => {
  const [modalState, setModalState] = useState<ErrorModalState>({
    visible: false,
    title: 'Error',
    message: '',
    type: 'error',
    showRetry: false,
    retryText: 'Try Again',
    closeText: 'OK',
  });

  /**
   * Closes the modal and resets its state.
   * Hides the modal from the user interface.
   */
  const hideModal = useCallback(() => {
    setModalState(prev => ({ ...prev, visible: false }));
  }, []);

  /**
   * Shows an error modal with the specified message and options.
   * Provides retry functionality and customizable text.
   */
  const showError = useCallback((
    message: string,
    title: string = 'Error',
    showRetry: boolean = false,
    onRetry?: () => void,
    retryText: string = 'Try Again',
    closeText: string = 'OK'
  ) => {
    setModalState({
      visible: true,
      title,
      message,
      type: 'error',
      showRetry,
      onRetry,
      retryText,
      closeText,
    });
  }, []);

  // Show warning
  const showWarning = useCallback((
    message: string,
    title: string = 'Warning',
    showRetry: boolean = false,
    onRetry?: () => void,
    retryText: string = 'Try Again',
    closeText: string = 'OK'
  ) => {
    setModalState({
      visible: true,
      title,
      message,
      type: 'warning',
      showRetry,
      onRetry,
      retryText,
      closeText,
    });
  }, []);

  // Show info
  const showInfo = useCallback((
    message: string,
    title: string = 'Info',
    showRetry: boolean = false,
    onRetry?: () => void,
    retryText: string = 'Try Again',
    closeText: string = 'OK'
  ) => {
    setModalState({
      visible: true,
      title,
      message,
      type: 'info',
      showRetry,
      onRetry,
      retryText,
      closeText,
    });
  }, []);

  // Show success
  const showSuccess = useCallback((
    message: string,
    title: string = 'Success',
    showRetry: boolean = false,
    onRetry?: () => void,
    retryText: string = 'Try Again',
    closeText: string = 'OK'
  ) => {
    setModalState({
      visible: true,
      title,
      message,
      type: 'success',
      showRetry,
      onRetry,
      retryText,
      closeText,
    });
  }, []);

  // Show network error
  const showNetworkError = useCallback((
    onRetry?: () => void,
    customMessage?: string
  ) => {
    showError(
      customMessage || 'No internet connection. Please check your connection.',
      'Connection Error',
      true,
      onRetry,
      'Try Again',
      'OK'
    );
  }, [showError]);

  /**
   * Shows an API error modal with retry functionality.
   * Specifically designed for API-related errors with retry options.
   */
  const showApiError = useCallback((
    error: any,
    onRetry?: () => void
  ) => {
    const message = error?.message || error?.toString() || 'Unknown error occurred';
    showError(
      message,
      'API Error',
      true,
      onRetry,
      'Try Again',
      'OK'
    );
  }, [showError]);

  return {
    modalState,
    hideModal,
    showError,
    showWarning,
    showInfo,
    showSuccess,
    showNetworkError,
    showApiError,
  };
};

/**
 * General modal hook for custom modal management.
 * Provides flexible modal state management with customizable content and behavior.
 */
export const useGeneralModal = () => {
  const [modalState, setModalState] = useState<GeneralModalState>({
    visible: false,
    title: 'Modal',
    message: '',
    type: 'custom',
    showRetry: false,
    retryText: 'Try Again',
    closeText: 'OK',
    showCloseButton: true,
    closeOnBackdrop: true,
    size: 'medium',
    scrollable: false,
  });

  // Close modal
  const hideModal = useCallback(() => {
    setModalState(prev => ({ ...prev, visible: false }));
  }, []);

  // Show general modal
  const showModal = useCallback((
    config: Partial<GeneralModalState>
  ) => {
    setModalState(prev => ({
      ...prev,
      ...config,
      visible: true,
    }));
  }, []);

  // Show custom modal
  const showCustomModal = useCallback((
    children: React.ReactNode,
    title?: string,
    size: 'small' | 'medium' | 'large' | 'fullscreen' = 'medium'
  ) => {
    setModalState({
      visible: true,
      title: title || 'Modal',
      message: '',
      type: 'custom',
      showRetry: false,
      retryText: 'Try Again',
      closeText: 'OK',
      showCloseButton: true,
      closeOnBackdrop: true,
      size,
      scrollable: false,
      children,
    });
  }, []);

  return {
    modalState,
    hideModal,
    showModal,
    showCustomModal,
  };
};

export { useGeneralModal };
export default useErrorModal;
