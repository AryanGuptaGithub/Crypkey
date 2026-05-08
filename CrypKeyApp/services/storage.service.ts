// services/storage.service.ts

import AsyncStorage from '@react-native-async-storage/async-storage';
import { Category } from '../types';

const STORAGE_KEY = 'password_manager_data';

export const StorageService = {
  async getData(): Promise<Category[]> {
    try {
      const value = await AsyncStorage.getItem(STORAGE_KEY);
      return value ? JSON.parse(value) : [];
    } catch (error) {

      return [];
    }
  },

  async saveData(categories: Category[]): Promise<void> {
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(categories));

    } catch (error) {
      console.error('Error saving data:', error);
      throw error;
    }
  },

  async clearData(): Promise<void> {
    try {
      await AsyncStorage.removeItem(STORAGE_KEY);

    } catch (error) {
      console.error('Error clearing data:', error);
      throw error;
    }
  },

  async saveBookmarks(categories: string[], items: string[]): Promise<void> {
    try {
      await AsyncStorage.setItem('bookmarked_categories', JSON.stringify(categories));
      await AsyncStorage.setItem('bookmarked_items', JSON.stringify(items));
    } catch (error) {
      console.error('Error saving bookmarks:', error);
    }
  },

  async getBookmarks(): Promise<{ categories: string[]; items: string[] }> {
    try {
      const categories = await AsyncStorage.getItem('bookmarked_categories');
      const items = await AsyncStorage.getItem('bookmarked_items');
      return {
        categories: categories ? JSON.parse(categories) : [],
        items: items ? JSON.parse(items) : [],
      };
    } catch (error) {
      console.error('Error loading bookmarks:', error);
      return { categories: [], items: [] };
    }
  }
};