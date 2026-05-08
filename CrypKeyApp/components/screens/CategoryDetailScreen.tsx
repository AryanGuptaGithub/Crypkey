// components/screens/CategoryDetailScreen.tsx

import { Bookmark, ChevronLeft, ChevronRight, Edit2, Palette, Plus, Search, Trash2, X } from 'lucide-react-native';
import React, { useState } from 'react';
import { Animated, Image, Modal, Platform, Pressable, ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import ColorPicker, { HueSlider, Panel1 } from 'reanimated-color-picker';
import * as SimpleIcons from 'simple-icons';
import { getColorForId } from '../../constants/colors';
import { Category, Item } from '../../types';

interface CategoryDetailScreenProps {
  category: Category;
  color?: string;
  onBack: () => void;
  onItemPress: (item: Item, color?: string) => void;
  onAddItem: () => void;
  onEditCategory: (category: Category) => void;
  onDeleteCategory: (category: Category) => void;
  onEditItem: (item: Item) => void;
  onDeleteItem: (item: Item) => void;
  onToggleItemBookmark?: (itemId: string) => void;
  onChangeItemColor?: (itemId: string, color: string) => void;
  bookmarkedItems?: string[];
}

export const CategoryDetailScreen: React.FC<CategoryDetailScreenProps> = ({
  category,
  color,
  onBack,
  onItemPress,
  onAddItem,
  onEditCategory,
  onDeleteCategory,
  onEditItem,
  onDeleteItem,
  onToggleItemBookmark,
  onChangeItemColor,
  bookmarkedItems = [],
}) => {
  const insets = useSafeAreaInsets();
  const headerColor = color || getColorForId(category.id);

  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchAnimation] = useState(new Animated.Value(0));
  const [showBookmarkedOnly, setShowBookmarkedOnly] = useState(false);
  const [colorPickerVisible, setColorPickerVisible] = useState(false);
  const [selectedItemForColor, setSelectedItemForColor] = useState<string | null>(null);

  // Badge scale animation for bookmarks
  const categoryBookmarkedCount = category.items.filter(item => bookmarkedItems.includes(item.id)).length;
  const [badgeScale] = useState(new Animated.Value(categoryBookmarkedCount > 0 ? 1 : 0));

  React.useEffect(() => {
    Animated.spring(badgeScale, {
      toValue: categoryBookmarkedCount > 0 ? 1 : 0,
      useNativeDriver: true,
      tension: 100,
      friction: 8,
    }).start();
  }, [categoryBookmarkedCount]);

  // Handle bookmark toggle
  const handleBookmarkToggle = (itemId: string, event?: any) => {
    if (event) {
      event.stopPropagation();
    }
    onToggleItemBookmark?.(itemId);
  };

  // Handle color picker
  const handleColorPickerOpen = (itemId: string, event?: any) => {
    if (event) {
      event.stopPropagation();
    }
    setSelectedItemForColor(itemId);
    setColorPickerVisible(true);
  };

  const handleColorSelect = (color: string) => {
    if (selectedItemForColor && onChangeItemColor) {
      onChangeItemColor(selectedItemForColor, color);
    }
    setColorPickerVisible(false);
    setSelectedItemForColor(null);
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

  // Filter items based on search and bookmark
  const getFilteredItems = () => {
    let filtered = category.items;

    // Apply bookmark filter
    if (showBookmarkedOnly) {
      filtered = filtered.filter(item => bookmarkedItems.includes(item.id));
    }

    // Apply search filter
    if (searchQuery.trim()) {
      filtered = filtered.filter(item =>
        item.title.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    return filtered;
  };

  const filteredItems = getFilteredItems();

  return (
    <View className="flex-1" style={{ backgroundColor: '#F5F5F5' }}>
      {/* Clean Header */}
      <View
        style={{
          paddingTop: insets.top + 20,
          paddingBottom: 20,
          paddingHorizontal: 20,
          backgroundColor: headerColor,
        }}
      >
        {/* Back Button + Actions Row */}
        <View className="flex-row items-center justify-between mb-5">
          <TouchableOpacity
            onPress={onBack}
            className="flex-row items-center active:opacity-70"
          >
            <ChevronLeft size={24} color="#FFFFFF" strokeWidth={2.5} />
            <Text className="text-white text-base font-semibold ml-1">Back</Text>
          </TouchableOpacity>

          <View className="flex-row items-center" style={{ gap: 10 }}>
            <Pressable
              onPress={onAddItem}
              className="flex-row items-center justify-center bg-white px-5 h-10 rounded-xl"
              style={{
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 3 },
                shadowOpacity: 0.2,
                shadowRadius: 5,
                elevation: 4,
              }}
            >
              <Plus size={20} color="#0033cc" strokeWidth={2.5} />
              <Text className="text-[#0033cc] text-sm font-bold ml-2">Add Item</Text>
            </Pressable>
          </View>
        </View>

        {/* Category Info */}
        <View className="flex-row items-center">
          <View
            className="w-16 h-16 rounded-2xl items-center justify-center mr-4 overflow-hidden"
            style={{
              backgroundColor:
                category.iconType === 'image' ? 'transparent' : 'rgba(255, 255, 255, 0.2)',
            }}
          >
            {category.iconType === "image" && category.imageUri ? (
              <Image
                source={{ uri: category.imageUri }}
                style={{ width: 64, height: 64, borderRadius: 16 }}
                resizeMode="cover"
              />
            ) : category.iconType === "icon" ? (
              <Icon name={category.icon} size={40} color="#ffffff" />
            ) : (
              <Text className="text-4xl">{category.icon}</Text>
            )}
          </View>
          <View className="flex-1">
            <Text className="text-white text-2xl font-bold">{category.name}</Text>
            <Text className="text-blue-100 mt-1 text-sm font-medium">
              {category.items.length} {category.items.length === 1 ? 'item' : 'items'}
            </Text>
          </View>
        </View>
      </View>

      {/* MAIN CONTENT */}
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingBottom: 100 }}
        showsVerticalScrollIndicator={false}
      >
        {category.items.length === 0 ? (
          <View className="items-center justify-center py-16 px-6">
            <View
              className="w-24 h-24 rounded-3xl items-center justify-center mb-5"
              style={{ backgroundColor: '#F0F4FF' }}
            >
              <Text className="text-5xl">📦</Text>
            </View>
            <Text className="text-gray-800 text-xl font-bold mb-2">No Items Yet</Text>
            <Text className="text-gray-500 text-center mb-8 px-4 leading-6">
              Tap the + button to add your first item to this category
            </Text>
          </View>
        ) : (
          <View className="px-5 pt-5">
            {/* Items List Header with Search & Bookmark */}
            <View className="mb-4">
              <View className="flex-row items-center justify-between px-1 mb-3">
                <Text className="text-gray-900 text-lg font-bold">
                  {showBookmarkedOnly ? 'Bookmarked Items' : 'All Items'}
                </Text>
                <View className="flex-row items-center" style={{ gap: 12 }}>
                  {/* Search Button */}
                  <TouchableOpacity
                    onPress={toggleSearch}
                    className="w-9 h-9 items-center justify-center rounded-full"
                    style={{
                      backgroundColor: isSearchOpen ? '#1446c6' : '#F0F4FF',
                      ...Platform.select({
                        ios: {
                          shadowColor: isSearchOpen ? '#1446c6' : '#000',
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
                      <Search size={18} color="#1446c6" strokeWidth={2.5} />
                    )}
                  </TouchableOpacity>

                  {/* Bookmark Filter Button with Badge */}
                  <View>
                    <TouchableOpacity
                      onPress={() => setShowBookmarkedOnly(!showBookmarkedOnly)}
                      className="w-10 h-10 items-center justify-center rounded-full"
                      style={{
                        backgroundColor: showBookmarkedOnly ? '#1446c6' : '#F0F4FF',
                        ...Platform.select({
                          ios: {
                            shadowColor: showBookmarkedOnly ? '#1446c6' : '#000',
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
                        color={showBookmarkedOnly ? '#FFFFFF' : '#1446c6'}
                        strokeWidth={2.5}
                        fill={showBookmarkedOnly ? '#FFFFFF' : 'none'}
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
                        borderColor: headerColor, // Matches header background for "cutout" effect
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
                        {categoryBookmarkedCount}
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
                      placeholder="Search items..."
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

            {/* Items List */}
            {filteredItems.length === 0 ? (
              <View className="items-center justify-center py-12">
                <View
                  className="w-20 h-20 rounded-2xl items-center justify-center mb-4"
                  style={{ backgroundColor: '#F0F4FF' }}
                >
                  {showBookmarkedOnly ? (
                    <Bookmark size={32} color="#1446c6" strokeWidth={2} />
                  ) : (
                    <Search size={32} color="#1446c6" strokeWidth={2} />
                  )}
                </View>
                <Text className="text-gray-900 text-lg font-bold mb-2">
                  {showBookmarkedOnly
                    ? 'No Bookmarked Items'
                    : 'No Items Found'}
                </Text>
                <Text className="text-gray-500 text-center px-8">
                  {showBookmarkedOnly
                    ? 'Bookmark items to quickly access them later'
                    : searchQuery
                      ? `No results for "${searchQuery}"`
                      : 'Try a different search term'}
                </Text>
              </View>
            ) : (
              filteredItems.map((item) => {
                const itemColor = item.customColor || getColorForId(item.id);
                const isBookmarked = bookmarkedItems.includes(item.id);

                return (
                  <Pressable
                    key={item.id}
                    onPress={() => onItemPress(item, itemColor)}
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
                        backgroundColor: itemColor,
                        ...Platform.select({
                          ios: {
                            shadowColor: itemColor,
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
                      <View
                        className="w-10 h-10 rounded-lg mr-3 items-center justify-center overflow-hidden bg-white"
                      >
                        {item.iconType === "image" && item.imageUri ? (
                          <Image
                            source={{ uri: item.imageUri }}
                            style={{ width: 40, height: 40, borderRadius: 8 }}
                            resizeMode="cover"
                          />
                        ) : item.iconType === "icon" ? (
                          <Icon name={item.icon} size={22} color={itemColor} />
                        ) : item.iconType === "brand" ? (
                          <View style={{ width: 22, height: 22 }}>
                            <Svg viewBox="0 0 24 24" width="100%" height="100%">
                              <Path
                                d={SimpleIcons[item.icon as keyof typeof SimpleIcons]?.path || ''}
                                fill={SimpleIcons[item.icon as keyof typeof SimpleIcons]?.hex ? `#${SimpleIcons[item.icon as keyof typeof SimpleIcons].hex}` : itemColor}
                              />
                            </Svg>
                          </View>
                        ) : (
                          <Text className="text-xl">{item.icon}</Text>
                        )}
                      </View>

                      {/* Info */}
                      <View className="flex-1 mr-2">
                        <Text
                          className="text-white font-bold text-base mb-0.5"
                          numberOfLines={1}
                        >
                          {item.title}
                        </Text>
                        <Text className="text-blue-100 text-xs font-medium">
                          {item.sections.reduce((acc, s) => acc + s.fields.length, 0)} fields
                        </Text>
                      </View>

                      {/* Actions */}
                      <View className="flex-row items-center" style={{ gap: 8 }}>
                        {/* Bookmark Button */}
                        <TouchableOpacity
                          onPress={(e) => {
                            e.stopPropagation();
                            handleBookmarkToggle(item.id);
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
                            handleColorPickerOpen(item.id);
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
                            onEditItem(item);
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
                            onDeleteItem(item);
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
              })
            )}
          </View>
        )}
      </ScrollView>

      {/* Color Picker Modal */}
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
                  selectedItemForColor
                    ? category.items.find((i) => i.id === selectedItemForColor)?.customColor ||
                    getColorForId(selectedItemForColor)
                    : '#6094fcff'
                }
                onCompleteJS={(result) => {
                  if (result && result.hex) {
                    handleColorSelect(result.hex);
                  }
                }}
                style={{ width: '100%', marginBottom: 30 }}
              >
                <Panel1 style={{ height: 250, marginBottom: 20 }} />
                <HueSlider style={{ height: 40, borderRadius: 20 }} />
              </ColorPicker>

              {/* Quick Select Swatches */}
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