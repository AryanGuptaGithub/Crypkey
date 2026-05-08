// components/screens/ItemDetailScreen.tsx
import DateTimePicker from '@react-native-community/datetimepicker';
import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import * as Sharing from 'expo-sharing';
import {
  Calendar, ChevronLeft, Edit2,
  Eye, EyeOff,
  FileText, Hash, Image as ImageIcon, Key, Link, Lock, Mail,
  Plus,
  Phone,
  Save, Trash2, Type, User,
  X
} from 'lucide-react-native';
import React, { useState } from 'react';
import {
  Alert,
  Dimensions,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { getColorForId } from '../../constants/colors';
import { Field, Item } from '../../types';
import { Input } from '../common/Input';
import { AddFieldModal } from '../modals/AddFieldModal';
import { PasswordGeneratorModal } from '../modals/PasswordGeneratorModal';
import { CountryCodePickerModal } from '../modals/CountryCodePickerModal';

interface ItemDetailScreenProps {
  item: Item;
  color?: string;
  onBack: () => void;
  onSave: (updatedItem: Item) => void;
}

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const urlRegex = /^(https?:\/\/)?(www\.)?([\da-z.-]+)\.([a-z.]{2,6})([\/\w .-]*)*\/?$/i;

const validateField = (value: string, type: string): { isValid: boolean; error?: string } => {
  switch (type) {
    case 'email':
      return emailRegex.test(value) ? { isValid: true } : { isValid: false, error: 'Invalid email' };
    case 'number':
      return !isNaN(Number(value)) ? { isValid: true } : { isValid: false, error: 'Must be a number' };
    case 'url':
      return urlRegex.test(value) ? { isValid: true } : { isValid: false, error: 'Invalid URL' };
    case 'date':
      return !isNaN(Date.parse(value)) ? { isValid: true } : { isValid: false, error: 'Invalid date' };
    default:
      return { isValid: true };
  }
};


const { width } = Dimensions.get('window');
const isSmallDevice = width < 375;
const isTablet = width >= 768;

export const ItemDetailScreen: React.FC<ItemDetailScreenProps> = ({
  item,
  color,
  onBack,
  onSave
}) => {
  const insets = useSafeAreaInsets();
  const [editedItem, setEditedItem] = useState<Item>(JSON.parse(JSON.stringify(item)));
  const [showAddFieldModal, setShowAddFieldModal] = useState(false);
  const [currentSectionIndex, setCurrentSectionIndex] = useState<number | null>(null);
  const [editingSectionIndex, setEditingSectionIndex] = useState<number | null>(null);
  const [sectionNameInput, setSectionNameInput] = useState('');
  const [viewingFile, setViewingFile] = useState<{ uri: string; type: string; name: string } | null>(null);
  const [activeSectionIndex, setActiveSectionIndex] = useState<number>(0);
  const [fieldErrors, setFieldErrors] = useState<{ [key: string]: string }>({});
  const [editingField, setEditingField] = useState<{ sectionIndex: number; fieldIndex: number } | null>(null);
  const [fieldNameInput, setFieldNameInput] = useState('');
  const [showPasswordGenerator, setShowPasswordGenerator] = useState(false);
  const [generatingField, setGeneratingField] = useState<{ sectionIndex: number; fieldIndex: number } | null>(null);
  const [visiblePasswords, setVisiblePasswords] = useState<{ [key: string]: boolean }>({});
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [selectedDateField, setSelectedDateField] = useState<{ sectionIndex: number; fieldIndex: number } | null>(null);
  const [tempDate, setTempDate] = useState(new Date());
  const [showCountryCodePicker, setShowCountryCodePicker] = useState(false);
  const [selectedFieldForCountryCode, setSelectedFieldForCountryCode] = useState<{ sectionIndex: number; fieldIndex: number } | null>(null);
  const [fieldCountryCodes, setFieldCountryCodes] = useState<Record<string, string>>({});

  // Get dynamic color for the item - prioritize passed color, then custom color, then generated
  const headerColor = color || item.customColor || getColorForId(editedItem.id);

  const handleFieldChange = (sectionIndex: number, fieldIndex: number, value: string) => {
    const field = editedItem.sections[sectionIndex].fields[fieldIndex];
    const validation = validateField(value, field.type);

    const errorKey = `${sectionIndex}-${fieldIndex}`;
    if (!validation.isValid && value.length > 0) {
      setFieldErrors(prev => ({ ...prev, [errorKey]: validation.error! }));
    } else {
      setFieldErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors[errorKey];
        return newErrors;
      });
    }

    const updated = { ...editedItem };
    updated.sections[sectionIndex].fields[fieldIndex].value = value;
    setEditedItem(updated);
  };

  const handlePickFile = async (sectionIndex: number, fieldIndex: number, fieldType: 'image' | 'file') => {
    try {
      if (fieldType === 'image') {
        const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (status !== 'granted') {
          Alert.alert('Permission Required', 'Please grant camera roll permissions.');
          return;
        }

        const result = await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ImagePicker.MediaTypeOptions.Images,
          allowsEditing: true,
          quality: 0.7,
        });

        if (!result.canceled && result.assets[0]) {
          handleFieldChange(sectionIndex, fieldIndex, result.assets[0].uri);
        }
      } else {
        const result = await DocumentPicker.getDocumentAsync({
          type: '*/*',
          copyToCacheDirectory: true,
        });

        if (!result.canceled && result.assets[0]) {
          handleFieldChange(sectionIndex, fieldIndex, result.assets[0].uri);
        }
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to pick file');
    }
  };

  const handleViewFile = (uri: string, type: string, name: string) => {
    setViewingFile({ uri, type, name });
  };

  const handleOpenFile = async (uri: string) => {
    try {
      const isAvailable = await Sharing.isAvailableAsync();
      if (isAvailable) {
        await Sharing.shareAsync(uri);
      } else {
        Alert.alert('Error', 'Sharing is not available on this device');
      }
    } catch (error) {
      console.error(error);
      Alert.alert('Error', 'Cannot open this file');
    }
  };

  const handleAddSection = () => {
    const newSection = {
      id: Date.now().toString(),
      title: `Section ${editedItem.sections.length + 1}`,
      fields: []
    };
    setEditedItem({
      ...editedItem,
      sections: [...editedItem.sections, newSection]
    });
    setActiveSectionIndex(editedItem.sections.length);
  };

  const handleDeleteSection = (sectionIndex: number) => {
    Alert.alert(
      'Delete Section',
      'Are you sure you want to delete this section and all its fields?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            const updated = { ...editedItem };
            updated.sections.splice(sectionIndex, 1);
            setEditedItem(updated);
            if (activeSectionIndex >= updated.sections.length) {
              setActiveSectionIndex(Math.max(0, updated.sections.length - 1));
            }
          },
        },
      ]
    );
  };

  const handleEditSectionName = (sectionIndex: number) => {
    setEditingSectionIndex(sectionIndex);
    setSectionNameInput(editedItem.sections[sectionIndex].title);
  };

  const handleSaveSectionName = () => {
    if (editingSectionIndex === null) return;
    if (!sectionNameInput.trim()) {
      Alert.alert('Error', 'Section name cannot be empty');
      return;
    }

    const updated = { ...editedItem };
    updated.sections[editingSectionIndex].title = sectionNameInput;
    setEditedItem(updated);
    setEditingSectionIndex(null);
    setSectionNameInput('');
  };

  const handleEditFieldName = (sectionIndex: number, fieldIndex: number) => {
    setEditingField({ sectionIndex, fieldIndex });
    setFieldNameInput(editedItem.sections[sectionIndex].fields[fieldIndex].name);
  };

  const handleSaveFieldName = () => {
    if (!editingField) return;
    if (!fieldNameInput.trim()) {
      Alert.alert('Error', 'Field name cannot be empty');
      return;
    }

    const updated = { ...editedItem };
    updated.sections[editingField.sectionIndex].fields[editingField.fieldIndex].name = fieldNameInput;
    setEditedItem(updated);
    setEditingField(null);
    setFieldNameInput('');
  };

  const handleDeleteField = (sectionIndex?: number, fieldIndex?: number) => {
    // Determine which field to delete: either from arguments or from state
    const targetSectionIndex = sectionIndex !== undefined ? sectionIndex : editingField?.sectionIndex;
    const targetFieldIndex = fieldIndex !== undefined ? fieldIndex : editingField?.fieldIndex;

    if (targetSectionIndex === undefined || targetFieldIndex === undefined || targetSectionIndex === null || targetFieldIndex === null) return;

    Alert.alert(
      'Delete Field',
      'Are you sure you want to delete this field?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            const updated = { ...editedItem };
            updated.sections[targetSectionIndex].fields.splice(targetFieldIndex, 1);
            setEditedItem(updated);

            // If we were editing this field, close the modal
            if (editingField?.sectionIndex === targetSectionIndex && editingField.fieldIndex === targetFieldIndex) {
              setEditingField(null);
              setFieldNameInput('');
            }
          },
        },
      ]
    );
  };

  const handleOpenPasswordGenerator = (sectionIndex: number, fieldIndex: number) => {
    setGeneratingField({ sectionIndex, fieldIndex });
    setShowPasswordGenerator(true);
  };

  const handleSelectPassword = (password: string) => {
    if (generatingField) {
      handleFieldChange(generatingField.sectionIndex, generatingField.fieldIndex, password);
      setGeneratingField(null);
    }
  };

  const togglePasswordVisibility = (sectionIndex: number, fieldIndex: number) => {
    const key = `${sectionIndex}-${fieldIndex}`;
    setVisiblePasswords(prev => ({
      ...prev,
      [key]: !prev[key]
    }));
  };



  const handleOpenDatePicker = (sectionIndex: number, fieldIndex: number) => {
    const currentValue = editedItem.sections[sectionIndex].fields[fieldIndex].value;
    const date = currentValue ? new Date(currentValue) : new Date();
    setTempDate(date);
    setSelectedDateField({ sectionIndex, fieldIndex });
    setShowDatePicker(true);
  };
  const handleDateChange = (event: any, selectedDate?: Date) => {
    if (Platform.OS === 'android') {
      setShowDatePicker(false);
    }

    if (selectedDate && selectedDateField) {
      const formattedDate = selectedDate.toISOString().split('T')[0]; // YYYY-MM-DD format
      handleFieldChange(selectedDateField.sectionIndex, selectedDateField.fieldIndex, formattedDate);

      if (Platform.OS === 'ios') {
        // iOS will close on confirm button
      } else {
        setSelectedDateField(null);
      }
    }
  };
  const handleDatePickerClose = () => {
    setShowDatePicker(false);
    setSelectedDateField(null);
  };

  // Helper to get country code and number from field value
  const getCountryCodeAndNumber = (value: string) => {
    // Check if value starts with a country code pattern (e.g., "+1 1234567890")
    const match = value.match(/^(\+\d+(?:-\d+)?)\s(.+)$/);
    if (match) {
      return { countryCode: match[1], number: match[2] };
    }
    // Default to +1 if no code found, or just return value if it's just a number
    return { countryCode: '+1', number: value };
  };

  const handleOpenCountryCodePicker = (sectionIndex: number, fieldIndex: number) => {
    const field = editedItem.sections[sectionIndex].fields[fieldIndex];
    // Initialize state if needed
    const { countryCode } = getCountryCodeAndNumber(field.value);

    // Store current code in local state map if not present
    const key = `${sectionIndex}-${fieldIndex}`;
    if (!fieldCountryCodes[key]) {
      setFieldCountryCodes(prev => ({
        ...prev,
        [key]: countryCode
      }));
    }

    setSelectedFieldForCountryCode({ sectionIndex, fieldIndex });
    setShowCountryCodePicker(true);
  };

  const handleSelectCountryCode = (dialCode: string) => {
    if (selectedFieldForCountryCode) {
      const { sectionIndex, fieldIndex } = selectedFieldForCountryCode;
      const key = `${sectionIndex}-${fieldIndex}`;

      // Update local state map
      setFieldCountryCodes(prev => ({
        ...prev,
        [key]: dialCode
      }));

      // Update actual field value with new code
      const field = editedItem.sections[sectionIndex].fields[fieldIndex];
      const { number } = getCountryCodeAndNumber(field.value);

      // Only update if there is a number entered
      if (number) {
        const newValue = `${dialCode} ${number}`;
        handleFieldChange(sectionIndex, fieldIndex, newValue);
      }

      setShowCountryCodePicker(false);
      setSelectedFieldForCountryCode(null);
    }
  };

  const handleNumberFieldChange = (sectionIndex: number, fieldIndex: number, text: string) => {
    const key = `${sectionIndex}-${fieldIndex}`;
    const countryCode = fieldCountryCodes[key] || getCountryCodeAndNumber(editedItem.sections[sectionIndex].fields[fieldIndex].value).countryCode;

    // Ensure we map the country code
    if (!fieldCountryCodes[key]) {
      setFieldCountryCodes(prev => ({ ...prev, [key]: countryCode }));
    }

    const newValue = `${countryCode} ${text}`;
    handleFieldChange(sectionIndex, fieldIndex, newValue);
  };





  const handleAddField = (sectionIndex: number) => {
    setCurrentSectionIndex(sectionIndex);
    setShowAddFieldModal(true);
  };

  const handleSaveField = (fieldName: string, fieldType: string) => {
    if (currentSectionIndex === null) return;

    const newField: Field = {
      id: Date.now().toString(),
      name: fieldName,
      type: fieldType,
      value: ''
    };

    const updated = { ...editedItem };
    updated.sections[currentSectionIndex].fields.push(newField);
    setEditedItem(updated);
    setShowAddFieldModal(false);
    setCurrentSectionIndex(null);
  };

  const handleSave = () => {
    if (Object.keys(fieldErrors).length > 0) {
      Alert.alert('Validation Error', 'Please fix all errors before saving');
      return;
    }
    onSave(editedItem);
    Alert.alert('Success', 'Item saved successfully!');
  };

  const getFieldIcon = (type: string, color: string = "#6b7280") => {
    switch (type) {
      case 'text': return <Type size={16} color={color} />;
      case 'password': return <Lock size={16} color={color} />;
      case 'email': return <Mail size={16} color={color} />;
      case 'username': return <User size={16} color={color} />;
      case 'url': return <Link size={16} color={color} />;
      case 'date': return <Calendar size={16} color={color} />;
      case 'number': return <Hash size={16} color={color} />;
      case 'phone': return <Phone size={16} color={color} />;
      default: return <Type size={16} color={color} />;
    }
  };

  const renderIcon = () => {
    if (editedItem.iconType === 'image' && editedItem.imageUri) {
      return (
        <Image
          source={{ uri: editedItem.imageUri }}
          style={{ width: 56, height: 56, borderRadius: 12 }}
          resizeMode="cover"
        />
      );
    } else if (editedItem.iconType === 'icon') {
      return (
        <Icon
          name={editedItem.icon || 'folder'}
          size={40}
          color="#FFFFFF"
        />
      );
    } else {
      // Default to emoji
      return <Text className="text-3xl">{editedItem.icon}</Text>;
    }
  };

  const renderSectionsNavigation = () => {
    if (editedItem.sections.length <= 1) return null;

    return (
      <View className="bg-white border-b border-gray-200">
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 16, paddingVertical: 12 }}
        >
          <View className="flex-row" style={{ gap: 8 }}>
            {editedItem.sections.map((section, index) => (
              <TouchableOpacity
                key={section.id}
                onPress={() => setActiveSectionIndex(index)}
                activeOpacity={0.7}
              >
                <View
                  className={`px-4 py-2 rounded-xl flex-row items-center ${activeSectionIndex === index ? 'bg-blue-600' : 'bg-gray-100'
                    }`}
                  style={
                    activeSectionIndex === index
                      ? {
                        ...Platform.select({
                          ios: {
                            shadowColor: '#0052FF',
                            shadowOffset: { width: 0, height: 2 },
                            shadowOpacity: 0.3,
                            shadowRadius: 4,
                          },
                          android: {
                            elevation: 3,
                          },
                        }),
                      }
                      : {}
                  }
                >
                  <Text
                    className={`font-semibold ${activeSectionIndex === index ? 'text-white' : 'text-gray-700'
                      }`}
                    numberOfLines={1}
                    style={{ fontSize: isSmallDevice ? 12 : 14 }}
                  >
                    {section.title}
                  </Text>
                  {activeSectionIndex === index && (
                    <View className="ml-2 bg-white/30 px-2 py-0.5 rounded-full">
                      <Text className="text-white text-xs font-bold">{section.fields.length}</Text>
                    </View>
                  )}
                </View>
              </TouchableOpacity>
            ))}
          </View>
        </ScrollView>
      </View>
    );
  };

  const renderField = (field: Field, sectionIndex: number, fieldIndex: number) => {
    if (field.type === 'image') {
      return (
        <View key={field.id} className="mb-3">
          <View className="flex-row items-center mb-2 bg-blue-100 p-2 rounded-md">
            <ImageIcon size={14} color="#0052FF" strokeWidth={2.5} />
            <Text className="text-gray-900 ml-1.5 font-semibold text-sm">{field.name}</Text>
            <TouchableOpacity
              onPress={() => handleEditFieldName(sectionIndex, fieldIndex)}
              className="ml-2 p-1 bg-gray-100 rounded-md"
            >
              <Edit2 size={12} color="#0052FF" />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => handleDeleteField(sectionIndex, fieldIndex)}
              className="ml-2 p-1 bg-gray-100 rounded-md"
            >
              <Trash2 size={12} color="#0052FF" />
            </TouchableOpacity>
            <View className="ml-2 px-2 py-0.5 bg-blue-50 rounded-md">
              <Text className="text-blue-600 text-xs font-semibold">Image</Text>
            </View>
          </View>
          {field.value ? (
            <TouchableOpacity
              onPress={() => handleViewFile(field.value, 'image', field.name)}
              activeOpacity={0.8}
            >
              <View
                className="rounded-xl overflow-hidden"
                style={{
                  borderWidth: 2,
                  borderColor: '#0052FF',
                  ...Platform.select({
                    ios: {
                      shadowColor: '#0052FF',
                      shadowOffset: { width: 0, height: 2 },
                      shadowOpacity: 0.2,
                      shadowRadius: 4,
                    },
                    android: {
                      elevation: 2,
                    },
                  }),
                }}
              >
                <Image
                  source={{ uri: field.value }}
                  className="w-full h-40"
                  resizeMode="cover"
                />
                <View className="absolute bottom-2 right-2 bg-blue-600 px-3 py-1.5 rounded-lg">
                  <Text className="text-white text-xs font-bold">Tap to view</Text>
                </View>
              </View>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              onPress={() => handlePickFile(sectionIndex, fieldIndex, 'image')}
              activeOpacity={0.7}
            >
              <View
                className="py-6 rounded-xl border-2 border-dashed items-center"
                style={{
                  borderColor: '#0052FF',
                  backgroundColor: '#F0F4FF',
                }}
              >
                <View
                  className="w-12 h-12 rounded-full items-center justify-center mb-2"
                  style={{ backgroundColor: '#0052FF' }}
                >
                  <ImageIcon size={24} color="#FFFFFF" strokeWidth={2} />
                </View>
                <Text className="text-gray-900 font-semibold text-sm">Choose Image</Text>
              </View>
            </TouchableOpacity>
          )}
        </View>
      );
    }

    if (field.type === 'file') {
      return (
        <View key={field.id} className="mb-3">
          <View className="flex-row items-center mb-2 bg-blue-100 p-2 rounded-md">
            <FileText size={14} color="#10B981" strokeWidth={2.5} />
            <Text className="text-gray-900 ml-1.5 font-semibold text-sm">{field.name}</Text>
            <TouchableOpacity
              onPress={() => handleEditFieldName(sectionIndex, fieldIndex)}
              className="ml-2 p-1 bg-gray-100 rounded-md"
            >
              <Edit2 size={12} color="#0052FF" />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => handleDeleteField(sectionIndex, fieldIndex)}
              className="ml-2 p-1 bg-gray-100 rounded-md"
            >
              <Trash2 size={12} color="#0052FF" />
            </TouchableOpacity>
            <View className="ml-2 px-2 py-0.5 bg-green-50 rounded-md">
              <Text className="text-green-600 text-xs font-semibold">File</Text>
            </View>
          </View>
          {field.value ? (
            <TouchableOpacity
              onPress={() => handleViewFile(field.value, 'file', field.name)}
              activeOpacity={0.7}
              className="bg-green-50 rounded-xl p-4 flex-row items-center"
              style={{
                borderWidth: 2,
                borderColor: '#10B981',
              }}
            >
              <View className="w-10 h-10 rounded-lg bg-green-100 items-center justify-center">
                <FileText size={20} color="#10B981" strokeWidth={2} />
              </View>
              <View className="flex-1 ml-3">
                <Text className="text-green-800 font-semibold text-sm">File attached</Text>
                <Text className="text-green-600 text-xs mt-0.5">Tap to view</Text>
              </View>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              onPress={() => handlePickFile(sectionIndex, fieldIndex, 'file')}
              activeOpacity={0.7}
            >
              <View
                className="py-6 rounded-xl border-2 border-dashed items-center"
                style={{
                  borderColor: '#10B981',
                  backgroundColor: '#F0FDF4',
                }}
              >
                <View
                  className="w-12 h-12 rounded-full items-center justify-center mb-2"
                  style={{ backgroundColor: '#10B981' }}
                >
                  <FileText size={24} color="#FFFFFF" strokeWidth={2} />
                </View>
                <Text className="text-gray-900 font-semibold text-sm">Choose File</Text>
              </View>
            </TouchableOpacity>
          )}
        </View>
      );
    }


    if (field.type === 'date') {
      return (
        <View key={field.id} className="mb-3">
          <View className="flex-row items-center mb-2 bg-blue-100 p-2 rounded-md">
            <Calendar size={14} color="#0052FF" strokeWidth={2.5} />
            <Text className="text-gray-900 font-semibold ml-1.5 text-sm">{field.name}</Text>
            <TouchableOpacity
              onPress={() => handleEditFieldName(sectionIndex, fieldIndex)}
              className="ml-2 p-1 bg-gray-100 rounded-md"
            >
              <Edit2 size={12} color="#0052FF" />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => handleDeleteField(sectionIndex, fieldIndex)}
              className="ml-2 p-1 bg-gray-100 rounded-md"
            >
              <Trash2 size={12} color="#0052FF" />
            </TouchableOpacity>
            <View className="ml-2 px-2 py-0.5 bg-gray-100 rounded-md">
              <Text className="text-gray-500 text-xs font-medium">{field.type}</Text>
            </View>
          </View>

          <TouchableOpacity
            onPress={() => handleOpenDatePicker(sectionIndex, fieldIndex)}
            className="bg-white rounded-xl p-4 border border-gray-200"
            style={{
              ...Platform.select({
                ios: {
                  shadowColor: '#000',
                  shadowOffset: { width: 0, height: 2 },
                  shadowOpacity: 0.05,
                  shadowRadius: 3,
                },
                android: {
                  elevation: 2,
                },
              }),
            }}
          >
            <View className="flex-row items-center justify-between">
              <View className="flex-row items-center flex-1">
                <Calendar size={20} color="#0052FF" strokeWidth={2} />
                <Text className="ml-3 text-gray-900 text-base">
                  {field.value || 'Select date'}
                </Text>
              </View>
              <View className="bg-blue-50 px-3 py-1.5 rounded-lg">
                <Text className="text-blue-600 text-sm font-medium">Pick Date</Text>
              </View>
            </View>
          </TouchableOpacity>
        </View>
      );
    }



    if (field.type === 'phone') {
      return (
        <View key={field.id} className="mb-3">
          <View className="flex-row items-center mb-2 bg-blue-100 p-2 rounded-md">
            <Phone size={14} color="#0052FF" strokeWidth={2.5} />
            <Text className="text-gray-900 font-semibold ml-1.5 text-sm">{field.name}</Text>
            <TouchableOpacity
              onPress={() => handleEditFieldName(sectionIndex, fieldIndex)}
              className="ml-2 p-1 bg-gray-100 rounded-md"
            >
              <Edit2 size={12} color="#0052FF" />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => handleDeleteField(sectionIndex, fieldIndex)}
              className="ml-2 p-1 bg-gray-100 rounded-md"
            >
              <Trash2 size={12} color="#0052FF" />
            </TouchableOpacity>
            <View className="ml-2 px-2 py-0.5 bg-gray-100 rounded-md">
              <Text className="text-gray-500 text-xs font-medium">{field.type}</Text>
            </View>
          </View>
          <View className="flex-row">
            <TouchableOpacity
              onPress={() => handleOpenCountryCodePicker(sectionIndex, fieldIndex)}
              className="bg-white border rounded-l-xl justify-center px-3 mr-[-1px] z-10"
              style={{
                borderColor: !fieldErrors[`${sectionIndex}-${fieldIndex}`] && field.value.length > 0 ? '#10B981' : '#E5E7EB',
                height: 43, // Match input height
                borderWidth: 1,
              }}
            >
              <Text className="text-gray-900 font-medium text-base">
                {fieldCountryCodes[`${sectionIndex}-${fieldIndex}`] || getCountryCodeAndNumber(field.value).countryCode}
              </Text>
            </TouchableOpacity>
            <View className="flex-1">
              <Input
                label=""
                value={getCountryCodeAndNumber(field.value).number}
                onChangeText={(text) => handleNumberFieldChange(sectionIndex, fieldIndex, text)}
                placeholder={`Enter phone number`}
                className={`mt-0 rounded-l-none`} // Remove left border radius to merge with picker
                error={fieldErrors[`${sectionIndex}-${fieldIndex}`]}
                keyboardType="phone-pad"
                style={
                  !fieldErrors[`${sectionIndex}-${fieldIndex}`] && field.value.length > 0
                    ? { borderColor: '#10B981', borderWidth: 1 }
                    : undefined
                }
              />
            </View>
          </View>
        </View>
      );
    }

    return (
      <View key={field.id} className="mb-3">
        <View className="flex-row items-center mb-2 bg-blue-100 p-2 rounded-md">
          {getFieldIcon(field.type, '#6B7280')}
          <Text className="text-gray-900 font-semibold ml-1.5 text-sm">{field.name}</Text>
          <TouchableOpacity
            onPress={() => handleEditFieldName(sectionIndex, fieldIndex)}
            className="ml-2 p-1 bg-gray-100 rounded-md"
          >
            <Edit2 size={12} color="#0052FF" />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => handleDeleteField(sectionIndex, fieldIndex)}
            className="ml-2 p-1 bg-gray-100 rounded-md"
          >
            <Trash2 size={12} color="#0052FF" />
          </TouchableOpacity>
          <View className="ml-2 px-2 py-0.5 bg-gray-100 rounded-md">
            <Text className="text-gray-500 text-xs font-medium">{field.type}</Text>
          </View>
        </View>
        <View>
          <Input
            label=""
            value={field.value}
            onChangeText={(value) => handleFieldChange(sectionIndex, fieldIndex, value)}
            placeholder={`Enter ${field.name.toLowerCase()}`}
            secureTextEntry={field.type === 'password' && !visiblePasswords[`${sectionIndex}-${fieldIndex}`]}
            multiline={field.type === 'textarea'}
            numberOfLines={field.type === 'textarea' ? 4 : 1}
            className={`mt-0 ${field.type === 'password' ? 'pr-20' : ''}`}
            error={fieldErrors[`${sectionIndex}-${fieldIndex}`]}
            keyboardType={field.type === 'number' ? 'numeric' : 'default'}
            style={
              !fieldErrors[`${sectionIndex}-${fieldIndex}`] && field.value.length > 0
                ? { borderColor: '#10B981', borderWidth: 1 }
                : undefined
            }
          />
          {field.type === 'password' && (
            <View className="absolute right-3 top-3 flex-row items-center" style={{ gap: 8, zIndex: 10 }}>
              <TouchableOpacity
                onPress={() => togglePasswordVisibility(sectionIndex, fieldIndex)}
              >
                {visiblePasswords[`${sectionIndex}-${fieldIndex}`] ? (
                  <EyeOff size={20} color="#6B7280" />
                ) : (
                  <Eye size={20} color="#6B7280" />
                )}
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => handleOpenPasswordGenerator(sectionIndex, fieldIndex)}
              >
                <Key size={20} color="#0052FF" />
              </TouchableOpacity>
            </View>
          )}
        </View>
      </View>
    );
  };

  return (
    <View className="flex-1" style={{ backgroundColor: '#F5F5F5' }}>
      <PasswordGeneratorModal
        visible={showPasswordGenerator}
        onClose={() => setShowPasswordGenerator(false)}
        onSelectPassword={handleSelectPassword}
      />
      {/* Clean Colorful Header */}
      <View
        style={{
          paddingTop: (insets.top || 25) + 20,
          paddingBottom: 20,
          paddingHorizontal: 20,
          backgroundColor: headerColor,
        }}
      >
        {/* Back Button + Save Button Row */}
        <View className="flex-row items-center justify-between mb-5">
          <TouchableOpacity
            onPress={onBack}
            className="flex-row items-center active:opacity-70"
          >
            <ChevronLeft size={24} color="#FFFFFF" strokeWidth={2.5} />
            <Text className="text-white text-base font-semibold ml-1">Back</Text>
          </TouchableOpacity>

          <Pressable
            onPress={handleAddSection}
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
            <Text className="text-[#0033cc] text-sm font-bold ml-2">Add New Section</Text>
          </Pressable>

          <Pressable
            onPress={handleSave}
            className="flex-row items-center px-4 py-2 rounded-xl"
            style={{
              backgroundColor: 'rgba(255, 255, 255, 0.2)',

            }}
          >
            <Save size={18} color="#FFFFFF" strokeWidth={2.5} />
            <Text className="text-white font-bold text-sm ml-2">Save</Text>
          </Pressable>

        </View>

        {/* Item Info */}
        <View className="flex-row items-center">
          <View
            className="w-14 h-14 rounded-xl items-center justify-center mr-3 overflow-hidden"
            style={{
              backgroundColor:
                editedItem.iconType === 'image' ? 'transparent' : 'rgba(255, 255, 255, 0.2)',
            }}
          >
            {renderIcon()}
          </View>
          <View className="flex-1">
            <Text className="text-white text-xl font-bold" numberOfLines={1}>
              {editedItem.title}
            </Text>
            <Text className="text-blue-100 mt-1 text-xs font-medium">
              {editedItem.sections.reduce((acc, s) => acc + s.fields.length, 0)} fields total
            </Text>
          </View>
          {/* <Pressable
            onPress={handleAddSection}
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
            <Text className="text-[#0033cc] text-sm font-bold ml-2">Add New Section</Text>
          </Pressable> */}
        </View>

      </View>

      {renderSectionsNavigation()}
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView
          className="flex-1"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 100 }}
        >
          <View className="px-5 pt-4">
            {editedItem.sections.map((section, sectionIndex) => (
              <View
                key={section.id}
                style={sectionIndex !== activeSectionIndex ? { display: 'none' } : {}}
              >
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
                  {/* Section Header */}
                  <View className="flex-row items-center justify-between mb-3 pb-3 border-b border-gray-100">
                    <View className="flex-1">
                      <Text className="text-base font-bold text-gray-900">{section.title}</Text>
                      <Text className="text-gray-500 text-xs mt-0.5 font-medium">
                        {section.fields.length} {section.fields.length === 1 ? 'field' : 'fields'}
                      </Text>
                    </View>
                    <View className="flex-row items-center" style={{ gap: 8 }}>
                      <TouchableOpacity
                        onPress={() => handleEditSectionName(sectionIndex)}
                        className="w-8 h-8 rounded-lg bg-blue-50 items-center justify-center active:opacity-70"
                      >
                        <Edit2 size={14} color="#0052FF" strokeWidth={2.5} />
                      </TouchableOpacity>
                      <TouchableOpacity
                        onPress={() => handleDeleteSection(sectionIndex)}
                        className="w-8 h-8 rounded-lg bg-red-50 items-center justify-center active:opacity-70"
                      >
                        <Trash2 size={14} color="#EF4444" strokeWidth={2.5} />
                      </TouchableOpacity>
                    </View>
                  </View>

                  {section.fields.length === 0 ? (
                    <View className="py-8 items-center justify-center">
                      <View className="w-12 h-12 rounded-full bg-gray-100 items-center justify-center mb-3">
                        <Type size={24} color="#9CA3AF" />
                      </View>
                      <Text className="text-gray-500 text-sm font-medium">No fields yet</Text>
                      <Text className="text-gray-400 text-xs mt-1">Add your first field</Text>
                    </View>
                  ) : (
                    section.fields.map((field, fieldIndex) =>
                      renderField(field, sectionIndex, fieldIndex)
                    )
                  )}

                  <TouchableOpacity
                    onPress={() => handleAddField(sectionIndex)}
                    activeOpacity={0.7}
                    className="mt-2 py-3 rounded-xl flex-row items-center justify-center bg-gray-50 border border-gray-200"
                  >
                    <Plus size={16} color="#0052FF" strokeWidth={2.5} />
                    <Text className="text-blue-600 font-semibold text-sm ml-2">Add Field</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}

            {/* Add Section Button */}
            {/* <TouchableOpacity
              onPress={handleAddSection}
              activeOpacity={0.7}
              className="mb-4 py-4 rounded-2xl flex-row items-center justify-center"
              style={{
                backgroundColor: '#0052FF',
                ...Platform.select({
                  ios: {
                    shadowColor: '#0052FF',
                    shadowOffset: { width: 0, height: 4 },
                    shadowOpacity: 0.3,
                    shadowRadius: 8,
                  },
                  android: {
                    elevation: 4,
                  },
                }),
              }}
            >
              <Plus size={20} color="#FFFFFF" strokeWidth={2.5} />
              <Text className="text-white font-bold text-base ml-2">Add New Section</Text>
            </TouchableOpacity> */}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Section Name Edit Modal */}
      {editingSectionIndex !== null && (
        <Modal
          animationType="fade"
          transparent={true}
          visible={editingSectionIndex !== null}
          onRequestClose={() => setEditingSectionIndex(null)}
        >
          <TouchableWithoutFeedback onPress={() => setEditingSectionIndex(null)}>
            <View
              className="absolute inset-0 items-center justify-center"
              style={{ backgroundColor: 'rgba(0, 0, 0, 0.5)' }}
            >
              <TouchableWithoutFeedback>
                <View
                  className="bg-white rounded-3xl w-full mx-5 overflow-hidden"
                  style={{
                    maxWidth: 420,
                    ...Platform.select({
                      ios: {
                        shadowColor: '#0052FF',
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
                  {/* Modal Header */}
                  <View className="px-6 pt-6 pb-5" style={{ backgroundColor: '#0052FF' }}>
                    <View className="flex-row items-center justify-between">
                      <View className="flex-1">
                        <Text className="text-white text-xl font-bold">Edit Section</Text>
                        <Text className="text-blue-100 text-sm mt-1">Rename this section</Text>
                      </View>
                      <TouchableOpacity
                        onPress={() => setEditingSectionIndex(null)}
                        className="w-8 h-8 rounded-full items-center justify-center"
                        style={{ backgroundColor: 'rgba(255, 255, 255, 0.2)' }}
                      >
                        <X size={18} color="#FFFFFF" strokeWidth={2.5} />
                      </TouchableOpacity>
                    </View>
                  </View>

                  {/* Modal Content */}
                  <View className="px-6 pt-5 pb-6">
                    <Text className="text-gray-900 mb-2 font-semibold text-sm">Section Name</Text>
                    <Input
                      value={sectionNameInput}
                      onChangeText={setSectionNameInput}
                      placeholder="e.g., Login Details, Personal Info"
                      autoFocus
                      className="bg-gray-50"
                    />

                    <View className="flex-row mt-5" style={{ gap: 12 }}>
                      <TouchableOpacity
                        onPress={() => {
                          setEditingSectionIndex(null);
                          setSectionNameInput('');
                        }}
                        className="flex-1 py-3.5 rounded-xl items-center bg-white"
                        style={{ borderWidth: 1.5, borderColor: '#E5E7EB' }}
                      >
                        <Text className="text-gray-700 font-bold text-sm">Cancel</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        onPress={handleSaveSectionName}
                        className="flex-1 py-3.5 rounded-xl items-center"
                        style={{
                          backgroundColor: '#0052FF',
                          ...Platform.select({
                            ios: {
                              shadowColor: '#0052FF',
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
                        <Text className="text-white font-bold text-sm">Save</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>
              </TouchableWithoutFeedback>
            </View>
          </TouchableWithoutFeedback>
        </Modal>
      )}

      {/* Field Name Edit Modal */}
      {editingField && (
        <Modal
          animationType="fade"
          transparent={true}
          visible={!!editingField}
          onRequestClose={() => setEditingField(null)}
        >
          <TouchableWithoutFeedback onPress={() => setEditingField(null)}>
            <View
              className="absolute inset-0 items-center justify-center"
              style={{ backgroundColor: 'rgba(0, 0, 0, 0.5)' }}
            >
              <TouchableWithoutFeedback>
                <View
                  className="bg-white rounded-3xl w-full mx-5 overflow-hidden"
                  style={{
                    maxWidth: 420,
                    ...Platform.select({
                      ios: {
                        shadowColor: '#0052FF',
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
                  {/* Modal Header */}
                  <View className="px-6 pt-6 pb-5" style={{ backgroundColor: '#0052FF' }}>
                    <View className="flex-row items-center justify-between">
                      <View className="flex-1">
                        <Text className="text-white text-xl font-bold">Edit Field</Text>
                        <Text className="text-blue-100 text-sm mt-1">Rename this field</Text>
                      </View>
                      <TouchableOpacity
                        onPress={() => setEditingField(null)}
                        className="w-8 h-8 rounded-full items-center justify-center"
                        style={{ backgroundColor: 'rgba(255, 255, 255, 0.2)' }}
                      >
                        <X size={18} color="#FFFFFF" strokeWidth={2.5} />
                      </TouchableOpacity>
                    </View>
                  </View>

                  {/* Modal Content */}
                  <View className="px-6 pt-5 pb-6">
                    <Text className="text-gray-900 mb-2 font-semibold text-sm">Field Name</Text>
                    <Input
                      value={fieldNameInput}
                      onChangeText={setFieldNameInput}
                      placeholder="e.g., Username, Password"
                      autoFocus
                      className="bg-gray-50"
                    />

                    <View className="flex-row mt-5" style={{ gap: 12 }}>
                      <TouchableOpacity
                        onPress={() => {
                          setEditingField(null);
                          setFieldNameInput('');
                        }}
                        className="flex-1 py-3.5 rounded-xl items-center bg-white"
                        style={{ borderWidth: 1.5, borderColor: '#E5E7EB' }}
                      >
                        <Text className="text-gray-700 font-bold text-sm">Cancel</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        onPress={handleSaveFieldName}
                        className="flex-1 py-3.5 rounded-xl items-center"
                        style={{
                          backgroundColor: '#0052FF',
                          ...Platform.select({
                            ios: {
                              shadowColor: '#0052FF',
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
                        <Text className="text-white font-bold text-sm">Save</Text>
                      </TouchableOpacity>
                    </View>

                    <TouchableOpacity
                      onPress={() => handleDeleteField()}
                      className="mt-4 py-3 rounded-xl items-center bg-red-50"
                    >
                      <Text className="text-red-600 font-bold text-sm">Delete Field</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </TouchableWithoutFeedback>
            </View>
          </TouchableWithoutFeedback>
        </Modal>
      )}

      {/* File Viewer Modal */}
      {viewingFile && (
        <Modal
          animationType="fade"
          transparent={true}
          visible={!!viewingFile}
          onRequestClose={() => setViewingFile(null)}
        >
          <View className="absolute inset-0 bg-black/95 items-center justify-center">
            <TouchableOpacity
              onPress={() => setViewingFile(null)}
              className="absolute top-12 right-4 z-10 w-10 h-10 rounded-full items-center justify-center"
              style={{ backgroundColor: 'rgba(255, 255, 255, 0.2)' }}
            >
              <X size={24} color="#FFFFFF" strokeWidth={2.5} />
            </TouchableOpacity>

            {viewingFile.type === 'image' ? (
              <Image
                source={{ uri: viewingFile.uri }}
                className="w-full h-full"
                resizeMode="contain"
              />
            ) : (
              <View className="items-center justify-center p-6">
                <View className="w-20 h-20 rounded-2xl bg-white/10 items-center justify-center mb-4">
                  <FileText size={40} color="#FFFFFF" />
                </View>
                <Text className="text-white text-lg font-bold text-center">
                  {viewingFile.name}
                </Text>
                <Text className="text-gray-300 text-sm text-center mt-2">
                  Choose an action below
                </Text>
                <TouchableOpacity
                  onPress={() => handleOpenFile(viewingFile.uri)}
                  className="mt-6 px-6 py-3 rounded-xl"
                  style={{ backgroundColor: '#0052FF' }}
                >
                  <Text className="text-white font-bold">Open File</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => setViewingFile(null)}
                  className="mt-3 px-6 py-3 rounded-xl bg-white"
                >
                  <Text className="text-gray-900 font-bold">Close</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </Modal>
      )
      }

      {/* Add Field Modal */}
      {
        showAddFieldModal && (
          <AddFieldModal
            visible={showAddFieldModal}
            onClose={() => setShowAddFieldModal(false)}
            onSave={handleSaveField}
          />
        )
      }



      {showDatePicker && selectedDateField && (
        Platform.OS === 'ios' ? (
          <Modal
            visible={showDatePicker}
            transparent
            animationType="slide"
            onRequestClose={handleDatePickerClose}
          >
            <TouchableWithoutFeedback onPress={handleDatePickerClose}>
              <View className="flex-1 justify-end bg-black/50">
                <TouchableWithoutFeedback>
                  <View className="bg-white rounded-t-3xl">
                    <View className="flex-row items-center justify-between p-4 border-b border-gray-200">
                      <TouchableOpacity onPress={handleDatePickerClose}>
                        <Text className="text-blue-600 text-base font-semibold">Cancel</Text>
                      </TouchableOpacity>
                      <Text className="text-gray-900 text-base font-bold">Select Date</Text>
                      <TouchableOpacity onPress={handleDatePickerClose}>
                        <Text className="text-blue-600 text-base font-semibold">Done</Text>
                      </TouchableOpacity>
                    </View>
                    <View style={{ alignItems: 'center', paddingVertical: 16 }}>
                      <DateTimePicker
                        value={tempDate}
                        mode="date"
                        display="spinner"
                        onChange={handleDateChange}
                        textColor="#000000"
                        style={{ width: '100%' }}
                      />
                    </View>
                  </View>
                </TouchableWithoutFeedback>
              </View>
            </TouchableWithoutFeedback>
          </Modal>
        ) : (
          <DateTimePicker
            value={tempDate}
            mode="date"
            display="default"
            onChange={handleDateChange}
            textColor="#000000"
          />
        )
      )}
      <CountryCodePickerModal
        visible={showCountryCodePicker}
        onClose={() => setShowCountryCodePicker(false)}
        onSelect={handleSelectCountryCode}
        selectedCode={
          selectedFieldForCountryCode
            ? fieldCountryCodes[`${selectedFieldForCountryCode.sectionIndex}-${selectedFieldForCountryCode.fieldIndex}`] ||
            getCountryCodeAndNumber(editedItem.sections[selectedFieldForCountryCode.sectionIndex].fields[selectedFieldForCountryCode.fieldIndex].value).countryCode
            : undefined
        }
      />
    </View >
  );
};
