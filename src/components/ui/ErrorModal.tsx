// 📄 ErrorModal.tsx — Specialized modal component for displaying error messages with retry functionality.

import React from 'react';
import GeneralModal from './GeneralModal';

interface ErrorModalProps {
  visible: boolean;
  title?: string;
  message: string;
  onClose: () => void;
  showRetry?: boolean;
  onRetry?: () => void;
  retryText?: string;
  closeText?: string;
  type?: 'error' | 'warning' | 'info' | 'success';
}

/**
 * Renders an error modal with customizable message, retry functionality, and theme integration.
 * Built on top of GeneralModal for consistent behavior.
 */
export const ErrorModal: React.FC<ErrorModalProps> = ({
  visible,
  title = 'Error',
  message,
  onClose,
  showRetry = false,
  onRetry,
  retryText = 'Try Again',
  closeText = 'OK',
  type = 'error',
}) => {
  return (
    <GeneralModal
      visible={visible}
      title={title}
      message={message}
      onClose={onClose}
      showRetry={showRetry}
      onRetry={onRetry}
      retryText={retryText}
      closeText={closeText}
      type={type}
      showCloseButton={true}
      closeOnBackdrop={true}
      size="medium"
      scrollable={false}
    />
  );
};

export default ErrorModal;