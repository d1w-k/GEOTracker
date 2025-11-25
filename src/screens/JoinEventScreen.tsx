// 📄 JoinEventScreen.tsx — Screen for event code entry and validation with modern UI.

/**
 * JOIN EVENT SCREEN - Event Code Entry and Validation
 * 
 * This screen allows users to join events with unique event codes.
 * Uses Geo Tracks colors (#D96C05, black, white).
 * 
 * Features:
 * - Event code entry and validation
 * - Error handling and user feedback
 * - Easy testing with test codes
 * - Modern and user-friendly UI
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  TextInput,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useI18n } from '../i18n/index';
import { EventService } from '../services/EventService';
import { EventInfo, EventStatus, EventValidationResponse } from '../types/EventTypes';
import { useErrorModal } from '../hooks/useErrorModal';

// Modern UI Components
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import Icon from '../components/ui/Icon';
import ErrorModal from '../components/ui/ErrorModal';
import { Title, Caption } from '../components/ui/Text';

// Theme
import { useThemeContext } from '../contexts/ThemeContext';

interface JoinEventScreenProps {
  onEventJoined?: (eventInfo: EventInfo) => void;
  onBack?: () => void;
}

const JoinEventScreen: React.FC<JoinEventScreenProps> = ({ 
  onEventJoined, 
  onBack: _onBack 
}) => {
  const { t } = useI18n();
  const eventService = EventService.getInstance();
  
  // Theme hook
  const { theme } = useThemeContext();
  
  // State
  const [eventCode, setEventCode] = useState('');
  const [isValidating] = useState(false);
  const [isJoining, setIsJoining] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [eventStatus, setEventStatus] = useState<EventStatus | null>(null);
  const [currentEvent, setCurrentEvent] = useState<EventInfo | null>(null);
  
  // Error Modal Hook
  const { modalState, hideModal, showError } = useErrorModal();
  

  // Listen to event service status
  useEffect(() => {
    const statusListener = (status: EventStatus) => {
      setEventStatus(status);
      setCurrentEvent(status.eventInfo || null);
    };

    const eventListener = (event: EventInfo | null) => {
      setCurrentEvent(event);
    };

    // Get current status
    const initialStatus = eventService.getEventStatus();
    setEventStatus(initialStatus);
    setCurrentEvent(initialStatus.eventInfo || null);

    // Register listeners
    const removeStatusListener = eventService.addStatusListener(statusListener);
    const removeEventListener = eventService.addEventListener(eventListener);

    return () => {
      removeStatusListener();
      removeEventListener();
    };
  }, [eventService]);

  // Handle navigation when event is already joined (useEffect to avoid setState during render)
  useEffect(() => {
    if (eventStatus?.isJoined && currentEvent && onEventJoined) {
      // Use setTimeout to ensure this runs after render
      const timer = setTimeout(() => {
        onEventJoined(currentEvent);
      }, 0);
      return () => clearTimeout(timer);
    }
  }, [eventStatus?.isJoined, currentEvent, onEventJoined]);

  // Join Virtual Event with event code
  const handleJoinVirtualEvent = async (): Promise<void> => {
    if (!eventCode.trim()) {
      showError(t('event.eventCodeRequired'));
      return;
    }

    setIsJoining(true);
    setError(null);

    try {
      const response: EventValidationResponse = await eventService.joinVirtualEvent(eventCode.trim());
      
      if (response.success) {
        // Directly navigate to home screen (start tracking page)
        if (onEventJoined && currentEvent) {
          onEventJoined(currentEvent);
        }
        setEventCode(''); // Clear input
      } else {
        const errorMessage = response.error?.message || t('event.joinError');
        showError(errorMessage);
      }
    } catch (err) {
      console.error('Join virtual event error:', err);
      showError(t('event.joinError'));
    } finally {
      setIsJoining(false);
    }
  };

  // If already joined to event, show loading state while navigating
  if (eventStatus?.isJoined && currentEvent) {
    return null; // useEffect will handle navigation
  }

  // Event code entry screen
  return (
    <>
      <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.backgroundPrimary }]} edges={['top', 'bottom']}>
        <KeyboardAvoidingView 
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.keyboardView}
        >
          <ScrollView 
            style={styles.scrollView} 
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            {/* Logo */}
            <View style={styles.logoContainer}>
              <Image 
                source={require('../../assets/logo.png')} 
                style={styles.logo}
                resizeMode="contain"
              />
            </View>

            {/* Card Container */}
            <Card variant="elevated" style={[styles.mainCard, { backgroundColor: theme.colors.surfacePrimary }]}>
              {/* Card Header */}
              <View style={styles.cardHeader}>
                <Title size="xl" color="primary" style={[styles.cardTitle, { color: '#FFFFFF' }]}>
                  {t('event.accessCode')}
                </Title>
                <Caption color="secondary" style={[styles.cardDescription, { color: '#8F8F8F' }]}>
                  {t('event.accessCodeDescription')}
                </Caption>
              </View>

              {/* Card Content */}
              <View style={styles.cardContent}>
                {/* Info Box */}
                <Card variant="outlined" style={[styles.infoBox, { backgroundColor: '#0D0D0D', borderColor: theme.colors.borderLight }]}>
                  <Caption color="secondary" style={[styles.infoText, { color: '#8F8F8F' }]}>
                    {t('event.accessCodeInfo')}
                  </Caption>
                </Card>

                {/* Form */}
                <View style={styles.formContainer}>
                  <View style={styles.inputContainer}>
                    <View style={[styles.inputWrapper, { borderColor: error ? theme.colors.error : theme.colors.borderMedium, backgroundColor: '#0D0D0D' }]}>
                      <View style={[styles.inputIconContainer, { backgroundColor: '#0D0D0D' }]}>
                        <Icon name="lock" size="sm" color={theme.colors.textTertiary} style={styles.inputIcon} />
                      </View>
                      <TextInput
                        style={[
                          styles.textInput,
                          { 
                            color: theme.colors.textPrimary,
                            backgroundColor: '#0D0D0D'
                          },
                          error && styles.textInputError
                        ]}
                        placeholder={t('event.enterCode')}
                        placeholderTextColor={theme.colors.textTertiary}
                        value={eventCode}
                        onChangeText={(text) => {
                          setEventCode(text);
                          setError(null);
                        }}
                        autoCapitalize="none"
                        autoCorrect={false}
                        maxLength={100}
                        editable={!isValidating && !isJoining}
                      />
                    </View>
                    {error && (
                      <Caption color="error" style={styles.errorText}>
                        <Icon name="error" size="sm" style={styles.iconSpacing} />
                        {error}
                      </Caption>
                    )}
                  </View>

                  {/* Access Event Button */}
                  <Button
                    title={t('event.accessEvent')}
                    variant="primary"
                    size="large"
                    onPress={handleJoinVirtualEvent}
                    disabled={!eventCode.trim() || isValidating || isJoining}
                    loading={isValidating || isJoining}
                    fullWidth
                    style={styles.accessButton}
                    textStyle={{ color: '#FFFFFF' }}
                  />
                </View>
              </View>
            </Card>

            {/* Help Text */}
            <Caption color="secondary" style={[styles.helpText, { color: '#8F8F8F' }]}>
              {t('event.needHelp')}
            </Caption>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
      
      {/* Error Modal */}
      <ErrorModal
        visible={modalState.visible}
        title={modalState.title}
        message={modalState.message}
        type={modalState.type}
        onClose={hideModal}
        showRetry={modalState.showRetry}
        onRetry={modalState.onRetry}
        retryText={modalState.retryText}
        closeText={modalState.closeText}
      />
    </>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  iconSpacing: {
    marginRight: 8,
  },
  keyboardView: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'flex-start',
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 16,
    minHeight: '100%',
  },
  logoContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
    paddingHorizontal: 20,
  },
  logo: {
    width: 120,
    height: 120,
  },
  mainCard: {
    borderRadius: 12,
    padding: 24,
    marginBottom: 16,
  },
  cardHeader: {
    marginBottom: 24,
    gap: 8,
  },
  cardTitle: {
    fontSize: 24,
    fontWeight: '700',
    marginBottom: 4,
  },
  cardDescription: {
    fontSize: 14,
    lineHeight: 20,
  },
  cardContent: {
    gap: 16,
  },
  infoBox: {
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
  },
  infoText: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
  formContainer: {
    gap: 16,
  },
  inputContainer: {
    gap: 8,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    minHeight: 48,
  },
  inputIconContainer: {
    paddingRight: 12,
  },
  inputIcon: {
    // Icon styling
  },
  textInput: {
    flex: 1,
    fontSize: 16,
    paddingVertical: 12,
  },
  textInputError: {
    borderColor: '#DC3545',
  },
  errorText: {
    fontSize: 14,
    marginTop: 4,
  },
  accessButton: {
    minHeight: 48,
  },
  helpText: {
    fontSize: 14,
    textAlign: 'center',
    marginTop: 8,
  },
  header: {
    alignItems: 'center',
    marginBottom: 24,
    paddingTop: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
  buttonContainer: {
    marginTop: 20,
    marginBottom: 20,
    gap: 12,
  },
  joinButton: {
    backgroundColor: '#D96C05',
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
    marginBottom: 0,
    shadowColor: '#D96C05',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  virtualButton: {
    backgroundColor: '#6C757D',
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
    marginBottom: 0,
    shadowColor: '#6C757D',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  joinButtonDisabled: {
    backgroundColor: '#6C757D',
    shadowOpacity: 0.1,
  },
  joinButtonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  joinButtonSubtext: {
    color: '#FFFFFF',
    fontSize: 14,
    opacity: 0.9,
  },
  eventInfoCard: {
    marginBottom: 20,
  },
  eventInfoLabel: {
    marginBottom: 8,
  },
  activeStatus: {
    color: '#28A745',
  },
  inactiveStatus: {
    color: '#DC3545',
  },
  statusCard: {
    marginBottom: 20,
  },
  statusTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#155724',
    marginBottom: 4,
  },
  statusDescription: {
    fontSize: 14,
    color: '#155724',
  },
  actionButtons: {
    gap: 12,
    marginBottom: 20,
  },
  liveMapButton: {
    backgroundColor: '#007BFF',
    borderRadius: 8,
    padding: 16,
    alignItems: 'center',
  },
  liveMapButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  leaveButton: {
    backgroundColor: '#DC3545',
    borderRadius: 8,
    padding: 16,
    alignItems: 'center',
  },
  leaveButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  testCard: {
    marginBottom: 20,
  },
  testTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#856404',
    marginBottom: 12,
  },
  testCodeButton: {
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    padding: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#FFEAA7',
  },
  testCodeText: {
    fontSize: 14,
    color: '#856404',
    textAlign: 'center',
  },
  
  // Old back button (keeping for compatibility)
  backButton: {
    backgroundColor: '#6C757D',
    borderRadius: 8,
    padding: 16,
    alignItems: 'center',
    marginTop: 20,
  },
  backButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default JoinEventScreen;
