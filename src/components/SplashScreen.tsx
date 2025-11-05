import React, { useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  StatusBar,
  Image,
} from 'react-native';
import BootSplash from 'react-native-bootsplash';
import { useI18n } from '../i18n/index';
import { Title, Subtitle, Body } from './ui/Text';

interface SplashScreenProps {
  onFinish: () => void;
}

// 📄 SplashScreen.tsx — Application splash screen with logo, branding, and automatic transition.

/**
 * Renders the application splash screen with logo and loading indicator.
 * Automatically transitions to the next screen after a delay.
 */
const SplashScreen: React.FC<SplashScreenProps> = ({ onFinish }) => {
  const { t } = useI18n();
  
  useEffect(() => {
    // Show splash screen for 3 seconds, then close
    const timer = setTimeout(() => {
      BootSplash.hide({ fade: true });
      onFinish();
    }, 3000);

    return () => clearTimeout(timer);
  }, [onFinish]);

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#3B3B3B" />
      <View style={styles.content}>
        <Image 
          source={require('../../assets/geoicon.png')} 
          style={styles.logo}
          resizeMode="contain"
        />
        <Title size="3xl" color="inverse" style={styles.title}>GeoTracks</Title>
        <Subtitle color="inverse" style={styles.subtitle}>{t('home.subtitle')}</Subtitle>
        <ActivityIndicator size="large" color="#FFFFFF" style={styles.loader} />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#3B3B3B',
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    alignItems: 'center',
  },
  logo: {
    width: 120,
    height: 120,
    marginBottom: 24,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 18,
    color: '#E0E0E0',
    marginBottom: 40,
  },
  loader: {
    marginTop: 20,
  },
});

export default SplashScreen;
