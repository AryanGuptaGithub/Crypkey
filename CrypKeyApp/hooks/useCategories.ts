// hooks/useCategories.ts

import { useEffect, useState } from 'react';
import { StorageService } from '../services/storage.service';
import { Category, Item } from '../types';

export const useCategories = () => {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  // Load data on mount
  useEffect(() => {
    loadCategories();
  }, []);

  const loadCategories = async () => {
    try {
      const data = await StorageService.getData();
      setCategories(data);
    } catch (error) {
      console.error('Error loading categories:', error);
    } finally {
      setLoading(false);
    }
  };

  const saveCategories = async (updatedCategories: Category[]) => {
    try {
      await StorageService.saveData(updatedCategories);
      setCategories(updatedCategories);
    } catch (error) {
      console.error('Error saving categories:', error);
    }
  };

  const addCategory = async (name: string, icon: string, iconType?: 'emoji' | 'image' | 'icon', imageUri?: string) => {
    const newCategory: Category = {
      id: Date.now().toString(),
      name,
      icon,
      iconType,
      imageUri,
      items: [],
      createdAt: Date.now(),
    };
    await saveCategories([...categories, newCategory]);
  };

  const updateCategory = async (categoryId: string, updatedCategory: Partial<Category>) => {
    const updated = categories.map(cat =>
      cat.id === categoryId ? { ...cat, ...updatedCategory } : cat
    );
    await saveCategories(updated);
  };

  const deleteCategory = async (categoryId: string) => {
    const updated = categories.filter(cat => cat.id !== categoryId);
    await saveCategories(updated);
  };

  const addItem = async (categoryId: string, title: string, icon: string, iconType?: 'emoji' | 'image' | 'icon', imageUri?: string) => {
    const newItem: Item = {
      id: Date.now().toString(),
      title,
      icon,
      iconType,
      imageUri,
      sections: []
    };

    const updated = categories.map(cat =>
      cat.id === categoryId
        ? { ...cat, items: [...cat.items, newItem] }
        : cat
    );
    await saveCategories(updated);
    return newItem;
  };

  const updateItem = async (categoryId: string, itemId: string, updatedItem: Item) => {
    const updated = categories.map(cat =>
      cat.id === categoryId
        ? {
          ...cat,
          items: cat.items.map(item =>
            item.id === itemId ? updatedItem : item
          )
        }
        : cat
    );
    await saveCategories(updated);
  };

  const deleteItem = async (categoryId: string, itemId: string) => {
    const updated = categories.map(cat =>
      cat.id === categoryId
        ? { ...cat, items: cat.items.filter(item => item.id !== itemId) }
        : cat
    );
    await saveCategories(updated);
  };

  const restoreCategories = async (restoredCategories: Category[]) => {
    await saveCategories(restoredCategories);
  };

  return {
    categories,
    loading,
    addCategory,
    updateCategory,
    deleteCategory,
    addItem,
    updateItem,
    deleteItem,
    restoreCategories,
  };
};