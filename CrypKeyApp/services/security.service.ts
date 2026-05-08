// services/security.service.ts

import AsyncStorage from '@react-native-async-storage/async-storage';
import * as FileSystem from 'expo-file-system/legacy';
import * as SecureStore from 'expo-secure-store';
import * as LocalAuthentication from 'expo-local-authentication';

const FAILED_ATTEMPTS_KEY = 'failed_auth_attempts';
const MAX_ATTEMPTS = 3;
const NORMAL_STORAGE_KEY = 'password_manager_data';
const BACKUP_STORAGE_KEY = 'password_manager_backup';
const APP_PIN_KEY = 'app_custom_pin';
const APP_PIN_CONFIG_KEY = 'app_pin_config';

export const SecurityService = {
  // Check if device supports biometric or any system-level authentication (PIN/Pattern)
  async isBiometricAvailable(): Promise<boolean> {
    try {
      const compatible = await LocalAuthentication.hasHardwareAsync();
      const enrolled = await LocalAuthentication.isEnrolledAsync();
      return compatible && enrolled;
    } catch (error) {
      console.error('Error checking biometric availability:', error);
      return false;
    }
  },

  // Check if any system security (PIN, Pattern, or Biometrics) is available
  async isSystemSecurityAvailable(): Promise<boolean> {
    try {
      const securityLevel = await LocalAuthentication.getEnrolledLevelAsync();
      // SECURITY_LEVEL_SECRET means any of PIN, Pattern, Passcode or Biometrics is set
      return securityLevel !== LocalAuthentication.SecurityLevel.NONE;
    } catch (error) {
      console.error('Error checking system security availability:', error);
      return false;
    }
  },

  // Authenticate user with biometric or passcode
  async authenticate(): Promise<boolean> {
    try {
      const isBiometric = await this.isBiometricAvailable();
      const isSystemSecured = await this.isSystemSecurityAvailable();

      if (!isSystemSecured) {
        // No system security set, caller should handle App PIN fallback
        return false;
      }

      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: 'Authenticate to access your data',
        fallbackLabel: 'Use Passcode',
        disableDeviceFallback: false,
      });

      if (result.success) {
        await this.resetFailedAttempts();
        return true;
      } else {
        await this.incrementFailedAttempts();
        return false;
      }
    } catch (error) {
      console.error('Authentication error:', error);
      await this.incrementFailedAttempts();
      return false;
    }
  },

  // Set App PIN
  async setAppPin(pin: string, type: '4' | '6' | '8' | 'custom'): Promise<void> {
    try {
      await SecureStore.setItemAsync(APP_PIN_KEY, pin);
      await SecureStore.setItemAsync(APP_PIN_CONFIG_KEY, type);
    } catch (error) {
      console.error('Error setting app pin:', error);
      throw error;
    }
  },

  // Get App PIN Config
  async getAppPinConfig(): Promise<string | null> {
    try {
      return await SecureStore.getItemAsync(APP_PIN_CONFIG_KEY);
    } catch (error) {
      return null;
    }
  },

  // Check if App PIN is set
  async isAppPinSet(): Promise<boolean> {
    try {
      const pin = await SecureStore.getItemAsync(APP_PIN_KEY);
      return !!pin;
    } catch (error) {
      return false;
    }
  },

  // Validate App PIN
  async validateAppPin(enteredPin: string): Promise<boolean> {
    try {
      const storedPin = await SecureStore.getItemAsync(APP_PIN_KEY);
      if (storedPin === enteredPin) {
        await this.resetFailedAttempts();
        return true;
      } else {
        await this.incrementFailedAttempts();
        return false;
      }
    } catch (error) {
      console.error('Error validating app pin:', error);
      await this.incrementFailedAttempts();
      return false;
    }
  },

  // Delete everything related to security (wipe)
  async wipeSecurityData(): Promise<void> {
    try {
      await SecureStore.deleteItemAsync(APP_PIN_KEY);
      await SecureStore.deleteItemAsync(APP_PIN_CONFIG_KEY);
      await AsyncStorage.removeItem(FAILED_ATTEMPTS_KEY);
    } catch (error) {
      console.error('Error wiping security data:', error);
    }
  },

  // Get failed attempts count
  async getFailedAttempts(): Promise<number> {
    try {
      const value = await AsyncStorage.getItem(FAILED_ATTEMPTS_KEY);
      return value ? parseInt(value) : 0;
    } catch (error) {
      return 0;
    }
  },

  // Increment failed attempts
  async incrementFailedAttempts(): Promise<void> {
    const attempts = await this.getFailedAttempts();
    const newAttempts = attempts + 1;

    await AsyncStorage.setItem(FAILED_ATTEMPTS_KEY, newAttempts.toString());

    // If max attempts exceeded, delete normal data
    if (newAttempts >= MAX_ATTEMPTS) {
      await this.deleteNormalData();
    }
  },

  // Reset failed attempts
  async resetFailedAttempts(): Promise<void> {
    try {
      await AsyncStorage.removeItem(FAILED_ATTEMPTS_KEY);
    } catch (error) {
      console.error('Error resetting attempts:', error);
    }
  },

  // Delete normal (non-backup) data
  async deleteNormalData(): Promise<void> {
    try {
      await AsyncStorage.removeItem(NORMAL_STORAGE_KEY);
      // Also wipe PIN if we reach max attempts? 
      // Yes, because restoration will require a new PIN setup anyway.
      await this.wipeSecurityData();
    } catch (error) {
      console.error('Error deleting normal data:', error);
    }
  },

  // Check if normal data is deleted (locked out)
  async isLockedOut(): Promise<boolean> {
    const attempts = await this.getFailedAttempts();
    return attempts >= MAX_ATTEMPTS;
  },

  // Save backup data to specific location
  async saveBackup(backupPath: string, data: string): Promise<boolean> {
    try {
      // Save to backup storage key
      await AsyncStorage.setItem(BACKUP_STORAGE_KEY, data);

      // Also save to file system at specified path if available
      if (FileSystem && backupPath) {
        const fullPath = `${FileSystem.documentDirectory}${backupPath}`;
        await FileSystem.writeAsStringAsync(fullPath, data);
      }

      return true;
    } catch (error) {
      console.error('Error saving backup:', error);
      return false;
    }
  },

  // Restore data from backup location
  async restoreFromBackup(backupPath?: string): Promise<string | null> {
    try {
      // First try to restore from file system path
      if (FileSystem && backupPath) {
        const fullPath = `${FileSystem.documentDirectory}${backupPath}`;
        const fileExists = await FileSystem.getInfoAsync(fullPath);

        if (fileExists.exists) {
          const data = await FileSystem.readAsStringAsync(fullPath);
          return data;
        }
      }

      // Fallback to backup storage key
      const value = await AsyncStorage.getItem(BACKUP_STORAGE_KEY);
      return value || null;
    } catch (error) {
      console.error('Error restoring backup:', error);
      return null;
    }
  },

  // Get backup file path
  getBackupDirectory(): string | null {
    if (FileSystem && FileSystem.documentDirectory) {
      return FileSystem.documentDirectory;
    }
    return null;
  },
};




