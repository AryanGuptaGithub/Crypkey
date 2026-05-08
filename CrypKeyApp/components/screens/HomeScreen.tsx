// components/screens/HomeScreen.tsx

import { Bookmark, ChevronRight, Edit2, FolderKey, Lock, Palette, Plus, Search, Trash2, X } from 'lucide-react-native';
import React, { useState } from 'react';
import {
  Alert,
  Animated,
  Image,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import ColorPicker, { HueSlider, Panel1 } from 'reanimated-color-picker';
import { getLightShadeForId } from '../../constants/colors';
import { Category } from '../../types';


interface HomeScreenProps {
  categories: Category[];
  onCategoryPress: (category: Category, color?: string) => void;
  onAddCategory: () => void;
  onEditCategory: (category: Category) => void;
  onDeleteCategory: (category: Category) => void;
  onToggleBookmark?: (categoryId: string) => void;
  onChangeColor?: (categoryId: string, color: string) => void;
  bookmarkedCategories?: string[];
}

// Icon Renderer Component
const CategoryIcon: React.FC<{
  category: Category;
  size?: number;
  color?: string;
}> = ({ category, size = 24, color = '#6366F1' }) => {
  if (category.iconType === 'image' && category.imageUri) {
    return (
      <Image
        source={{ uri: category.imageUri }}
        style={{ width: size + 12, height: size + 12, borderRadius: 8 }}
        resizeMode="cover"
      />
    );
  }

  if (category.iconType === 'icon') {
    return (
      <Icon
        name={category.icon}
        size={size}
        color={color}
      />
    );
  }

  // Default emoji
  return <Text style={{ fontSize: size }}>{category.icon}</Text>;
};

export const HomeScreen: React.FC<HomeScreenProps> = ({
  categories,
  onCategoryPress,
  onAddCategory,
  onEditCategory,
  onDeleteCategory,
  onToggleBookmark,
  onChangeColor,
  bookmarkedCategories = [],
}) => {
  const insets = useSafeAreaInsets();
  const [viewMode, setViewMode] = useState<'all' | 'recent' | 'bookmarked'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchAnimation] = useState(new Animated.Value(0));
  const [colorPickerVisible, setColorPickerVisible] = useState(false);
  const [selectedCategoryForColor, setSelectedCategoryForColor] = useState<string | null>(null);

  // Badge scale animation for bookmarks
  const [badgeScale] = useState(new Animated.Value(bookmarkedCategories.length > 0 ? 1 : 0));

  React.useEffect(() => {
    Animated.spring(badgeScale, {
      toValue: bookmarkedCategories.length > 0 ? 1 : 0,
      useNativeDriver: true,
      tension: 100,
      friction: 8,
    }).start();
  }, [bookmarkedCategories.length]);

  // Handle bookmark toggle with proper event stopping
  const handleBookmarkToggle = (categoryId: string, event?: any) => {
    if (event) {
      event.stopPropagation();
    }
    onToggleBookmark?.(categoryId);
  };

  // Handle color picker
  const handleColorPickerOpen = (categoryId: string, event?: any) => {
    if (event) {
      event.stopPropagation();
    }
    setSelectedCategoryForColor(categoryId);
    setColorPickerVisible(true);
  };

  const handleColorSelect = (color: string) => {
    if (selectedCategoryForColor && onChangeColor) {
      onChangeColor(selectedCategoryForColor, color);
    }
    setColorPickerVisible(false);
    setSelectedCategoryForColor(null);
  };

  // Calculate stats
  const totalCategories = categories.length;
  const totalItems = categories.reduce((sum, cat) => sum + cat.items.length, 0);
  const recentCategories = [...categories]
    .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
    .slice(0, 3);

  // Filter categories based on view mode and search
  const getFilteredCategories = () => {
    let filtered = categories;

    // Apply view mode filter
    if (viewMode === 'recent') {
      filtered = recentCategories;
    } else if (viewMode === 'bookmarked') {
      filtered = categories.filter(cat => bookmarkedCategories.includes(cat.id));
    }

    // Apply search filter
    if (searchQuery.trim()) {
      filtered = filtered.filter(cat =>
        cat.name.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    return filtered;
  };

  const filteredCategories = getFilteredCategories();

  const handleLongPress = (category: Category) => {
    Alert.alert(
      'Manage Category',
      `What would you like to do with "${category.name}"?`,
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Edit',
          onPress: () => onEditCategory(category),
        },
        {
          text: 'Delete',
          onPress: () => onDeleteCategory(category),
          style: 'destructive',
        },
      ]
    );
  };

  const toggleSearch = () => {
    const toValue = isSearchOpen ? 0 : 1;
    setIsSearchOpen(!isSearchOpen);

    Animated.spring(searchAnimation, {
      toValue,
      useNativeDriver: false,
      tension: 50,
      friction: 7,
    }).start();

    if (isSearchOpen) {
      setSearchQuery('');
    }
  };

  const searchHeight = searchAnimation.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 68],
  });

  const searchOpacity = searchAnimation.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [0, 0, 1],
  });

  return (
    <View
      className="flex-1"
      style={{
        backgroundColor: categories.length === 0 ? '#838383ff' : '#F5F5F5',
      }}
    >

      {/* Clean Header */}
      <View
        style={{
          paddingTop: insets.top > 0 ? insets.top + 20 : 50,
          paddingBottom: 20,
          paddingHorizontal: 20,
          backgroundColor: '#026ae6',
        }}
      >
        <View className="flex-row items-center justify-between mb-6">
          <View className="flex-row items-center flex-1 mr-3">
            <View
              className="w-14 h-14 mr-3 items-center justify-center overflow-hidden"
              style={{
                backgroundColor: '#026ae6',
                borderRadius: 14,
                ...Platform.select({
                  ios: {
                    shadowColor: '#000',
                    shadowOffset: { width: 0, height: 6 },
                    shadowOpacity: 0.25,
                    shadowRadius: 8,
                  },
                  android: {
                    elevation: 6,
                  },
                }),
              }}
            >
              <Image
                source={require('../../assets/images/password-manager-icon.png')}
                style={{ width: 56, height: 56 }}
                resizeMode="cover"
              />
            </View>
            <View className="flex-1">
              <Text
                className="text-white text-xl tracking-tight"
                numberOfLines={1}
                adjustsFontSizeToFit
                style={{ fontFamily: 'Atmospheric' }}
              >
                <Text className="text-red-500" style={{ fontFamily: 'Atmospheric' }}>C</Text>ryp<Text className="text-red-500" style={{ fontFamily: 'Atmospheric' }}>K</Text>ey
              </Text>

              <Text className="text-white/70 text-xs mt-0.5">Stock. Lock. Fortify.</Text>
            </View>
          </View>
          <Pressable
            onPress={onAddCategory}
            className="flex-row items-center justify-center bg-white px-5 h-10 rounded-xl flex-shrink-0"
            style={{
              ...Platform.select({
                ios: {
                  shadowColor: '#000',
                  shadowOffset: { width: 0, height: 3 },
                  shadowOpacity: 0.2,
                  shadowRadius: 5,
                },
                android: {
                  elevation: 4,
                },
              }),
            }}
          >
            <Plus size={20} color="#026ae6" strokeWidth={2.5} />
            <Text className="text-[#026ae6] text-sm font-bold ml-2">Add Category</Text>
          </Pressable>
        </View>

        {/* Tab Switcher */}
        <View
          className="flex-row rounded-2xl p-1.5"
          style={{
            backgroundColor: 'rgba(255, 255, 255, 0.12)',
          }}
        >
          <Pressable
            onPress={() => setViewMode('all')}
            className={`flex-1 py-3.5 rounded-xl items-center ${viewMode === 'all' ? 'bg-white' : ''
              }`}
            style={
              viewMode === 'all'
                ? Platform.select({
                  ios: {
                    shadowColor: '#000',
                    shadowOffset: { width: 0, height: 2 },
                    shadowOpacity: 0.12,
                    shadowRadius: 4,
                  },
                  android: {
                    elevation: 3,
                  },
                })
                : {}
            }
          >
            <Text
              className={`font-bold text-sm ${viewMode === 'all' ? 'text-[#026ae6]' : 'text-white'
                }`}
              style={{ opacity: viewMode === 'all' ? 1 : 0.85 }}
            >
              All Categories
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setViewMode('recent')}
            className={`flex-1 py-3.5 rounded-xl items-center ${viewMode === 'recent' ? 'bg-white' : ''
              }`}
            style={
              viewMode === 'recent'
                ? Platform.select({
                  ios: {
                    shadowColor: '#000',
                    shadowOffset: { width: 0, height: 2 },
                    shadowOpacity: 0.12,
                    shadowRadius: 4,
                  },
                  android: {
                    elevation: 3,
                  },
                })
                : {}
            }
          >
            <Text
              className={`font-bold text-sm ${viewMode === 'recent' ? 'text-[#026ae6]' : 'text-white'
                }`}
              style={{ opacity: viewMode === 'recent' ? 1 : 0.85 }}
            >
              Recent Categories
            </Text>
          </Pressable>
        </View>
      </View>

      {/* MAIN CONTENT */}
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingBottom: 100 }}
        showsVerticalScrollIndicator={false}
      >
        {categories.length === 0 ? (
          <View className="items-center justify-center px-6" style={{ minHeight: 600 }}>
            {/* Logo Section - Takes up more space */}
            <View className="items-center justify-center mb-2" style={{ height: 400, width: 400 }}>
              <Image
                source={require('../../assets/images/password-manager-icon.png')}
                style={{ width: 400, height: 400 }}
                resizeMode="contain"
              />
            </View>

            {/* Text and Button Section */}
            <View className="items-center">
              {/* Heading */}
              <Text className="text-gray-800 text-3xl font-bold mb-1 text-center">
                Start Managing Your Passwords!
              </Text>

              {/* Subtitle */}
              <Text className="font-bold text-center mb-8 px-4 leading-6 text-base">
                Create your first category to securely organize your passwords and credentials
              </Text>

              {/* Add Button */}
              <Pressable
                onPress={onAddCategory}
                className="bg-blue-600 px-12 py-4 rounded-2xl"
                style={styles.addButtonShadow}
              >
                <Text className="text-white font-bold text-lg">+ Add Category</Text>
              </Pressable>
            </View>
          </View>


        ) : (
          <View className="px-5 pt-5">
            {/* Stats Cards */}
            <View className="flex-row mb-6" style={{ gap: 12 }}>
              {/* Categories Card */}
              <Pressable className="flex-1">
                <View className="rounded-3xl p-5 bg-white" style={styles.statCard}>
                  <View className="flex-row items-center justify-between mb-3">
                    <Text className="text-gray-900 font-semibold text-sm">Categories</Text>
                    <View className="w-8 h-8 rounded-full bg-blue-50 items-center justify-center">
                      <FolderKey size={16} color="#026ae6" strokeWidth={2.5} />
                    </View>
                  </View>
                  <Text className="text-gray-900 text-3xl font-bold mb-1">{totalCategories}</Text>
                  <Text className="text-[#026ae6] text-xs font-medium">Total Categories</Text>
                </View>
              </Pressable>

              {/* Items Card */}
              <Pressable className="flex-1">
                <View
                  className="rounded-3xl p-5"
                  style={[styles.statCard, { backgroundColor: '#026ae6' }]}
                >
                  <View className="flex-row items-center justify-between mb-3">
                    <Text className="text-white font-semibold text-sm">Items</Text>
                    <View className="w-8 h-8 rounded-full bg-white/20 items-center justify-center">
                      <Lock size={16} color="#FFFFFF" strokeWidth={2.5} />
                    </View>
                  </View>
                  <Text className="text-white text-3xl font-bold mb-1">{totalItems}</Text>
                  <Text className="text-blue-100 text-xs font-medium">Total Items</Text>
                </View>
              </Pressable>
            </View>

            {/* Categories List Header with Search & Bookmark */}
            <View className="mb-4">
              <View className="flex-row items-center justify-between px-1 mb-3">
                <Text className="text-gray-900 text-lg font-bold">
                  {viewMode === 'all'
                    ? 'All Categories'
                    : viewMode === 'recent'
                      ? 'Recent'
                      : 'Bookmarked'}
                </Text>
                <View className="flex-row items-center" style={{ gap: 12 }}>
                  {/* Search Button */}
                  <TouchableOpacity
                    onPress={toggleSearch}
                    className="w-9 h-9 items-center justify-center rounded-full"
                    style={{
                      backgroundColor: isSearchOpen ? '#026ae6' : '#F0F4FF',
                      ...Platform.select({
                        ios: {
                          shadowColor: isSearchOpen ? '#026ae6' : '#000',
                          shadowOffset: { width: 0, height: 2 },
                          shadowOpacity: 0.15,
                          shadowRadius: 3,
                        },
                        android: {
                          elevation: 2,
                        },
                      }),
                    }}
                  >
                    {isSearchOpen ? (
                      <X size={18} color="#FFFFFF" strokeWidth={2.5} />
                    ) : (
                      <Search size={18} color="#026ae6" strokeWidth={2.5} />
                    )}
                  </TouchableOpacity>

                  {/* Bookmark Filter Button with Badge */}
                  <View>
                    <TouchableOpacity
                      onPress={() => setViewMode(viewMode === 'bookmarked' ? 'all' : 'bookmarked')}
                      className="w-10 h-10 items-center justify-center rounded-full"
                      style={{
                        backgroundColor: viewMode === 'bookmarked' ? '#026ae6' : '#F0F4FF',
                        ...Platform.select({
                          ios: {
                            shadowColor: viewMode === 'bookmarked' ? '#026ae6' : '#000',
                            shadowOffset: { width: 0, height: 2 },
                            shadowOpacity: 0.15,
                            shadowRadius: 3,
                          },
                          android: {
                            elevation: 2,
                          },
                        }),
                      }}
                    >
                      <Bookmark
                        size={18}
                        color={viewMode === 'bookmarked' ? '#FFFFFF' : '#026ae6'}
                        strokeWidth={2.5}
                        fill={viewMode === 'bookmarked' ? '#FFFFFF' : 'none'}
                      />
                    </TouchableOpacity>

                    {/* Counter Badge */}
                    <Animated.View
                      style={{
                        position: 'absolute',
                        top: -5,
                        right: -5,
                        backgroundColor: '#FF3B30', // Deep Apple-style red
                        minWidth: 18,
                        height: 18,
                        borderRadius: 9,
                        justifyContent: 'center',
                        alignItems: 'center',
                        paddingHorizontal: 4,
                        borderWidth: 1.5,
                        borderColor: '#026ae6', // Matches header background for "cutout" effect
                        transform: [{ scale: badgeScale }],
                        zIndex: 10,
                      }}
                    >
                      <Text
                        style={{
                          color: 'white',
                          fontSize: 10,
                          fontWeight: '900',
                          textAlign: 'center',
                        }}
                      >
                        {bookmarkedCategories.length}
                      </Text>
                    </Animated.View>
                  </View>
                </View>
              </View>

              {/* Animated Search Input */}
              {isSearchOpen && (
                <Animated.View
                  style={{
                    height: searchHeight,
                    opacity: searchOpacity,
                    marginBottom: 12,
                  }}
                >
                  <View
                    className="bg-white rounded-xl px-4 flex-row items-center"
                    style={{
                      height: 56,
                      ...Platform.select({
                        ios: {
                          shadowColor: '#000',
                          shadowOffset: { width: 0, height: 2 },
                          shadowOpacity: 0.08,
                          shadowRadius: 4,
                        },
                        android: {
                          elevation: 2,
                        },
                      }),
                    }}
                  >
                    <Search size={20} color="#9CA3AF" strokeWidth={2.5} />
                    <TextInput
                      value={searchQuery}
                      onChangeText={setSearchQuery}
                      placeholder="Search categories..."
                      placeholderTextColor="#9CA3AF"
                      style={{
                        flex: 1,
                        marginLeft: 12,
                        fontSize: 16,
                        color: '#111827',
                        height: 56,
                        paddingVertical: 0,
                      }}
                      autoFocus={isSearchOpen}
                    />
                    {searchQuery.length > 0 && (
                      <TouchableOpacity
                        onPress={() => setSearchQuery('')}
                        style={{ padding: 4 }}
                      >
                        <X size={20} color="#9CA3AF" strokeWidth={2.5} />
                      </TouchableOpacity>
                    )}
                  </View>
                </Animated.View>
              )}
            </View>

            {/* Categories List */}
            {filteredCategories.length === 0 ? (
              <View className="items-center justify-center py-12">
                <View
                  className="w-20 h-20 rounded-2xl items-center justify-center mb-4"
                  style={{ backgroundColor: '#F0F4FF' }}
                >
                  {viewMode === 'bookmarked' ? (
                    <Bookmark size={32} color="#026ae6" strokeWidth={2} />
                  ) : (
                    <Search size={32} color="#026ae6" strokeWidth={2} />
                  )}
                </View>
                <Text className="text-gray-900 text-lg font-bold mb-2">
                  {viewMode === 'bookmarked'
                    ? 'No Bookmarked Categories'
                    : 'No Categories Found'}
                </Text>
                <Text className="text-gray-500 text-center px-8">
                  {viewMode === 'bookmarked'
                    ? 'Bookmark categories to quickly access them later'
                    : searchQuery
                      ? `No results for "${searchQuery}"`
                      : 'Try a different search term'}
                </Text>
              </View>
            ) : (
              <View>
                {filteredCategories.map((category, index) => {
                  const cardColor = category.customColor || getLightShadeForId(category.id);

                  const isBookmarked = bookmarkedCategories.includes(category.id);

                  return (
                    <Pressable
                      key={category.id}
                      onPress={() => onCategoryPress(category, cardColor)}
                      onLongPress={() => handleLongPress(category)}
                      delayLongPress={500}
                      android_ripple={{ color: 'rgba(255, 255, 255, 0.2)' }}
                      className="mb-3"
                      style={({ pressed }) => [
                        {
                          opacity: pressed && Platform.OS === 'ios' ? 0.9 : 1,
                          transform: [{ scale: pressed && Platform.OS === 'ios' ? 0.98 : 1 }],
                        },
                      ]}
                    >
                      <View
                        className="rounded-xl px-3 py-3 flex-row items-center"
                        style={{
                          backgroundColor: cardColor,
                          ...Platform.select({
                            ios: {
                              shadowColor: cardColor,
                              shadowOffset: { width: 0, height: 2 },
                              shadowOpacity: 0.3,
                              shadowRadius: 4,
                            },
                            android: {
                              elevation: 3,
                            },
                          }),
                        }}
                      >
                        {/* Icon */}
                        <View className="w-10 h-10 rounded-lg mr-3 items-center justify-center bg-white">
                          <CategoryIcon category={category} size={22} color={cardColor} />
                        </View>

                        {/* Info */}
                        <View className="flex-1 mr-2">
                          <Text className="text-white font-bold text-base mb-0.5" numberOfLines={1}>
                            {category.name}
                          </Text>
                          <Text className="text-white text-xs font-medium">
                            {category.items.length}{' '}
                            {category.items.length === 1 ? 'item' : 'items'}
                          </Text>
                        </View>

                        {/* Actions */}
                        <View className="flex-row items-center" style={{ gap: 8 }}>
                          {/* Bookmark Button */}
                          <TouchableOpacity
                            onPress={(e) => {
                              e.stopPropagation();
                              handleBookmarkToggle(category.id);
                            }}
                            className="w-8 h-8 items-center justify-center rounded-full"
                            style={{ backgroundColor: 'rgba(255, 255, 255, 0.2)' }}
                            activeOpacity={0.7}
                          >
                            <Bookmark
                              size={14}
                              color="#FFFFFF"
                              strokeWidth={2.5}
                              fill={isBookmarked ? '#FFFFFF' : 'none'}
                            />
                          </TouchableOpacity>

                          {/* Color Palette Button */}
                          <TouchableOpacity
                            onPress={(e) => {
                              e.stopPropagation();
                              handleColorPickerOpen(category.id);
                            }}
                            className="w-8 h-8 items-center justify-center rounded-full"
                            style={{ backgroundColor: 'rgba(255, 255, 255, 0.2)' }}
                            activeOpacity={0.7}
                          >
                            <Palette size={14} color="#FFFFFF" strokeWidth={2.5} />
                          </TouchableOpacity>

                          {/* Edit Button */}
                          <TouchableOpacity
                            onPress={(e) => {
                              e.stopPropagation();
                              onEditCategory(category);
                            }}
                            className="w-8 h-8 items-center justify-center rounded-full"
                            style={{ backgroundColor: 'rgba(255, 255, 255, 0.2)' }}
                            activeOpacity={0.7}
                          >
                            <Edit2 size={14} color="#FFFFFF" strokeWidth={2.5} />
                          </TouchableOpacity>

                          {/* Delete Button */}
                          <TouchableOpacity
                            onPress={(e) => {
                              e.stopPropagation();
                              onDeleteCategory(category);
                            }}
                            className="w-8 h-8 items-center justify-center rounded-full"
                            style={{ backgroundColor: 'rgba(255, 255, 255, 0.2)' }}
                            activeOpacity={0.7}
                          >
                            <Trash2 size={14} color="#FFFFFF" strokeWidth={2.5} />
                          </TouchableOpacity>

                          <ChevronRight size={18} color="rgba(255, 255, 255, 0.6)" strokeWidth={2.5} />
                        </View>
                      </View>
                    </Pressable>
                  );
                })}
              </View>
            )}
          </View>
        )}
      </ScrollView>

      {/* Color Picker Modal with Reanimated Color Picker */}
      <Modal
        visible={colorPickerVisible}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setColorPickerVisible(false)}
      >
        <View
          style={{
            flex: 1,
            backgroundColor: 'rgba(0, 0, 0, 0.5)',
            justifyContent: 'flex-end',
          }}
        >
          <Pressable
            style={{ flex: 1 }}
            onPress={() => setColorPickerVisible(false)}
          />

          <View
            style={{
              backgroundColor: '#FFFFFF',
              borderTopLeftRadius: 24,
              borderTopRightRadius: 24,
              paddingBottom: 40,
              ...Platform.select({
                ios: {
                  shadowColor: '#000',
                  shadowOffset: { width: 0, height: -4 },
                  shadowOpacity: 0.3,
                  shadowRadius: 20,
                },
                android: {
                  elevation: 10,
                },
              }),
            }}
          >
            {/* Header */}
            <View
              style={{
                paddingHorizontal: 24,
                paddingTop: 24,
                paddingBottom: 16,
                borderBottomWidth: 1,
                borderBottomColor: '#F3F4F6',
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <View>
                <Text style={{ color: '#111827', fontSize: 24, fontWeight: 'bold' }}>
                  Choose Color
                </Text>
                <Text style={{ color: '#6B7280', fontSize: 14, marginTop: 4 }}>
                  Pick any color you like
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => setColorPickerVisible(false)}
                style={{
                  width: 40,
                  height: 40,
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderRadius: 20,
                  backgroundColor: '#F3F4F6',
                }}
              >
                <X size={20} color="#6B7280" strokeWidth={2.5} />
              </TouchableOpacity>
            </View>

            {/* Color Picker */}
            <ScrollView
              style={{ paddingHorizontal: 24, paddingTop: 24, paddingBottom: 24 }}
              showsVerticalScrollIndicator={false}
            >
              <ColorPicker
                value={
                  selectedCategoryForColor
                    ? categories.find((c) => c.id === selectedCategoryForColor)?.customColor ||
                    getLightShadeForId(selectedCategoryForColor)
                    : '#6094fcff'
                }
                onCompleteJS={(result) => {
                  // Use onCompleteJS for non-worklet functions
                  if (result && result.hex) {
                    handleColorSelect(result.hex);
                  }
                }}
                style={{ width: '100%', marginBottom: 30 }}
              >
                <Panel1 style={{ height: 250, marginBottom: 20 }} />
                <HueSlider style={{ height: 40, borderRadius: 20 }} />
              </ColorPicker>

              {/* Premium Color Swatches for Quick Selection */}
              <View style={{ marginTop: 20 }}>
                <Text
                  style={{
                    color: '#374151',
                    fontSize: 14,
                    fontWeight: '600',
                    marginBottom: 12,
                  }}
                >
                  Quick Select
                </Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
                  {[
                    '#6094fcff', '#081141ff', '#ed5638ff', '#1c8697ff', '#386db6ff',
                    '#a0a4a2ff', '#6f45b8ff', '#6c9dfdff', '#6d6414ff', '#177378ff',
                    '#DC2626', '#F59E0B', '#10B981', '#3B82F6', '#8B5CF6',
                  ].map((color, index) => (
                    <TouchableOpacity
                      key={index}
                      onPress={() => handleColorSelect(color)}
                      style={{
                        width: 45,
                        height: 45,
                        borderRadius: 12,
                        backgroundColor: color,
                        borderWidth: 2,
                        borderColor: '#E5E7EB',
                        ...Platform.select({
                          ios: {
                            shadowColor: color,
                            shadowOffset: { width: 0, height: 2 },
                            shadowOpacity: 0.3,
                            shadowRadius: 4,
                          },
                          android: {
                            elevation: 3,
                          },
                        }),
                      }}
                      activeOpacity={0.7}
                    />
                  ))}
                </View>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  addButtonShadow: {
    ...Platform.select({
      ios: {
        shadowColor: '#2563EB',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
      },
      android: {
        elevation: 4,
      },
    }),
  },
  activeTab: {
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 4,
      },
      android: {
        elevation: 2,
      },
    }),
  },
  statCard: {
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.05,
        shadowRadius: 12,
      },
      android: {
        elevation: 3,
      },
    }),
  },
});