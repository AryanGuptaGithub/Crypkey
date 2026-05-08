import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Image, Platform, Text, TouchableOpacity, View, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { SecurityService } from '../../services/security.service';
import { PinSetupScreen } from './PinSetupScreen';
import { PinKeypad } from '../common/PinKeypad';
import Animated, { useAnimatedStyle, withSequence, withSpring } from 'react-native-reanimated';

interface AuthScreenProps {
  onAuthenticated: () => void;
}

export const AuthScreen: React.FC<AuthScreenProps> = ({ onAuthenticated }) => {
  const [isLockedOut, setIsLockedOut] = useState(false);
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [biometricAvailable, setBiometricAvailable] = useState(false);
  const [isAppPinSet, setIsAppPinSet] = useState(false);
  const [showPinSetup, setShowPinSetup] = useState(false);
  const [enteredPin, setEnteredPin] = useState('');
  const [pinLength, setPinLength] = useState(4);
  const [shakeTrigger, setShakeTrigger] = useState(0);

  const [statusMessage, setStatusMessage] = useState('');

  const handleAuthenticated = useCallback(() => {
    onAuthenticated();
  }, [onAuthenticated]);

  const handleAuthResult = useCallback(async (success: boolean) => {
    if (success) {
      handleAuthenticated();
    } else {
      const newAttempts = await SecurityService.getFailedAttempts();
      setFailedAttempts(newAttempts);
      setEnteredPin('');
      setShakeTrigger(prev => prev + 1);
      setStatusMessage('Incorrect PIN. Please try again.');

      if (newAttempts >= 3) {
        setIsLockedOut(true);
        Alert.alert(
          'Account Locked',
          'Too many failed attempts. Your normal data has been deleted for security. Please restore from backup in Settings.',
          [{ text: 'OK' }]
        );
      } else {
        Alert.alert(
          'Incorrect PIN',
          `${3 - newAttempts} attempts remaining before data wipe.`,
          [{
            text: 'Try Again',
            onPress: () => {
              setStatusMessage('');
            }
          }]
        );
      }
    }
  }, [handleAuthenticated]);

  const handleBiometricAuth = useCallback(async () => {
    const success = await SecurityService.authenticate();
    handleAuthResult(success);
  }, [handleAuthResult]);

  const handlePinPress = async (num: string) => {
    const newPin = enteredPin + num;
    setEnteredPin(newPin);

    if (newPin.length === pinLength) {
      const success = await SecurityService.validateAppPin(newPin);
      handleAuthResult(success);
    }
  };

  const checkStatus = async () => {
    const locked = await SecurityService.isLockedOut();
    setIsLockedOut(locked);

    const attempts = await SecurityService.getFailedAttempts();
    setFailedAttempts(attempts);

    const biometricAvail = await SecurityService.isBiometricAvailable();
    setBiometricAvailable(biometricAvail);

    const systemSecured = await SecurityService.isSystemSecurityAvailable();

    const appPinSet = await SecurityService.isAppPinSet();
    setIsAppPinSet(appPinSet);

    if (appPinSet) {
      const config = await SecurityService.getAppPinConfig();
      setPinLength(config === '4' ? 4 : config === '6' ? 6 : config === '8' ? 8 : 4);
    }

    if (!locked) {
      if (systemSecured) {
        // Trigger system authentication (PIN, Pattern, or Biometrics)
        const success = await SecurityService.authenticate();
        if (success) {
          handleAuthenticated();
        } else if (!appPinSet) {
          // If system auth fails (e.g. cancelled) and no PIN is set, show setup
          setShowPinSetup(true);
        }
      } else if (!appPinSet) {
        // No system security and no App PIN, force setup
        setShowPinSetup(true);
      }
    }
  };

  useEffect(() => {
    checkStatus();
  }, []);

  const shakeStyle = useAnimatedStyle(() => {
    return {
      transform: [
        {
          translateX: shakeTrigger > 0
            ? withSequence(
              withSpring(-10, { damping: 5 }),
              withSpring(10, { damping: 5 }),
              withSpring(-10, { damping: 5 }),
              withSpring(0, { damping: 5 })
            )
            : 0
        }
      ]
    };
  });

  if (showPinSetup) {
    return <PinSetupScreen onComplete={() => {
      setShowPinSetup(false);
      setIsAppPinSet(true);
      checkStatus();
    }} />;
  }

  return (
    <SafeAreaView className="flex-1" style={{ backgroundColor: '#0052FF' }}>
      <View className="flex-1 px-6 pt-10">
        {/* Header Section */}
        <View className="items-center mb-8">
          <View className="w-20 h-20 rounded-3xl items-center justify-center mb-4 bg-white/10">
            <Image
              source={require('../../assets/images/password-manager-icon.png')}
              className="w-12 h-12"
              resizeMode="contain"
              style={{ tintColor: '#FFFFFF' }}
            />
          </View>
          <Text className="text-white text-3xl font-bold mb-1">
            <Text className="text-red-500">C</Text>ryp<Text className="text-red-500">K</Text>ey
          </Text>
          <Text className="text-blue-100 text-sm opacity-80">Stock. Lock. Fortify.</Text>
        </View>

        {/* Status Area */}
        {isLockedOut ? (
          <View className="bg-white rounded-3xl p-6 mb-8 shadow-lg">
            <View className="bg-red-50 p-4 rounded-2xl border border-red-100 items-center">
              <Text className="text-red-800 font-bold text-lg mb-2">⚠️ Locked</Text>
              <Text className="text-red-600 text-center text-sm leading-5">
                Too many failed attempts. Data wiped. Restore from backup in Settings.
              </Text>
            </View>
          </View>
        ) : (
          <View className="flex-1">
            <View className="items-center mb-8">
              <Text className="text-white/80 text-center mb-6">
                {isAppPinSet ? 'Enter App PIN to unlock' : 'Authentication Required'}
              </Text>

              <Animated.View style={[shakeStyle, styles.pinDots]}>
                {Array.from({ length: pinLength }).map((_, i) => (
                  <View
                    key={i}
                    className={`w-4 h-4 rounded-full border-2 border-white/30 ${i < enteredPin.length ? 'bg-white' : 'bg-transparent'
                      }`}
                  />
                ))}
              </Animated.View>

              {statusMessage ? (
                <Text className="text-red-400 text-xs mt-4 font-semibold text-center">
                  {statusMessage}
                </Text>
              ) : null}
            </View>

            {isAppPinSet && (
              <PinKeypad
                onNumberPress={handlePinPress}
                onDeletePress={() => setEnteredPin(enteredPin.slice(0, -1))}
                disabled={isLockedOut}
              />
            )}

            {biometricAvailable && (
              <TouchableOpacity
                onPress={handleBiometricAuth}
                className="mt-4 self-center p-4 rounded-full bg-white/10"
              >
                <Text className="text-white font-bold text-xs uppercase tracking-widest">Use Biometrics</Text>
              </TouchableOpacity>
            )}
          </View>
        )}

        {/* Footer/Help */}
        <View className="items-center mb-4">
          {isLockedOut ? (
            <TouchableOpacity onPress={() => Alert.alert('Recovery', 'Go to Settings > Backup & Restore')}>
              <Text className="text-white underline font-semibold">How to restore?</Text>
            </TouchableOpacity>
          ) : (
            failedAttempts > 0 && (
              <Text className="text-white/60 text-xs">
                Failed attempts: {failedAttempts}/3
              </Text>
            )
          )}
        </View>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  pinDots: {
    gap: 16,
    flexDirection: 'row',
    justifyContent: 'center',
  }
});
