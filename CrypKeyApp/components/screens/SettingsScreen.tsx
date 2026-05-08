// components/screens/SettingsScreen.tsx

import * as Clipboard from 'expo-clipboard';
import * as FileSystem from 'expo-file-system/legacy';
import { CheckCircle2, Copy, Database, Settings } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { Alert, Image, KeyboardAvoidingView, Platform, ScrollView, Switch, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BackupService } from '../../services/backup.service';
import { SecurityService } from '../../services/security.service';
import { NotificationService } from '../../services/notification.service';
import { Category } from '../../types';
import { Input } from '../common/Input';
import { ErrorModal } from '../modals/ErrorModal';
import { DiagonalDirections } from 'react-native-gesture-handler/lib/typescript/Directions';



interface SettingsScreenProps {
  onBack: () => void;
  categories: Category[];
  onRestoreData: (categories: Category[]) => void;
  isAuthenticated: boolean;
}


export const SettingsScreen: React.FC<SettingsScreenProps> = ({
  onBack,
  categories,
  onRestoreData,
  isAuthenticated
}) => {
  const insets = useSafeAreaInsets();
  const [biometricAvailable, setBiometricAvailable] = useState(false);
  const [biometricEnabled, setBiometricEnabled] = useState(true);
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [isLockedOut, setIsLockedOut] = useState(false);
  const [isAppPinSet, setIsAppPinSet] = useState(false);
  const [reminderEnabled, setReminderEnabled] = useState(true);
  const [backupPath, setBackupPath] = useState('');
  const [backupInfo, setBackupInfo] = useState<any>(null);
  const [copiedPath, setCopiedPath] = useState(false);
  const [restorePathInput, setRestorePathInput] = useState('');
  const [errorModal, setErrorModal] = useState({
    visible: false,
    title: '',
    message: '',
    suggestion: ''
  });
  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    const available = await SecurityService.isBiometricAvailable();
    setBiometricAvailable(available);

    const attempts = await SecurityService.getFailedAttempts();
    setFailedAttempts(attempts);

    const locked = await SecurityService.isLockedOut();
    setIsLockedOut(locked);

    const appPinSet = await SecurityService.isAppPinSet();
    setIsAppPinSet(appPinSet);

    const reminder = await NotificationService.isReminderEnabled();
    setReminderEnabled(reminder);

    const info = await BackupService.getBackupInfo();
    setBackupInfo(info);

    // Get the actual backup file path from FileSystem
    if (FileSystem.documentDirectory) {
      setBackupPath(`${FileSystem.documentDirectory}password_manager_backup.json`);
    }
  };

  const handleCopyPath = async () => {
    if (backupPath) {
      await Clipboard.setStringAsync(backupPath);
      setCopiedPath(true);
      setTimeout(() => setCopiedPath(false), 2000);
    }
  };

  const formatBackupDate = (timestamp: number | string) => {
    const date = new Date(timestamp);
    return date.toLocaleString('en-US', {
      weekday: 'short',
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  };

  const handleExportBackup = async () => {
    try {
      const success = await BackupService.exportBackup(categories);
      if (success) {
        Alert.alert('Success', 'Backup exported successfully!');
        await loadSettings();
      } else {
        Alert.alert('Error', 'Failed to export backup');
      }
    } catch (error) {
      console.error(error);
      Alert.alert('Error', 'Failed to export backup');
    }
  };

  const handleImportBackup = async () => {
    try {
      const restoredCategories = await BackupService.importBackup();
      if (restoredCategories) {
        Alert.alert(
          'Restore Backup',
          'Are you sure you want to restore from backup? This will replace all current data.',
          [
            { text: 'Cancel', style: 'cancel' },
            {
              text: 'Restore',
              style: 'destructive',
              onPress: async () => {
                onRestoreData(restoredCategories);

                // Deep Approach: Reset security state
                await SecurityService.resetFailedAttempts();
                await SecurityService.wipeSecurityData();
                setFailedAttempts(0);
                setIsLockedOut(false);
                setIsAppPinSet(false);

                Alert.alert('Success', 'Data restored & Account Unlocked! Please Restart The App');
                loadSettings();
              },
            },
          ]
        );
      } else {
        Alert.alert('Error', 'Failed to read backup file');
      }
    } catch (error) {
      console.error(error);
      Alert.alert('Error', 'Failed to import backup');
    }
  };

  const handleRestoreFromPath = async () => {
    if (!restorePathInput.trim()) {
      setErrorModal({
        visible: true,
        title: 'Invalid Path',
        message: 'Please enter a valid backup file path.',
        suggestion: 'The path should look like: /this/will/be/your/path/to/backup_file.json'
      });
      return;
    }
    try {
      const restoredCategories = await BackupService.restoreFromPath(restorePathInput);
      if (restoredCategories) {
        Alert.alert(
          'Restore Backup',
          'This will replace all your current data. Continue?',
          [
            { text: 'Cancel', style: 'cancel' },
            {
              text: 'Restore',
              style: 'destructive',
              onPress: async () => {
                // Restore data
                onRestoreData(restoredCategories);

                // Deep Approach: Reset security state completely
                await SecurityService.resetFailedAttempts();
                await SecurityService.wipeSecurityData();

                // Update local state to reflect unlock immediately
                setFailedAttempts(0);
                setIsLockedOut(false);
                setIsAppPinSet(false);

                Alert.alert('Success', 'Data restored & Account Unlocked! Please Restart The App');
                setRestorePathInput('');

                // Reload settings to ensure UI stays in sync
                loadSettings();
              },
            },
          ]
        );
      }
    } catch (error: any) {
      console.error('Restore error:', error);

      // Handle specific error types
      if (error.message === 'BACKUP_NOT_FOUND') {
        setErrorModal({
          visible: true,
          title: 'Backup Not Found',
          message: 'No backup file exists at the specified path.',
          suggestion: 'Make sure you have created a backup first by tapping "Export Backup" above. The backup file will be saved to your device.'
        });
      } else if (error.message === 'INVALID_BACKUP_FORMAT') {
        setErrorModal({
          visible: true,
          title: 'Invalid Backup File',
          message: 'The backup file format is not valid or is corrupted.',
          suggestion: 'Make sure you are using a backup file created by this app. Try exporting a new backup.'
        });
      } else if (error.message === 'INVALID_JSON') {
        setErrorModal({
          visible: true,
          title: 'Corrupted File',
          message: 'The backup file is corrupted and cannot be read.',
          suggestion: 'The file may have been modified or damaged. Try creating a new backup.'
        });
      } else {
        setErrorModal({
          visible: true,
          title: 'Restore Failed',
          message: 'An unexpected error occurred while restoring the backup.',
          suggestion: 'Please check the file path and try again. If the problem persists, try creating a new backup.'
        });
      }
    }
  };

  const handleCreateBackup = async () => {
    if (backupInfo?.exists) {
      Alert.alert(
        'Backup Exists',
        'A backup already exists. Please delete the existing backup before creating a new one.'
      );
      return;
    }

    try {
      const fileUri = await BackupService.createBackup(categories);
      if (fileUri) {
        Alert.alert('Success', `Backup created successfully!`);
        await loadSettings();
      } else {
        Alert.alert('Error', 'Failed to create backup');
      }
    } catch (error) {
      console.error(error);
      Alert.alert('Error', 'Failed to create backup');
    }
  };

  const handleDeleteBackup = async () => {
    Alert.alert(
      'Delete Backup',
      'Are you sure you want to delete the existing backup?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            const success = await BackupService.deleteBackup();
            if (success) {
              Alert.alert('Success', 'Backup deleted successfully ');
              await loadSettings();
            } else {
              Alert.alert('Error', 'Failed to delete backup');
            }
          }
        }
      ]
    );
  };

  const handleResetSecurity = async () => {
    Alert.alert(
      'Reset Security',
      'This will reset failed login attempts and delete your App PIN. Continue?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reset',
          style: 'destructive',
          onPress: async () => {
            await SecurityService.resetFailedAttempts();
            await SecurityService.wipeSecurityData();
            setFailedAttempts(0);
            setIsLockedOut(false);
            setIsAppPinSet(false);
            Alert.alert('Success', 'Security settings and App PIN reset');
            await loadSettings();
          },
        },
      ]
    );
  };

  const handleTestAuthentication = async () => {
    const success = await SecurityService.authenticate();
    if (success) {
      Alert.alert('Success', 'Authentication successful!');
      await loadSettings();
    } else {
      Alert.alert('Failed', `Authentication failed.${3 - failedAttempts - 1} attempts remaining.`);
      await loadSettings();
    }
  };

  return (
    <View className="flex-1" style={{ backgroundColor: '#F5F5F5' }}>
      {/* Clean Blue Header */}
      <View
        style={{
          paddingTop: (insets.top || 25) + 20,
          paddingBottom: 20,
          paddingHorizontal: 20,
          backgroundColor: '#026ae6',
        }}
      >
        <View className="flex-row items-center">
          <View
            className="w-14 h-14 rounded-xl items-center justify-center mr-3"
            style={{ backgroundColor: 'rgba(255, 255, 255, 0.2)' }}
          >
            <Text className="text-3xl"><Settings size={24} color="#FFFFFF" /></Text>
          </View>
          <View className="flex-1">
            <Text className="text-white text-2xl font-bold">Settings</Text>
            <Text className="text-blue-100 mt-1 text-sm font-medium">Security & Backup</Text>
          </View>
        </View>
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView
          className="flex-1"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 100 }}
        >
          <View className="px-5 pt-5">
            {/* Security Section */}
            <View
              className="bg-white rounded-2xl p-4 mb-3"
              style={{
                ...Platform.select({
                  ios: {
                    shadowColor: '#000',
                    shadowOffset: { width: 0, height: 2 },
                    shadowOpacity: 0.06,
                    shadowRadius: 8,
                  },
                  android: {
                    elevation: 2,
                  },
                }),
              }}
            >

              {isLockedOut && (
                <View className="bg-red-50 p-3 rounded-xl mb-3 border border-red-200">
                  <Text className="text-red-800 font-bold text-sm">⚠️ Account Locked</Text>
                  <Text className="text-red-600 text-xs mt-1">
                    Too many failed attempts. Normal data has been deleted.
                  </Text>
                </View>
              )}

              <View className="flex-row justify-between items-center mb-3 pb-3 border-b border-gray-100">
                <View className="flex-1">
                  <Text className="text-gray-900 font-semibold text-sm">Biometric Lock</Text>
                  <Text className="text-gray-500 text-xs mt-0.5">
                    {biometricAvailable ? 'Available' : 'Not Available'}
                  </Text>
                </View>
                <Switch
                  value={biometricEnabled}
                  onValueChange={setBiometricEnabled}
                  disabled={!biometricAvailable}
                  trackColor={{ false: '#E5E7EB', true: '#026ae6' }}
                  thumbColor="#FFFFFF"
                />
              </View>

              <View className="flex-row justify-between items-center mb-3 pb-3 border-b border-gray-100">
                <View className="flex-1">
                  <Text className="text-gray-900 font-semibold text-sm">Backup Reminder</Text>
                  <Text className="text-gray-500 text-xs mt-0.5">
                    Weekly notification to backup data
                  </Text>
                </View>
                <Switch
                  value={reminderEnabled}
                  onValueChange={async (val) => {
                    setReminderEnabled(val);
                    await NotificationService.setReminderEnabled(val);
                  }}
                  trackColor={{ false: '#E5E7EB', true: '#026ae6' }}
                  thumbColor="#FFFFFF"
                />
              </View>

              <View className="bg-blue-50 p-3 rounded-xl mb-3 border border-blue-100">
                <Text className="text-gray-900 font-semibold text-sm">
                  Failed Attempts: {failedAttempts}/3
                </Text>
                <Text className="text-gray-600 text-xs mt-1">
                  After 3 failed attempts, normal data will be deleted
                </Text>
              </View>

              <View className="flex-row" style={{ gap: 8 }}>
                <TouchableOpacity
                  onPress={handleResetSecurity}
                  activeOpacity={0.7}
                  className="flex-1 py-3 rounded-xl items-center bg-white"
                  style={{ borderWidth: 1.5, borderColor: '#E5E7EB' }}
                >
                  <Text className="text-gray-700 font-bold text-sm">Reset Lock</Text>
                </TouchableOpacity>

                {isAppPinSet && (
                  <TouchableOpacity
                    onPress={() => Alert.alert('Information', 'To change your PIN, please Reset Lock first.')}
                    activeOpacity={0.7}
                    className="flex-1 py-3 rounded-xl items-center bg-blue-50"
                    style={{ borderWidth: 1.5, borderColor: '#DBEAFE' }}
                  >
                    <Text className="text-blue-700 font-bold text-sm">PIN Set</Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>

            {/* Backup Section */}
            <View
              className="bg-white rounded-2xl p-4 mb-3"
              style={{
                opacity: isAuthenticated ? 1 : 0.7,
                ...Platform.select({
                  ios: {
                    shadowColor: '#000',
                    shadowOffset: { width: 0, height: 2 },
                    shadowOpacity: 0.06,
                    shadowRadius: 8,
                  },
                  android: {
                    elevation: 2,
                  },
                }),
              }}
            >
              <View className="flex-row items-center mb-3 pb-3 border-b border-gray-100 justify-between">
                <View className="flex-row items-center">
                  <View className="w-8 h-8 rounded-lg bg-green-50 items-center justify-center mr-2">
                    <Database size={18} color="#10B981" strokeWidth={2.5} />
                  </View>
                  <Text className="text-lg font-bold text-gray-900">Backup & Restore</Text>
                </View>
                {!isAuthenticated && (
                  <View className="bg-orange-100 px-2 py-1 rounded">
                    <Text className="text-orange-700 text-xs font-bold">LOCKED</Text>
                  </View>
                )}
              </View>

              {backupInfo?.exists && (
                <View className="bg-green-50 p-3 rounded-xl mb-3 border border-green-200">
                  <View className="flex-row items-center justify-between mb-1">
                    <Text className="text-green-800 font-bold text-sm">✓ Backup Available</Text>
                    <View className="bg-green-100 px-2 py-0.5 rounded-md">
                      <Text className="text-green-700 text-xs font-semibold">Active</Text>
                    </View>
                  </View>
                  <Text className="text-green-600 text-xs mt-1">
                    Last backup: {formatBackupDate(backupInfo.timestamp)}
                  </Text>
                </View>
              )}

              {/* Backup Location with Copy */}
              {backupPath && !isLockedOut && (
                <View className="mb-3">
                  <Text className="text-gray-900 font-semibold text-sm mb-2">Backup Location</Text>

                  {isAuthenticated ? (
                    <>
                      <Text className="text-red-600 font-semibold text-xs mb-2">Please Copy The Backup Path</Text>
                      <View
                        className="bg-gray-50 p-3 rounded-xl border border-gray-200 flex-row items-center"
                      >
                        <Text
                          className="text-gray-700 text-xs flex-1 mr-2"
                          numberOfLines={2}
                          style={{ fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace' }}
                        >
                          {backupPath}
                        </Text>
                        <TouchableOpacity
                          onPress={handleCopyPath}
                          className="w-8 h-8 rounded-lg items-center justify-center"
                          style={{ backgroundColor: copiedPath ? '#10B981' : '#026ae6' }}
                        >
                          {copiedPath ? (
                            <CheckCircle2 size={16} color="#FFFFFF" strokeWidth={2.5} />
                          ) : (
                            <Copy size={16} color="#FFFFFF" strokeWidth={2.5} />
                          )}
                        </TouchableOpacity>
                      </View>
                    </>
                  ) : (
                    <View className="bg-gray-100 p-3 rounded-xl border border-gray-200 items-center justify-center">
                      <Text className="text-gray-400 font-semibold text-xs italic">
                        Authenticate on Home Screen to view backup path
                      </Text>
                    </View>
                  )}
                </View>
              )}

              <View className="flex-row mb-2" style={{ gap: 8 }}>
                <TouchableOpacity
                  onPress={handleCreateBackup}
                  activeOpacity={0.7}
                  disabled={!isAuthenticated || !!backupInfo?.exists}
                  className="flex-1 py-3 rounded-xl items-center"
                  style={{
                    backgroundColor: (!isAuthenticated || backupInfo?.exists) ? '#9CA3AF' : '#10B981',
                    opacity: (!isAuthenticated || backupInfo?.exists) ? 0.6 : 1,
                    ...Platform.select({
                      ios: {
                        shadowColor: '#10B981',
                        shadowOffset: { width: 0, height: 2 },
                        shadowOpacity: 0.3,
                        shadowRadius: 4,
                      },
                      android: {
                        elevation: 2,
                      },
                    }),
                  }}
                >
                  <Text className="text-white font-bold text-sm">Create</Text>
                </TouchableOpacity>

                {backupInfo?.exists && (
                  <TouchableOpacity
                    onPress={handleDeleteBackup}
                    activeOpacity={0.7}
                    disabled={!isAuthenticated}
                    className="flex-1 py-3 rounded-xl items-center"
                    style={{
                      backgroundColor: !isAuthenticated ? '#9CA3AF' : '#EF4444',
                      opacity: !isAuthenticated ? 0.6 : 1,
                      ...Platform.select({
                        ios: {
                          shadowColor: '#EF4444',
                          shadowOffset: { width: 0, height: 2 },
                          shadowOpacity: 0.3,
                          shadowRadius: 4,
                        },
                        android: {
                          elevation: 2,
                        },
                      }),
                    }}
                  >
                    <Text className="text-white font-bold text-sm">Delete</Text>
                  </TouchableOpacity>
                )}

                <TouchableOpacity
                  onPress={handleExportBackup}
                  activeOpacity={0.7}
                  disabled={!isAuthenticated}
                  className="flex-1 py-3 rounded-xl items-center"
                  style={{
                    backgroundColor: !isAuthenticated ? '#9CA3AF' : '#0052FF',
                    opacity: !isAuthenticated ? 0.6 : 1,
                    ...Platform.select({
                      ios: {
                        shadowColor: '#0052FF',
                        shadowOffset: { width: 0, height: 2 },
                        shadowOpacity: 0.3,
                        shadowRadius: 4,
                      },
                      android: {
                        elevation: 2,
                      },
                    }),
                  }}
                >
                  <Text className="text-white font-bold text-sm">Export</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={handleImportBackup}
                  activeOpacity={0.7}
                  disabled={!isAuthenticated}
                  className="flex-1 py-3 rounded-xl items-center bg-white"
                  style={{
                    borderWidth: 1.5,
                    borderColor: '#E5E7EB',
                    opacity: !isAuthenticated ? 0.5 : 1
                  }}
                >
                  <Text className="text-gray-700 font-bold text-sm">Import</Text>
                </TouchableOpacity>
              </View>

              <View className="mt-2">
                <Text className="text-gray-900 font-semibold text-sm mb-2">Restore from Path</Text>
                <Input
                  value={restorePathInput}
                  onChangeText={setRestorePathInput}
                  placeholder="Your backup file URL will go here"
                  className="mb-2 bg-gray-50"
                  autoCapitalize="none"
                  autoCorrect={false}
                />
                <TouchableOpacity
                  onPress={handleRestoreFromPath}
                  activeOpacity={0.7}
                  className="py-3 rounded-xl items-center"
                  style={{
                    backgroundColor: '#10B981',
                    ...Platform.select({
                      ios: {
                        // shadowColor: '#10B981',
                        shadowOffset: { width: 0, height: 2 },
                        shadowOpacity: 0.3,
                        shadowRadius: 4,
                      },
                      android: {
                        elevation: 2,
                      },
                    }),
                  }}
                >
                  <Text className="text-white font-bold text-sm">Restore from Path</Text>
                </TouchableOpacity>
              </View>
            </View>
            {/* About */}
            <View
              className="rounded-2xl p-4 mb-3"
              style={{
                backgroundColor: '#F0F4FF',
                borderWidth: 1,
                borderColor: '#DBEAFE',
              }}
            >
              <Text className="text-base font-bold text-gray-900 mb-1">About</Text>
              <Text className="text-gray-700 font-semibold text-sm">CrypKey v1.0.0</Text>
              <Text className="text-gray-600 text-xs mt-1.5 leading-5">
                Secure credential management with biometric protection and backup support.
              </Text>
            </View>

            {/* Powered By Footer - Add this after About section */}
            <View className="items-center mt-6 mb-8">
              <Text className="text-gray-400 text-xs mb-2">Powered by</Text>

              <View className="flex-row items-center">
                {/* LEFT IMAGE */}
                <Image
                  source={require('../../assets/images/ZAPLogo.png')}
                  style={{ width: 40, height: 40 }}
                  resizeMode="contain"
                />

                {/* TEXT */}
                <Text className="text-gray-700 font-bold text-base mx-2">Zap Solutionz</Text>

                {/* RIGHT IMAGE */}
                <Image
                  source={require('../../assets/images/slazzer-preview-m50f5.png')}
                  style={{ width: 40, height: 40 }}
                  resizeMode="contain"
                />
              </View>

              <Text className="text-gray-400 text-xs mt-1.5">
                © {new Date().getFullYear()} All rights reserved
              </Text>

              {/* SUPPORT EMAIL */}
              <Text className="text-gray-500 text-xs mt-1.5">
                For support or queries: <Text className="text-blue-600">support@zapwms.com</Text>
              </Text>
            </View>

          </View>
        </ScrollView>
      </KeyboardAvoidingView>
      <ErrorModal
        visible={errorModal.visible}
        title={errorModal.title}
        message={errorModal.message}
        suggestion={errorModal.suggestion}
        onClose={() => setErrorModal({ visible: false, title: '', message: '', suggestion: '' })}
      />
    </View>
  );
};


