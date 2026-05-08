import AsyncStorage from '@react-native-async-storage/async-storage';
import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import 'react-native-reanimated';
import '../global.css';

import { useColorScheme } from '@/hooks/use-color-scheme';
import { LicenseService } from '@/services/licenseService';
import { AuthProvider } from '../context/AuthContext';
import { NotificationService } from '@/services/notification.service';

export const unstable_settings = {
  anchor: '(tabs)',
};

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const [isReady, setIsReady] = useState(false);
  const [licenseActivated, setLicenseActivated] = useState<boolean | null>(null);
  const router = useRouter();
  const segments = useSegments();

  // Load custom fonts
  const [fontsLoaded] = useFonts({
    'Atmospheric': require('../assets/fonts/Atmospheric.ttf'),
  });

  useEffect(() => {
    checkLicense();
    NotificationService.scheduleWeeklyBackupReminder();
  }, []);

  useEffect(() => {
    if (licenseActivated === false) {
      checkIfRevoked();
    }
  }, [licenseActivated]);

  const checkLicense = async () => {
    try {
      const activated = await LicenseService.isActivated();
      setLicenseActivated(activated);
    } catch (e) {
      console.error('License check failed', e);
      setLicenseActivated(false);
    } finally {
      setIsReady(true);
    }
  };

  const checkIfRevoked = async () => {
    try {
      // Small delay to ensure storage persistence has completed
      await new Promise(resolve => setTimeout(resolve, 100));

      const revokedKey = await AsyncStorage.getItem('revoked_license_key');
      console.log('[Layout] Checking revoked status. Key found:', revokedKey);

      if (revokedKey) {
        // "Deep Approach" Logic: Don't just trust the local key. Validate it!
        // Admin might have DELETED it or REACTIVATED it.
        const status = await LicenseService.validateWithServer(revokedKey);
        console.log('[Layout] Validated revoked key status:', status);

        if (status === 'not_found') {
          console.log('[Layout] Revoked key was DELETED by admin. Cleaning up.');
          await LicenseService.clearRevokedInfo();
          router.replace('/license/request');
          return;
        }

        if (status === 'active') {
          console.log('[Layout] Revoked key was REACTIVATED by admin. Restoring access.');
          await LicenseService.clearRevokedInfo();
          // Restore to SecureStore (need to import SecureStore if not available via service, but better to ask user to activate?
          // Actually, we can just call activateLicense service which stores it!
          try {
            // Determine deviceId again? activateLicense handles it.
            // We should simulate activation
            await LicenseService.activateLicense(revokedKey);
            setLicenseActivated(true);
            router.replace('/(tabs)');
          } catch (e) {
            console.error('Auto-reactivation failed', e);
            // Fallback to revoked for now
            router.replace('/license/revoked');
          }
          return;
        }

        // If explicitly revoked (or error/offline), go to Revoked screen
        console.log('[Layout] Key is still revoked/invalid. Redirecting to Revoked Screen');
        router.replace('/license/revoked');
      } else {
        console.log('[Layout] No revoked key found, redirecting to Request Screen');
        router.replace('/license/request');
      }
    } catch (error) {
      console.error('Error checking revoked status:', error);
      router.replace('/license/request');
    }
  };

  // We render the stack immediately so the router is mounted.
  // We can use a loading overlay if we want to hide the initial route for a split second.
  if (!isReady || !fontsLoaded) {
    return (
      <View style={{ flex: 1 }}>
        <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
          <AuthProvider>
            <Stack>
              <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
              <Stack.Screen name="modal" options={{ presentation: 'modal', title: 'Modal' }} />
              <Stack.Screen name="license/request" options={{ headerShown: false }} />
              <Stack.Screen name="license/activate" options={{ headerShown: false }} />
            </Stack>
          </AuthProvider>
        </ThemeProvider>
        {/* Overlay Loader */}
        <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, justifyContent: 'center', alignItems: 'center', backgroundColor: '#ffffff', zIndex: 999 }}>
          <ActivityIndicator size="large" color="#0000ff" />
        </View>
      </View>
    );
  }

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <AuthProvider>
        <Stack
          screenOptions={{
            headerShown: false,
          }}
        >
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="index" options={{ headerShown: false }} />
          <Stack.Screen name="license/request" options={{ headerShown: false }} />
          <Stack.Screen name="license/revoked" options={{ headerShown: false }} />
          <Stack.Screen name="+not-found" />
        </Stack>
      </AuthProvider>
      <StatusBar style="auto" />
    </ThemeProvider>
  );
}
