// components/modals/AddItemModal.tsx

import { EMOJI_CATEGORIES, POPULAR_ICONS } from '@/constants/fieldTypes';
import * as ImagePicker from 'expo-image-picker';
import { Camera, Check, ImageIcon, Search, Smile, Sparkles, X } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { Alert, Image, KeyboardAvoidingView, Modal, Platform, ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import glyphMap from 'react-native-vector-icons/glyphmaps/MaterialCommunityIcons.json';
import { DEEP_PALETTE, getColorForId } from '../../constants/colors';
import { Item } from '../../types';
import { Input } from '../common/Input';

interface AddItemModalProps {
  visible: boolean;
  onClose: () => void;
  onSave: (title: string, icon: string, iconType?: 'emoji' | 'image' | 'icon', imageUri?: string) => void;
  initialData?: Item | null;
}


export const AddItemModal: React.FC<AddItemModalProps> = ({
  visible,
  onClose,
  onSave,
  initialData
}) => {
  const [itemTitle, setItemTitle] = useState('');
  const [selectedIcon, setSelectedIcon] = useState('📱');
  const [iconType, setIconType] = useState<'emoji' | 'image' | 'icon'>('emoji');
  const [imageUri, setImageUri] = useState<string | null>(null);

  // Search states
  const [emojiSearch, setEmojiSearch] = useState('');
  const [iconSearch, setIconSearch] = useState('');
  const [selectedEmojiCategory, setSelectedEmojiCategory] = useState<keyof typeof EMOJI_CATEGORIES>('Smileys');

  // Dynamic Theme Color
  const primaryColor = initialData ? getColorForId(initialData.id) : '#0052FF';

  React.useEffect(() => {
    if (visible && initialData) {
      setItemTitle(initialData.title);
      if (initialData.iconType === 'image') {
        setIconType('image');
        setImageUri(initialData.imageUri || null);
      } else if (initialData.iconType === 'icon') {
        setIconType('icon');
        setSelectedIcon(initialData.icon || 'folder');
      } else {
        setIconType('emoji');
        setSelectedIcon(initialData.icon || '📱');
      }
    } else if (visible && !initialData) {
      // Reset form when opening in create mode
      setItemTitle('');
      setSelectedIcon('📱');
      setIconType('emoji');
      setImageUri(null);
      setEmojiSearch('');
      setIconSearch('');
    }
  }, [visible, initialData]);

  // Filter emojis based on search
  const filteredEmojis = useMemo(() => {
    if (!emojiSearch) return EMOJI_CATEGORIES[selectedEmojiCategory] || [];

    const searchLower = emojiSearch.toLowerCase();
    return Object.values(EMOJI_CATEGORIES)
      .flat()
      .filter((_, index) => {
        // Simple search by category names
        const categoryName = Object.keys(EMOJI_CATEGORIES)[Math.floor(index / 20)];
        return categoryName?.toLowerCase().includes(searchLower);
      });
  }, [emojiSearch, selectedEmojiCategory]);

  // Filter icons based on search
  const filteredIcons = useMemo(() => {
    if (!iconSearch) return POPULAR_ICONS;

    const searchLower = iconSearch.toLowerCase();
    // Search through all MaterialCommunityIcons
    const allIcons = Object.keys(glyphMap);
    return allIcons
      .filter(icon => icon.toLowerCase().includes(searchLower))
      .slice(0, 100); // Limit to 100 results for performance
  }, [iconSearch]);

  const handlePickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (status !== 'granted') {
      Alert.alert('Permission Required', 'Please grant camera roll permissions to upload images.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.5,
    });

    if (!result.canceled && result.assets[0]) {
      setImageUri(result.assets[0].uri);
      setIconType('image');
    }
  };

  const handleTakePhoto = async () => {
    // 1. Request Camera Permissions
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission Required', 'Please grant camera permissions to take photos.');
      return;
    }
    // 2. Launch Camera
    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.5,
    });
    // 3. Handle Result
    if (!result.canceled && result.assets[0]) {
      setImageUri(result.assets[0].uri);
      setIconType('image');
    }
  };



  const handleRemoveImage = () => {
    setImageUri(null);
    setIconType('emoji');
  };

  const handleSave = () => {
    if (!itemTitle.trim()) {
      Alert.alert('Error', 'Please enter an item title');
      return;
    }

    if (iconType === 'image' && !imageUri) {
      Alert.alert('Error', 'Please select an image or choose an emoji/icon');
      return;
    }

    onSave(
      itemTitle,
      iconType === 'image' ? '🖼️' : selectedIcon,
      iconType,
      imageUri || undefined
    );

    // Only reset if not editing (or let parent handle close/reset)
    if (!initialData) {
      setItemTitle('');
      setSelectedIcon('📱');
      setIconType('emoji');
      setImageUri(null);
    }
  };

  if (!visible) return null;

  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="fade"
      onRequestClose={onClose}
    >
      <View
        className="absolute inset-0 items-center justify-center"
        style={{ backgroundColor: 'rgba(0, 0, 0, 0.5)' }}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={{ width: '100%', alignItems: 'center' }}
        >
          <View
            className="bg-white rounded-3xl w-full mx-5 overflow-hidden"
            style={{
              maxWidth: 420,
              ...Platform.select({
                ios: {
                  shadowColor: primaryColor,
                  shadowOffset: { width: 0, height: 20 },
                  shadowOpacity: 0.25,
                  shadowRadius: 25,
                },
                android: {
                  elevation: 12,
                },
              }),
            }}
          >
            {/* Header */}
            <View className="px-6 pt-6 pb-5" style={{ backgroundColor: primaryColor }}>
              <View className="flex-row items-center justify-between mb-2">
                <View className="flex-1">
                  <Text className="text-white text-2xl font-bold">
                    {initialData ? 'Edit Item' : 'New Item'}
                  </Text>
                  <Text className="text-blue-100 text-sm mt-1">
                    {initialData ? 'Update item details' : 'Add password or credential'}
                  </Text>
                </View>
                <TouchableOpacity
                  onPress={onClose}
                  className="w-9 h-9 rounded-full items-center justify-center"
                  style={{ backgroundColor: 'rgba(255, 255, 255, 0.2)' }}
                  activeOpacity={0.7}
                >
                  <X size={20} color="#FFFFFF" strokeWidth={2.5} />
                </TouchableOpacity>
              </View>
            </View>

            {/* Content */}
            <ScrollView
              className="px-6 pt-5"
              showsVerticalScrollIndicator={false}
              style={{ maxHeight: 500 }}
            >
              {/* Item Title */}
              <View className="mb-5">
                <Text className="text-gray-900 mb-2 font-semibold text-sm">Item Title</Text>
                <Input
                  value={itemTitle}
                  onChangeText={setItemTitle}
                  placeholder="e.g., Google, Facebook, Netflix"
                  className="bg-gray-50"
                />
              </View>

              {/* Icon Type Selector */}
              <View className="mb-5">
                <Text className="text-gray-900 mb-3 font-semibold text-sm">Choose Icon Type</Text>
                <View className="flex-row bg-gray-100 rounded-xl p-1" style={{ gap: 6 }}>
                  <TouchableOpacity
                    onPress={() => setIconType('emoji')}
                    activeOpacity={0.7}
                    className="flex-1"
                  >
                    <View
                      className={`py-3 px-3 rounded-lg flex-row items-center justify-center ${iconType === 'emoji' ? 'bg-white' : ''
                        }`}
                      style={iconType === 'emoji' ? {
                        ...Platform.select({
                          ios: { shadowColor: primaryColor, shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4 },
                          android: { elevation: 2 },
                        }),
                      } : {}}
                    >
                      <Smile size={16} color={iconType === 'emoji' ? primaryColor : '#9CA3AF'} strokeWidth={2.5} />
                      <Text className={`ml-1.5 font-semibold text-xs ${iconType === 'emoji' ? 'text-gray-900' : 'text-gray-500'}`}>
                        Emoji
                      </Text>
                    </View>
                  </TouchableOpacity>

                  <TouchableOpacity
                    onPress={() => setIconType('icon')}
                    activeOpacity={0.7}
                    className="flex-1"
                  >
                    <View
                      className={`py-3 px-3 rounded-lg flex-row items-center justify-center ${iconType === 'icon' ? 'bg-white' : ''
                        }`}
                      style={iconType === 'icon' ? {
                        ...Platform.select({
                          ios: { shadowColor: primaryColor, shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4 },
                          android: { elevation: 2 },
                        }),
                      } : {}}
                    >
                      <Sparkles size={16} color={iconType === 'icon' ? primaryColor : '#9CA3AF'} strokeWidth={2.5} />
                      <Text className={`ml-1.5 font-semibold text-xs ${iconType === 'icon' ? 'text-gray-900' : 'text-gray-500'}`}>
                        Icon
                      </Text>
                    </View>
                  </TouchableOpacity>

                  <TouchableOpacity
                    onPress={() => setIconType('image')}
                    activeOpacity={0.7}
                    className="flex-1"
                  >
                    <View
                      className={`py-3 px-3 rounded-lg flex-row items-center justify-center ${iconType === 'image' ? 'bg-white' : ''
                        }`}
                      style={iconType === 'image' ? {
                        ...Platform.select({
                          ios: { shadowColor: primaryColor, shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4 },
                          android: { elevation: 2 },
                        }),
                      } : {}}
                    >
                      <ImageIcon size={16} color={iconType === 'image' ? primaryColor : '#9CA3AF'} strokeWidth={2.5} />
                      <Text className={`ml-1.5 font-semibold text-xs ${iconType === 'image' ? 'text-gray-900' : 'text-gray-500'}`}>
                        Image
                      </Text>
                    </View>
                  </TouchableOpacity>
                </View>
              </View>

              {/* Emoji Picker */}
              {iconType === 'emoji' && (
                <View className="mb-5">
                  <Text className="text-gray-900 mb-3 font-semibold text-sm">Select Emoji</Text>

                  {/* Search Bar */}
                  <View className="mb-3">
                    <View className="flex-row items-center bg-gray-50 rounded-xl px-4 py-3 border border-gray-200">
                      <Search size={18} color="#9CA3AF" strokeWidth={2} />
                      <TextInput
                        value={emojiSearch}
                        onChangeText={setEmojiSearch}
                        placeholder="Search emoji categories..."
                        placeholderTextColor="#9CA3AF"
                        className="flex-1 ml-2 text-gray-900 text-sm"
                      />
                    </View>
                  </View>

                  {/* Category Pills */}
                  {!emojiSearch && (
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mb-3">
                      <View className="flex-row" style={{ gap: 8 }}>
                        {Object.keys(EMOJI_CATEGORIES).map((category) => (
                          <TouchableOpacity
                            key={category}
                            onPress={() => setSelectedEmojiCategory(category as keyof typeof EMOJI_CATEGORIES)}
                            activeOpacity={0.7}
                          >
                            <View
                              className={`px-4 py-2 rounded-full ${selectedEmojiCategory === category ? '' : 'bg-gray-100'
                                }`}
                              style={selectedEmojiCategory === category ? { backgroundColor: primaryColor } : {}}
                            >
                              <Text
                                className={`text-xs font-semibold ${selectedEmojiCategory === category ? 'text-white' : 'text-gray-600'
                                  }`}
                              >
                                {category}
                              </Text>
                            </View>
                          </TouchableOpacity>
                        ))}
                      </View>
                    </ScrollView>
                  )}

                  {/* Emoji Grid */}
                  <View className="bg-gray-50 rounded-2xl p-3 border border-gray-200">
                    <ScrollView style={{ maxHeight: 200 }} showsVerticalScrollIndicator={false}>
                      <View className="flex-row flex-wrap" style={{ gap: 8 }}>
                        {filteredEmojis.map((emoji, index) => {
                          const color = DEEP_PALETTE[index % DEEP_PALETTE.length];
                          return (
                            <TouchableOpacity
                              key={`${emoji}-${index}`}
                              onPress={() => setSelectedIcon(emoji)}
                              activeOpacity={0.7}
                            >
                              <View
                                className={`w-12 h-12 items-center justify-center rounded-xl ${selectedIcon === emoji ? 'bg-gray-100' : 'bg-white'
                                  }`}
                                style={
                                  selectedIcon === emoji
                                    ? {
                                      borderWidth: 2,
                                      borderColor: primaryColor,
                                    }
                                    : {
                                      borderWidth: 1,
                                      borderColor: '#E5E7EB',
                                      backgroundColor: color + '15', // Very light tint
                                    }
                                }
                              >
                                <Text className="text-2xl">{emoji}</Text>
                                {selectedIcon === emoji && (
                                  <View
                                    className="absolute -top-1 -right-1 w-4 h-4 rounded-full items-center justify-center"
                                    style={{ backgroundColor: primaryColor }}
                                  >
                                    <Check size={10} color="#FFFFFF" strokeWidth={3} />
                                  </View>
                                )}
                              </View>
                            </TouchableOpacity>
                          );
                        })}
                      </View>
                    </ScrollView>
                  </View>
                </View>
              )}

              {/* Icon Picker */}
              {iconType === 'icon' && (
                <View className="mb-5">
                  <Text className="text-gray-900 mb-3 font-semibold text-sm">Select Icon</Text>

                  {/* Search Bar */}
                  <View className="mb-3">
                    <View className="flex-row items-center bg-gray-50 rounded-xl px-4 py-3 border border-gray-200">
                      <Search size={18} color="#9CA3AF" strokeWidth={2} />
                      <TextInput
                        value={iconSearch}
                        onChangeText={setIconSearch}
                        placeholder="Search (e.g., bank, wifi)..."
                        placeholderTextColor="#9CA3AF"
                        className="flex-1 ml-2 text-gray-900 text-sm"
                      />
                    </View>
                  </View>

                  {/* Icon Grid */}
                  <View className="bg-gray-50 rounded-2xl p-3 border border-gray-200">
                    <ScrollView style={{ maxHeight: 200 }} showsVerticalScrollIndicator={false}>
                      <View className="flex-row flex-wrap" style={{ gap: 8 }}>
                        {filteredIcons.map((iconName, index) => {
                          const color = DEEP_PALETTE[index % DEEP_PALETTE.length];
                          return (
                            <TouchableOpacity
                              key={iconName}
                              onPress={() => setSelectedIcon(iconName)}
                              activeOpacity={0.7}
                            >
                              <View
                                className={`w-12 h-12 items-center justify-center rounded-xl ${selectedIcon === iconName ? 'bg-gray-100' : 'bg-white'
                                  }`}
                                style={
                                  selectedIcon === iconName
                                    ? {
                                      borderWidth: 2,
                                      borderColor: primaryColor,
                                    }
                                    : {
                                      borderWidth: 1,
                                      borderColor: '#E5E7EB',
                                      backgroundColor: color + '15', // Light tint
                                    }
                                }
                              >
                                <Icon
                                  name={iconName}
                                  size={24}
                                  color={selectedIcon === iconName ? primaryColor : color}
                                />
                                {selectedIcon === iconName && (
                                  <View
                                    className="absolute -top-1 -right-1 w-4 h-4 rounded-full items-center justify-center"
                                    style={{ backgroundColor: primaryColor }}
                                  >
                                    <Check size={10} color="#FFFFFF" strokeWidth={3} />
                                  </View>
                                )}
                              </View>
                            </TouchableOpacity>
                          );
                        })}
                      </View>
                    </ScrollView>
                  </View>
                </View>
              )}

              {/* Image Upload */}
              {iconType === 'image' && (
                <View className="mb-5">
                  <Text className="text-gray-900 mb-3 font-semibold text-sm">Upload Image</Text>
                  {imageUri ? (
                    <View className="items-center">
                      <View
                        className="w-36 h-36 rounded-2xl overflow-hidden mb-4 bg-gray-100"
                        style={{ borderWidth: 3, borderColor: primaryColor }}
                      >
                        <Image source={{ uri: imageUri }} className="w-full h-full" resizeMode="cover" />
                      </View>
                      <TouchableOpacity
                        onPress={handleRemoveImage}
                        className="bg-red-500 py-2.5 px-6 rounded-xl active:opacity-80"
                      >
                        <Text className="text-white font-bold text-sm">Remove Image</Text>
                      </TouchableOpacity>
                    </View>
                  ) : (
                    <View className="flex-row" style={{ gap: 12 }}>
                      {/* Option 1: Gallery */}
                      <TouchableOpacity
                        onPress={handlePickImage}
                        activeOpacity={0.7}
                        className="flex-1"
                      >
                        <View
                          className="py-6 px-2 rounded-2xl border-2 border-dashed items-center justify-center"
                          style={{ borderColor: primaryColor, backgroundColor: '#F0F4FF', height: 140 }}
                        >
                          <View className="w-12 h-12 rounded-full items-center justify-center mb-2" style={{ backgroundColor: primaryColor }}>
                            <ImageIcon size={20} color="#FFFFFF" strokeWidth={2} />
                          </View>
                          <Text className="text-gray-900 font-bold text-sm text-center">Gallery</Text>
                        </View>
                      </TouchableOpacity>
                      {/* Option 2: Camera */}
                      <TouchableOpacity
                        onPress={handleTakePhoto}
                        activeOpacity={0.7}
                        className="flex-1"
                      >
                        <View
                          className="py-6 px-2 rounded-2xl border-2 border-dashed items-center justify-center"
                          style={{ borderColor: primaryColor, backgroundColor: '#F0F4FF', height: 140 }}
                        >
                          <View className="w-12 h-12 rounded-full items-center justify-center mb-2" style={{ backgroundColor: primaryColor }}>
                            <Camera size={20} color="#FFFFFF" strokeWidth={2} />
                          </View>
                          <Text className="text-gray-900 font-bold text-sm text-center">Camera</Text>
                        </View>
                      </TouchableOpacity>
                    </View>
                  )}
                </View>
              )}
            </ScrollView>

            {/* Action Buttons */}
            <View className="px-6 pb-6 pt-4 flex-row" style={{ gap: 12, backgroundColor: '#FAFAFA' }}>
              <TouchableOpacity
                onPress={onClose}
                className="flex-1 py-4 rounded-xl items-center bg-white"
                activeOpacity={0.7}
                style={{
                  borderWidth: 1.5,
                  borderColor: '#E5E7EB',
                }}
              >
                <Text className="text-gray-700 font-bold text-base">Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={handleSave}
                className="flex-1 py-4 rounded-xl items-center"
                activeOpacity={0.8}
                style={{
                  backgroundColor: primaryColor,
                }}
              >
                <Text className="text-white font-bold text-base">
                  {initialData ? 'Save Changes' : 'Create Item'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
};