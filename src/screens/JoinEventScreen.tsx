// 📄 JoinEventScreen.tsx — Screen for event code entry and validation with modern UI.

/**
 * JOIN EVENT SCREEN - Event Code Entry and Validation
 * 
 * This screen allows users to join events with unique event codes.
 * Uses Geo Tracks colors (#FF6A00, black, white).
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
  Alert,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useI18n } from '../i18n/index';
import { EventService } from '../services/EventService';
import { EventInfo, EventStatus, EventValidationResponse } from '../types/EventTypes';
import { useErrorModal } from '../hooks/useErrorModal';

// Modern UI Components
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import StatusIndicator from '../components/ui/StatusIndicator';
import Icon from '../components/ui/Icon';
import Header from '../components/ui/Header';
import ErrorModal from '../components/ui/ErrorModal';
import { Title, Subtitle, Body, Caption, Label } from '../components/ui/Text';

// Theme
import { useThemeContext } from '../contexts/ThemeContext';
import useResponsive from '../hooks/useResponsive';

interface JoinEventScreenProps {
  onEventJoined?: (eventInfo: EventInfo) => void;
  onBack?: () => void;
}

const JoinEventScreen: React.FC<JoinEventScreenProps> = ({ 
  onEventJoined, 
  onBack 
}) => {
  const { t } = useI18n();
  const eventService = EventService.getInstance();
  
  // Theme and responsive hooks
  const { theme } = useThemeContext();
  const { getResponsiveValue } = useResponsive();
  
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
        Alert.alert(
          t('common.success'),
          t('event.joinSuccess'),
          [
            {
              text: t('common.ok'),
              onPress: () => {
                if (onEventJoined && currentEvent) {
                  onEventJoined(currentEvent);
                }
              }
            }
          ]
        );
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

  // Leave event
  const handleLeaveEvent = async () => {
    console.log('🚪 JoinEventScreen - Starting leave process');
    
    try {
      // Leave from EventService
      const success = await eventService.leaveEvent();
      
      if (success) {
        console.log('✅ Successfully left event');
        
        // Clear state
        setEventStatus(null);
        setCurrentEvent(null);
        
        // Return to main screen
        if (onBack) {
          onBack();
        }
      } else {
        console.log('❌ Leave operation failed');
        showError('Leave operation failed');
      }
    } catch (err) {
      console.error('❌ Leave error:', err);
      showError('Error occurred while leaving: ' + err);
    }
  };

  // Open live map
  const handleOpenLiveMap = () => {
    if (currentEvent) {
      // TODO: Create real live map URL
      const liveMapUrl = `https://geotracks.com/events/${currentEvent.eventId}/live`;
      Alert.alert(
        t('event.liveMap'),
        `${t('event.openLiveMap')}: ${liveMapUrl}`,
        [{ text: t('common.ok') }]
      );
    }
  };

  // If already joined to event, show event information
  if (eventStatus?.isJoined && currentEvent) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.backgroundPrimary }]} edges={['top', 'bottom']}>
        <KeyboardAvoidingView 
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.keyboardView}
        >
          {/* Header with Back Button */}
          <Header 
            title={t('event.eventInfo')}
            onBack={onBack}
            showBackButton={true}
          />
          
          <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
            {/* Content Header */}
            <View style={styles.header}>
              <Title color="primary" align="center" style={styles.title}>
                <Icon name="event" size="md" style={styles.iconSpacing} />
                {t('event.eventInfo')}
              </Title>
              <Subtitle color="secondary" align="center" style={styles.subtitle}>
                {currentEvent.eventName}
              </Subtitle>
            </View>

            {/* Event Information */}
            <Title size="lg" color="primary" style={styles.cardTitle}>
              {t('event.eventInfo')}
            </Title>
            <Card variant="elevated" color="primary" size="lg" style={styles.eventInfoCard}>
              <Label color="secondary" style={styles.eventInfoLabel}>
                {t('event.eventName')}: {currentEvent.eventName}
              </Label>
              <Label color="secondary" style={styles.eventInfoLabel}>
                {t('event.participantName')}: {currentEvent.participantName}
              </Label>
              <Label color="secondary" style={styles.eventInfoLabel}>
                {t('event.bibNumber')}: {currentEvent.bibNumber}
              </Label>
              <Label color="secondary" style={styles.eventInfoLabel}>
                {t('event.trackerId')}: {currentEvent.trackerId}
              </Label>
              <Label color="secondary" style={styles.eventInfoLabel}>
                {t('event.eventId')}: {currentEvent.eventId}
              </Label>
              <Label color="secondary" style={styles.eventInfoLabel}>
                {t('event.isActive')}: 
                <StatusIndicator 
                  status={currentEvent.isActive ? 'success' : 'warning'}
                  size="small"
                  showText
                  text={currentEvent.isActive ? t('event.isActive') : t('event.isInactive')}
                />
              </Label>
            </Card>

            {/* Status Card */}
            <Title size="lg" color="primary" style={styles.cardTitle}>
              {t('event.status')}
            </Title>
            <Card variant="outlined" color={eventStatus.canTrack ? 'success' : 'error'} size="md" style={styles.statusCard}>
              <Title size="lg" color="primary" style={styles.statusTitle}>
                <Icon name={eventStatus.canTrack ? "success" : "error"} size="sm" style={styles.iconSpacing} />
                {t('event.canTrack')}
              </Title>
              <Body color="secondary" style={styles.statusDescription}>
                {eventStatus.canTrack 
                  ? t('event.canTrack') 
                  : t('event.cannotTrack')
                }
              </Body>
            </Card>

            {/* Action Buttons */}
            <View style={styles.actionButtons}>
              <Button
                title={t('event.openLiveMap')}
                icon={<Icon name="map" size="sm" />}
                variant="outline"
                size={getResponsiveValue({ sm: 'medium', md: 'large', default: 'medium' })}
                onPress={handleOpenLiveMap}
                disabled={!eventStatus.canTrack}
                style={styles.liveMapButton}
              />
              
              <Button
                title={t('event.leaveEvent')}
                icon={<Icon name="logout" size="sm" />}
                variant="danger"
                size={getResponsiveValue({ sm: 'medium', md: 'large', default: 'medium' })}
                onPress={handleLeaveEvent}
                style={styles.leaveButton}
              />
            </View>

            {/* Back Button */}
            {onBack && (
              <Button
                title={t('common.back')}
                icon={<Icon name="back" size="sm" />}
                variant="ghost"
                size="medium"
                onPress={onBack}
                style={styles.backButton}
              />
            )}
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    );
  }

  // Event code entry screen
  return (
    <>
      <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.backgroundPrimary }]} edges={['top', 'bottom']}>
        <KeyboardAvoidingView 
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.keyboardView}
        >
          {/* Header with Back Button */}
          <Header 
            title={t('event.joinEvent')}
            onBack={onBack}
            showBackButton={true}
          />
          
          <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
          {/* Content Header */}
          <View style={styles.header}>
            <Title color="primary" align="center" style={styles.title}>
              <Icon name="event" size="md" style={styles.iconSpacing} />
              {t('event.title')}
            </Title>
            <Subtitle color="secondary" align="center" style={styles.subtitle}>
              {t('event.subtitle')}
            </Subtitle>
          </View>

          {/* Event Code Input */}
          <Title size="lg" color="primary" style={styles.cardTitle}>
            {t('event.joinEvent')}
          </Title>
          <Card variant="outlined" size="lg" style={styles.inputCard}>
            <Label color="primary" style={styles.inputLabel}>
              {t('event.eventCode')}
            </Label>
            <TextInput
              style={[
                styles.textInput,
                { 
                  color: theme.colors.textPrimary,
                  borderColor: error ? theme.colors.error : theme.colors.borderMedium,
                  backgroundColor: theme.colors.backgroundSecondary
                },
                error && styles.textInputError
              ]}
              placeholder="MTIzOjQ1Ng=="
              placeholderTextColor={theme.colors.textTertiary}
              value={eventCode}
              onChangeText={(text) => {
                setEventCode(text); // ← toUpperCase() removed
                setError(null);
              }}
              autoCapitalize="none" // ← none for Base64 strings
              autoCorrect={false}
              maxLength={100} // ← increased for Base64 encoded strings
              editable={!isValidating && !isJoining}
            />
            {error && (
              <Caption color="error" style={styles.errorText}>
                <Icon name="error" size="sm" style={styles.iconSpacing} />
                {error}
              </Caption>
            )}
          </Card>

          {/* Action Buttons */}
          <View style={styles.buttonContainer}>
            <Button
              title={t('event.joinEvent')}
              icon={<Icon name="event" size="sm" />}
              variant="primary"
              size={getResponsiveValue({ sm: 'medium', md: 'large', default: 'large' })}
              onPress={handleJoinVirtualEvent}
              disabled={!eventCode.trim() || isValidating || isJoining}
              loading={isValidating || isJoining}
              fullWidth
              style={styles.joinButton}
            />
          </View>

          {/* Help Section */}
          <Title size="lg" color="primary" style={styles.cardTitle}>
            {t('event.help')}
          </Title>
          <Card variant="filled" color="info" size="md" style={styles.helpCard}>
            <Title size="lg" color="primary" style={styles.helpTitle}>
              <Icon name="info" size="sm" style={styles.iconSpacing} />
              {t('event.eventCodeHelp')}
            </Title>
            <Body color="secondary" style={styles.helpText}>
              {t('event.eventCodeHelpText')}
            </Body>
          </Card>

        

          {/* Back Button */}
          {onBack && (
            <Button
              title={t('common.back')}
              icon={<Icon name="back" size="sm" />}
              variant="ghost"
              size="medium"
              onPress={onBack}
              style={styles.backButton}
            />
          )}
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
    padding: 16,
  },
  header: {
    alignItems: 'center',
    marginBottom: 24,
    paddingTop: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    // color tema ile uygulanacak
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    // color tema ile uygulanacak
    textAlign: 'center',
    lineHeight: 20,
  },
  cardTitle: {
    marginBottom: 12,
    marginTop: 8,
  },
  inputCard: {
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#212529',
    marginBottom: 12,
  },
  textInput: {
    borderWidth: 2,
    borderColor: '#E9ECEF',
    borderRadius: 8,
    padding: 16,
    fontSize: 18,
    fontWeight: '600',
    color: '#212529',
    textAlign: 'center',
    letterSpacing: 2,
  },
  textInputError: {
    borderColor: '#DC3545',
  },
  errorText: {
    color: '#DC3545',
    fontSize: 14,
    marginTop: 8,
    textAlign: 'center',
  },
  buttonContainer: {
    marginTop: 20,
    marginBottom: 20,
    gap: 12,
  },
  joinButton: {
    backgroundColor: '#FF6A00',
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
    marginBottom: 0,
    shadowColor: '#FF6A00',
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
  helpCard: {
    marginBottom: 20,
  },
  helpTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1976D2',
    marginBottom: 8,
  },
  helpText: {
    fontSize: 14,
    color: '#1976D2',
    lineHeight: 20,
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
