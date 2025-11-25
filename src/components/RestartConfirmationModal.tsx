// 📄 RestartConfirmationModal.tsx — Simple modal for restart confirmation.

import React from 'react';
import { GeneralModal } from './ui/GeneralModal';
import { useI18n } from '../i18n/index';

interface RestartConfirmationModalProps {
  visible: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

/**
 * Modal for confirming tracker restart when settings change
 */
export const RestartConfirmationModal: React.FC<RestartConfirmationModalProps> = ({
  visible,
  onConfirm,
  onCancel,
}) => {
  const { t } = useI18n();

  return (
    <GeneralModal
      visible={visible}
      title={t('settings.restartRequired') || 'Restart Required'}
      message={t('settings.restartConfirmationMessage') || 'This setting change requires restart. Do you want to restart now?'}
      type="warning"
      showCloseButton={true}
      closeOnBackdrop={false}
      size="medium"
      onClose={onCancel}
      showRetry={true}
      onRetry={onConfirm}
      retryText={t('common.yes') || 'Yes'}
      closeText={t('common.cancel') || 'Cancel'}
    />
  );
};

