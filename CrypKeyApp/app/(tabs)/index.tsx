// app/(tabs)/index.tsx

import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Text, View } from 'react-native';
import { AddCategoryModal } from '../../components/modals/AddCategoryModal';
import { AddItemModal } from '../../components/modals/AddItemModal';
import { AuthScreen } from '../../components/screens/AuthScreen';
import { CategoryDetailScreen } from '../../components/screens/CategoryDetailScreen';
import { HomeScreen } from '../../components/screens/HomeScreen';
import { ItemDetailScreen } from '../../components/screens/ItemDetailScreen';
import { useAuth } from '../../context/AuthContext';
import { useCategories } from '../../hooks/useCategories';
import { BackupService } from '../../services/backup.service';
import { StorageService } from '../../services/storage.service';
import { Category, Item, Screen } from '../../types';

export default function Index() {
  const {
    categories,
    loading,
    addCategory,
    updateCategory,
    deleteCategory,
    addItem,
    updateItem,
    deleteItem,
    restoreCategories,
  } = useCategories();

  const { isAuthenticated, setIsAuthenticated } = useAuth();
  const [currentScreen, setCurrentScreen] = useState<Screen | 'settings'>('home');
  const [selectedCategory, setSelectedCategory] = useState<Category | null>(null);
  const [selectedCategoryColor, setSelectedCategoryColor] = useState<string | undefined>(undefined);
  const [selectedItem, setSelectedItem] = useState<Item | null>(null);
  const [selectedItemColor, setSelectedItemColor] = useState<string | undefined>(undefined);
  const [showAddCategoryModal, setShowAddCategoryModal] = useState(false);
  const [showAddItemModal, setShowAddItemModal] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [editingItem, setEditingItem] = useState<Item | null>(null);
  const [bookmarkedCategories, setBookmarkedCategories] = useState<string[]>([]);
  const [bookmarkedItems, setBookmarkedItems] = useState<string[]>([]);

  // Load bookmarks on mount
  useEffect(() => {
    const loadBookmarks = async () => {
      const saved = await StorageService.getBookmarks();
      setBookmarkedCategories(saved.categories);
      setBookmarkedItems(saved.items);
    };
    loadBookmarks();
  }, []);
  useEffect(() => {
    // Auto-backup every time categories change
    if (categories.length > 0 && isAuthenticated) {
      BackupService.autoBackup(categories);
    }
  }, [categories, isAuthenticated]);

  // Sync selectedCategory and selectedItem with latest data from categories
  useEffect(() => {
    if (selectedCategory) {
      const updatedCategory = categories.find(cat => cat.id === selectedCategory.id);
      if (updatedCategory) {
        setSelectedCategory(updatedCategory);

        // Also sync selectedItem if it exists
        if (selectedItem) {
          const updatedItem = updatedCategory.items.find(item => item.id === selectedItem.id);
          if (updatedItem) {
            setSelectedItem(updatedItem);
          }
        }
      }
    }
  }, [categories]);

  // Navigation handlers
  const handleCategoryPress = (category: Category, color?: string) => {
    setSelectedCategory(category);
    setSelectedCategoryColor(color);
    setCurrentScreen('categoryDetail');
  };

  const handleItemPress = (item: Item, color?: string) => {
    setSelectedItem(item);
    setSelectedItemColor(color);
    setCurrentScreen('itemDetail');
  };

  const handleBackToHome = () => {
    setCurrentScreen('home');
    setSelectedCategory(null);
    setSelectedCategoryColor(undefined);
    setSelectedItem(null);
    setSelectedItemColor(undefined);
  };

  const handleBackToCategory = () => {
    setCurrentScreen('categoryDetail');
    setSelectedItem(null);
    setSelectedItemColor(undefined);
  };

  // Category actions
  const handleAddCategory = () => {
    setEditingCategory(null);
    setShowAddCategoryModal(true);
  };

  const handleEditCategory = (category: Category) => {
    setEditingCategory(category);
    setShowAddCategoryModal(true);
  };

  const handleDeleteCategory = (category: Category) => {
    Alert.alert(
      'Delete Category',
      `Are you sure you want to delete "${category.name}"? This will remove it from the app, but it will be preserved in your backup file.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            await deleteCategory(category.id);
            // Cleanup bookmarks for this category and its items
            setBookmarkedCategories(prev => {
              const next = prev.filter(id => id !== category.id);
              return next;
            });

            // Note: Persistence happens in useEffect for bookmarked state changes

            if (currentScreen === 'categoryDetail') {
              handleBackToHome();
            }
          },
        },
      ]
    );
  };

  const handleSaveCategory = async (name: string, icon: string, iconType?: 'emoji' | 'image' | 'icon', imageUri?: string) => {
    if (editingCategory) {
      await updateCategory(editingCategory.id, {
        name,
        icon,
        iconType,
        imageUri
      });
    } else {
      await addCategory(name, icon, iconType, imageUri);
    }
    setShowAddCategoryModal(false);
    setEditingCategory(null);
  };

  // Item actions
  const handleAddItem = () => {
    setEditingItem(null);
    setShowAddItemModal(true);
  };

  const handleEditItem = (item: Item) => {
    setEditingItem(item);
    setShowAddItemModal(true);
  };

  const handleDeleteItem = (item: Item) => {
    if (!selectedCategory) return;

    Alert.alert(
      'Delete Item',
      `Are you sure you want to delete "${item.title}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            await deleteItem(selectedCategory.id, item.id);
            // Cleanup bookmarks for this item
            setBookmarkedItems(prev => prev.filter(id => id !== item.id));

            if (currentScreen === 'itemDetail') {
              handleBackToCategory();
            }
            // Refresh selected category
            const updatedCategory = categories.find(cat => cat.id === selectedCategory.id);
            if (updatedCategory) {
              setSelectedCategory(updatedCategory);
            }
          },
        },
      ]
    );
  };

  const handleToggleItemBookmark = (itemId: string) => {
    setBookmarkedItems(prev => {
      const next = prev.includes(itemId)
        ? prev.filter(id => id !== itemId)
        : [...prev, itemId];
      return next;
    });
  };

  const handleChangeItemColor = async (itemId: string, color: string) => {
    if (!selectedCategory) return;

    const item = selectedCategory.items.find(i => i.id === itemId);
    if (item) {
      const updatedItem = { ...item, customColor: color };
      await updateItem(selectedCategory.id, itemId, updatedItem);

      // Refresh selected category
      const updatedCategory = categories.find(cat => cat.id === selectedCategory.id);
      if (updatedCategory) {
        setSelectedCategory(updatedCategory);
      }
    }
  };

  const handleToggleBookmark = (categoryId: string) => {
    setBookmarkedCategories(prev => {
      const next = prev.includes(categoryId)
        ? prev.filter(id => id !== categoryId)
        : [...prev, categoryId];
      return next;
    });
  };

  // Effect to persist bookmarks whenever they change
  useEffect(() => {
    if (isAuthenticated) {
      StorageService.saveBookmarks(bookmarkedCategories, bookmarkedItems);
    }
  }, [bookmarkedCategories, bookmarkedItems, isAuthenticated]);

  // Effect to clean up orphaned bookmarks when categories change
  useEffect(() => {
    if (categories.length > 0 && bookmarkedCategories.length > 0) {
      const validIds = new Set(categories.map(c => c.id));
      const filtered = bookmarkedCategories.filter(id => validIds.has(id));

      if (filtered.length !== bookmarkedCategories.length) {
        setBookmarkedCategories(filtered);
      }
    }
  }, [categories]);

  const handleChangeColor = async (categoryId: string, color: string) => {
    const category = categories.find(cat => cat.id === categoryId);
    if (category) {
      await updateCategory(categoryId, {
        ...category,
        customColor: color,
      });
    }
  };

  const handleSaveItem = async (title: string, icon: string, iconType?: 'emoji' | 'image' | 'icon', imageUri?: string) => {
    if (!selectedCategory) return;

    if (editingItem) {
      // Update existing item metadata (title/icon)
      const updatedItemData = { ...editingItem, title, icon, iconType, imageUri };
      await updateItem(selectedCategory.id, editingItem.id, updatedItemData);

      // Refresh state
      if (selectedItem && selectedItem.id === editingItem.id) {
        setSelectedItem(updatedItemData);
      }
    } else {
      // Create new item
      await addItem(selectedCategory.id, title, icon, iconType, imageUri);
    }

    setShowAddItemModal(false);
    setEditingItem(null);

    // Refresh the selected category
    const updatedCategory = categories.find(cat => cat.id === selectedCategory.id);
    if (updatedCategory) {
      setSelectedCategory(updatedCategory);
    }
  };

  const handleSaveItemChanges = async (updatedItem: Item) => {
    if (!selectedCategory) return;
    await updateItem(selectedCategory.id, updatedItem.id, updatedItem);

    // Refresh the selected category and item
    const updatedCategory = categories.find(cat => cat.id === selectedCategory.id);
    if (updatedCategory) {
      setSelectedCategory(updatedCategory);
      const refreshedItem = updatedCategory.items.find(item => item.id === updatedItem.id);
      if (refreshedItem) {
        setSelectedItem(refreshedItem);
      }
    }
  };

  // Restore data handler
  const handleRestoreData = async (restoredCategories: Category[]) => {
    await restoreCategories(restoredCategories);
    setCurrentScreen('home');
  };

  // Show auth screen if not authenticated
  if (!isAuthenticated) {
    return <AuthScreen onAuthenticated={() => setIsAuthenticated(true)} />;
  }

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-gray-50">
        <ActivityIndicator size="large" color="#3B82F6" />
        <Text className="text-gray-600 mt-4">Loading...</Text>
      </View>
    );
  }

  return (
    <View className="flex-1">
      {currentScreen === 'home' && (
        <HomeScreen
          categories={categories}
          onCategoryPress={handleCategoryPress}
          onAddCategory={handleAddCategory}
          onEditCategory={handleEditCategory}
          onDeleteCategory={handleDeleteCategory}
          onToggleBookmark={handleToggleBookmark}
          onChangeColor={handleChangeColor}
          bookmarkedCategories={bookmarkedCategories}
        />
      )}

      {currentScreen === 'categoryDetail' && selectedCategory && (
        <CategoryDetailScreen
          category={selectedCategory}
          color={selectedCategoryColor}
          onBack={handleBackToHome}
          onItemPress={handleItemPress}
          onAddItem={handleAddItem}
          onEditCategory={handleEditCategory}
          onDeleteCategory={handleDeleteCategory}
          onEditItem={handleEditItem}
          onDeleteItem={handleDeleteItem}
          onToggleItemBookmark={handleToggleItemBookmark}
          onChangeItemColor={handleChangeItemColor}
          bookmarkedItems={bookmarkedItems}
        />
      )}

      {currentScreen === 'itemDetail' && selectedItem && (
        <ItemDetailScreen
          item={selectedItem}
          color={selectedItemColor}
          onBack={handleBackToCategory}
          onSave={handleSaveItemChanges}
        />
      )}

      <AddCategoryModal
        key={editingCategory ? editingCategory.id : 'create-category'}
        visible={showAddCategoryModal}
        onClose={() => {
          setShowAddCategoryModal(false);
          setEditingCategory(null);
        }}
        onSave={handleSaveCategory}
        initialData={editingCategory}
      />

      <AddItemModal
        key={editingItem ? editingItem.id : 'create-item'}
        visible={showAddItemModal}
        onClose={() => {
          setShowAddItemModal(false);
          setEditingItem(null);
        }}
        onSave={handleSaveItem}
        initialData={editingItem}
      />
    </View>
  );
}