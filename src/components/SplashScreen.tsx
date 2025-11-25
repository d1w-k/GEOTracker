import React, { useEffect } from 'react';
import {
  View,
  StyleSheet,
  ActivityIndicator,
  StatusBar,
  Image,
} from 'react-native';
import BootSplash from 'react-native-bootsplash';
import { useThemeContext } from '../contexts/ThemeContext';

interface SplashScreenProps {
  onFinish: () => void;
}

// 📄 SplashScreen.tsx — Application splash screen with logo, branding, and automatic transition.

/**
 * Renders the application splash screen with logo and loading indicator.
 * Automatically transitions to the next screen after a delay.
 */
const SplashScreen: React.FC<SplashScreenProps> = ({ onFinish }) => {
  const { theme, isDark } = useThemeContext();
  
  useEffect(() => {
    // Show splash screen for 2 seconds, then close
    const timer = setTimeout(() => {
      BootSplash.hide({ fade: true });
      onFinish();
    }, 2000);

    return () => clearTimeout(timer);
  }, [onFinish]);

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.backgroundPrimary }]}>
      <StatusBar barStyle={isDark ? "light-content" : "dark-content"} />
      <View style={styles.content}>
        <Image 
          source={require('../../assets/logo.png')} 
          style={styles.logo}
          resizeMode="contain"
        />
        <ActivityIndicator 
          size="large" 
          color={theme.colors.brand} 
          style={styles.loader} 
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  logo: {
    width: 200,
    height: 80,
    marginBottom: 40,
  },
  loader: {
    marginTop: 20,
  },
});

export default SplashScreen;
