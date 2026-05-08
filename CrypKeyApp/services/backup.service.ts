import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { Category } from '../types';

const BACKUP_FILENAME = 'password_manager_backup.json';

export const BackupService = {
  async createBackup(categories: Category[]): Promise<string | null> {
    try {
      let allCategories = [...categories];
      const fileUri = `${FileSystem.documentDirectory}${BACKUP_FILENAME}`;
      const fileInfo = await FileSystem.getInfoAsync(fileUri);
      if (fileInfo.exists) {
        try {
          const content = await FileSystem.readAsStringAsync(fileUri);
          const existingData = JSON.parse(content);
          if (existingData.categories && Array.isArray(existingData.categories)) {
            const existingCategories = existingData.categories as Category[];
            const currentMap = new Map(categories.map(c => [c.id, c]));
            const deletedCategories = existingCategories.filter(c => !currentMap.has(c.id));
            allCategories = [...categories, ...deletedCategories];
          }
        } catch (readError) {
          console.warn('Could not read existing backup for merge, creating new one.', readError);
        }
      }

      const backupData = {
        version: '1.0.0',
        timestamp: new Date().toISOString(),
        categories: allCategories,
      };

      const backupJson = JSON.stringify(backupData, null, 2);
      await FileSystem.writeAsStringAsync(fileUri, backupJson);
      return fileUri;
    } catch (error) {
      console.error('Error creating backup:', error);
      return null;
    }
  },

  // Export backup file (share it)
  async exportBackup(categories: Category[]): Promise<boolean> {
    try {
      const fileUri = await this.createBackup(categories);
      if (!fileUri) return false;

      const isAvailable = await Sharing.isAvailableAsync();
      if (isAvailable) {
        await Sharing.shareAsync(fileUri, {
          mimeType: 'application/json',
          dialogTitle: 'Save CrypKey Backup',
          UTI: 'public.json',
        });
        return true;
      }
      return false;
    } catch (error) {
      console.error('Error exporting backup:', error);
      return false;
    }
  },

  // Import backup from file picker
  async importBackup(): Promise<Category[] | null> {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: 'application/json',
        copyToCacheDirectory: true,
      });

      if (result.canceled || !result.assets || result.assets.length === 0) {
        return null;
      }

      const fileUri = result.assets[0].uri;
      const fileContent = await FileSystem.readAsStringAsync(fileUri);
      const backupData = JSON.parse(fileContent);

      if (backupData.categories && Array.isArray(backupData.categories)) {
        return backupData.categories;
      }

      return null;
    } catch (error) {
      console.error('Error importing backup:', error);
      return null;
    }
  },

  // Restore from specific path
  async restoreFromPath(filePath: string): Promise<Category[] | null> {
    try {
      // Check if file exists first
      const fileInfo = await FileSystem.getInfoAsync(filePath);

      if (!fileInfo.exists) {
        throw new Error('BACKUP_NOT_FOUND');
      }
      const fileContent = await FileSystem.readAsStringAsync(filePath);
      const backupData = JSON.parse(fileContent);
      if (backupData.categories && Array.isArray(backupData.categories)) {
        return backupData.categories;
      }
      throw new Error('INVALID_BACKUP_FORMAT');
    } catch (error: any) {
      console.error('Error restoring from path:', error);

      // Re-throw with specific error type for better handling
      if (error.message === 'BACKUP_NOT_FOUND') {
        throw error;
      } else if (error.message === 'INVALID_BACKUP_FORMAT') {
        throw error;
      } else if (error.message?.includes('JSON')) {
        throw new Error('INVALID_JSON');
      } else {
        throw new Error('RESTORE_FAILED');
      }
    }
  },

  // Get backup info
  async getBackupInfo(): Promise<{
    exists: boolean;
    timestamp?: string;
    size?: number;
  }> {
    try {
      const fileUri = `${FileSystem.documentDirectory}${BACKUP_FILENAME}`;
      const fileInfo = await FileSystem.getInfoAsync(fileUri);

      if (fileInfo.exists) {
        let timestamp = new Date(fileInfo.modificationTime || 0).toISOString();

        // Try to read the actual timestamp from the file content
        try {
          const content = await FileSystem.readAsStringAsync(fileUri);
          const data = JSON.parse(content);
          if (data.timestamp) {
            timestamp = data.timestamp;
          }
        } catch (e) {
          console.warn('Could not read timestamp from backup file content', e);
        }

        return {
          exists: true,
          timestamp: timestamp,
          size: fileInfo.size,
        };
      }

      return { exists: false };
    } catch (error) {
      console.error('Error getting backup info:', error);
      return { exists: false };
    }
  },

  // Delete backup file
  async deleteBackup(): Promise<boolean> {
    try {
      const fileUri = `${FileSystem.documentDirectory}${BACKUP_FILENAME}`;
      const fileInfo = await FileSystem.getInfoAsync(fileUri);
      if (fileInfo.exists) {
        await FileSystem.deleteAsync(fileUri);
        return true;
      }
      return false;
    } catch (error) {
      console.error('Error deleting backup:', error);
      return false;
    }
  },

  // Auto backup (called periodically)
  async autoBackup(categories: Category[]): Promise<void> {
    try {
      await this.createBackup(categories);

    } catch (error) {
      console.error('Auto backup failed:', error);
    }
  },
};