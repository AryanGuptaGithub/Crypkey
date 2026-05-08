import {
    AlertCircle,
    FileText,
    Image as ImageIcon,
    Trash2,
    Type,
    X
} from 'lucide-react-native';
import React, { useState } from 'react';
import {
    Alert,
    Image,
    KeyboardAvoidingView,
    Modal,
    Platform,
    ScrollView,
    Text,
    TouchableOpacity,
    View
} from 'react-native';
import { Field } from '../../types';
import { Input } from '../common/Input';
import { CountryCodePickerModal } from './CountryCodePickerModal';

interface EditSectionModalProps {
    visible: boolean;
    section: any;
    sectionIndex: number;
    onClose: () => void;
    onSave: (updatedSection: any) => void;
    onDeleteField: (fieldIndex: number) => void;
    onFieldChange: (fieldIndex: number, value: string) => void;
    onPickFile: (sectionIndex: number, fieldIndex: number, fieldType: 'image' | 'file') => Promise<void>;
    fieldErrors: { [key: string]: string };
    getFieldIcon: (type: string, color: string) => React.ReactElement;
    handleViewFile: (uri: string, type: string, name: string) => void;
}

export const EditSectionModal: React.FC<EditSectionModalProps> = ({
    visible,
    section,
    sectionIndex,
    onClose,
    onSave,
    onDeleteField,
    onFieldChange,
    onPickFile,
    fieldErrors,
    getFieldIcon,
    handleViewFile
}) => {
    const [editedSection, setEditedSection] = useState(JSON.parse(JSON.stringify(section)));
    const [showCountryCodePicker, setShowCountryCodePicker] = useState(false);
    const [selectedFieldIndexForCountryCode, setSelectedFieldIndexForCountryCode] = useState<number | null>(null);
    const [fieldCountryCodes, setFieldCountryCodes] = useState<Record<number, string>>({});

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

    const handleOpenCountryCodePicker = (fieldIndex: number) => {
        const field = editedSection.fields[fieldIndex];
        // Initialize state if needed
        const { countryCode } = getCountryCodeAndNumber(field.value);

        // Store current code in local state map if not present
        if (!fieldCountryCodes[fieldIndex]) {
            setFieldCountryCodes(prev => ({
                ...prev,
                [fieldIndex]: countryCode
            }));
        }

        setSelectedFieldIndexForCountryCode(fieldIndex);
        setShowCountryCodePicker(true);
    };

    const handleSelectCountryCode = (dialCode: string) => {
        if (selectedFieldIndexForCountryCode !== null) {
            // Update local state map
            setFieldCountryCodes(prev => ({
                ...prev,
                [selectedFieldIndexForCountryCode]: dialCode
            }));

            // Update actual field value with new code
            const field = editedSection.fields[selectedFieldIndexForCountryCode];
            const { number } = getCountryCodeAndNumber(field.value);

            // Only update if there is a number entered
            if (number) {
                const newValue = `${dialCode} ${number}`;
                const updated = { ...editedSection };
                updated.fields[selectedFieldIndexForCountryCode].value = newValue;
                setEditedSection(updated);
                onFieldChange(selectedFieldIndexForCountryCode, newValue);
            }

            setShowCountryCodePicker(false);
            setSelectedFieldIndexForCountryCode(null);
        }
    };

    const handleNumberFieldChange = (fieldIndex: number, text: string) => {
        const countryCode = fieldCountryCodes[fieldIndex] || getCountryCodeAndNumber(editedSection.fields[fieldIndex].value).countryCode;

        // Ensure we map the country code
        if (!fieldCountryCodes[fieldIndex]) {
            setFieldCountryCodes(prev => ({ ...prev, [fieldIndex]: countryCode }));
        }

        const newValue = `${countryCode} ${text}`;

        const updated = { ...editedSection };
        updated.fields[fieldIndex].value = newValue;
        setEditedSection(updated);
        onFieldChange(fieldIndex, newValue);
    };

    const handleFieldValueChange = (fieldIndex: number, value: string) => {
        const field = editedSection.fields[fieldIndex];

        // For number fields, only allow numeric input
        if (field.type === 'number' && value.trim() && isNaN(Number(value))) {
            return;
        }

        const updated = { ...editedSection };
        updated.fields[fieldIndex].value = value;
        setEditedSection(updated);
        onFieldChange(fieldIndex, value);
    };

    const handleSave = () => {
        if (!editedSection.title.trim()) {
            Alert.alert('Error', 'Section name cannot be empty');
            return;
        }
        onSave(editedSection);
    };

    const renderFieldEdit = (field: Field, fieldIndex: number) => {
        const errorKey = `${sectionIndex}-${fieldIndex}`;
        const hasError = fieldErrors[errorKey];

        if (field.type === 'image') {
            return (

                <View key={field.id} className="mb-3">
                    <View className="flex-row items-center justify-between mb-2">
                        <View className="flex-row items-center flex-1">
                            <ImageIcon size={14} color="#0052FF" strokeWidth={2.5} />
                            <Text className="text-gray-900 ml-1.5 font-semibold text-sm">{field.name}</Text>
                        </View>
                        <TouchableOpacity
                            onPress={() => {
                                onDeleteField(fieldIndex);
                                const updated = { ...editedSection };
                                updated.fields.splice(fieldIndex, 1);
                                setEditedSection(updated);
                            }}
                            className="w-7 h-7 rounded-lg bg-red-50 items-center justify-center"
                        >
                            <Trash2 size={12} color="#EF4444" strokeWidth={2.5} />
                        </TouchableOpacity>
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
                                }}
                            >
                                <Image
                                    source={{ uri: field.value }}
                                    className="w-full h-32"
                                    resizeMode="cover"
                                />
                            </View>
                        </TouchableOpacity>
                    ) : (
                        <TouchableOpacity
                            onPress={() => onPickFile(sectionIndex, fieldIndex, 'image')}
                            activeOpacity={0.7}
                        >
                            <View
                                className="py-4 rounded-xl border-2 border-dashed items-center"
                                style={{
                                    borderColor: '#0052FF',
                                    backgroundColor: '#F0F4FF',
                                }}
                            >
                                <ImageIcon size={20} color="#0052FF" strokeWidth={2} />
                                <Text className="text-gray-700 font-medium text-xs mt-1">Choose Image</Text>
                            </View>
                        </TouchableOpacity>
                    )}
                </View>
            );
        }

        if (field.type === 'file') {
            return (
                <View key={field.id} className="mb-3">
                    <View className="flex-row items-center justify-between mb-2">
                        <View className="flex-row items-center flex-1">
                            <FileText size={14} color="#10B981" strokeWidth={2.5} />
                            <Text className="text-gray-900 ml-1.5 font-semibold text-sm">{field.name}</Text>
                        </View>
                        <TouchableOpacity
                            onPress={() => {
                                onDeleteField(fieldIndex);
                                const updated = { ...editedSection };
                                updated.fields.splice(fieldIndex, 1);
                                setEditedSection(updated);
                            }}
                            className="w-7 h-7 rounded-lg bg-red-50 items-center justify-center"
                        >
                            <Trash2 size={12} color="#EF4444" strokeWidth={2.5} />
                        </TouchableOpacity>
                    </View>
                    {field.value ? (
                        <View
                            className="bg-green-50 rounded-xl p-3 flex-row items-center"
                            style={{
                                borderWidth: 1.5,
                                borderColor: '#10B981',
                            }}
                        >
                            <FileText size={18} color="#10B981" strokeWidth={2} />
                            <Text className="text-green-800 font-medium text-sm ml-2 flex-1">File attached</Text>
                        </View>
                    ) : (
                        <TouchableOpacity
                            onPress={() => onPickFile(sectionIndex, fieldIndex, 'file')}
                            activeOpacity={0.7}
                        >
                            <View
                                className="py-4 rounded-xl border-2 border-dashed items-center"
                                style={{
                                    borderColor: '#10B981',
                                    backgroundColor: '#F0FDF4',
                                }}
                            >
                                <FileText size={20} color="#10B981" strokeWidth={2} />
                                <Text className="text-gray-700 font-medium text-xs mt-1">Choose File</Text>
                            </View>
                        </TouchableOpacity>
                    )}
                </View>
            );
        }

        if (field.type === 'phone') {
            return (
                <View key={field.id} className="mb-3">
                    <View className="flex-row items-center justify-between mb-2">
                        <View className="flex-row items-center flex-1">
                            {getFieldIcon(field.type, '#6B7280')}
                            <Text className="text-gray-900 font-semibold ml-1.5 text-sm">{field.name}</Text>
                        </View>
                        <TouchableOpacity
                            onPress={() => {
                                onDeleteField(fieldIndex);
                                const updated = { ...editedSection };
                                updated.fields.splice(fieldIndex, 1);
                                setEditedSection(updated);
                            }}
                            className="w-7 h-7 rounded-lg bg-red-50 items-center justify-center"
                        >
                            <Trash2 size={12} color="#EF4444" strokeWidth={2.5} />
                        </TouchableOpacity>
                    </View>
                    <View className="flex-row">
                        <TouchableOpacity
                            onPress={() => handleOpenCountryCodePicker(fieldIndex)}
                            className="bg-white border rounded-l-xl justify-center px-3 mr-[-1px] z-10"
                            style={{
                                borderColor: hasError ? '#EF4444' : '#E5E7EB',
                                height: 56, // Match input height
                                borderWidth: 1,
                            }}
                        >
                            <Text className="text-gray-900 font-medium text-base">
                                {fieldCountryCodes[fieldIndex] || getCountryCodeAndNumber(field.value).countryCode}
                            </Text>
                        </TouchableOpacity>
                        <View className="flex-1">
                            <Input
                                label=""
                                value={getCountryCodeAndNumber(field.value).number}
                                onChangeText={(value) => handleNumberFieldChange(fieldIndex, value)}
                                placeholder={`Enter phone number`}
                                className="mt-0 rounded-l-none"
                                keyboardType="phone-pad"
                            />
                        </View>
                    </View>
                    {hasError && (
                        <View className="flex-row items-center mt-1.5">
                            <AlertCircle size={12} color="#EF4444" />
                            <Text className="text-red-500 text-xs ml-1">{hasError}</Text>
                        </View>
                    )}
                </View>
            );
        }

        return (
            <View key={field.id} className="mb-3">
                <View className="flex-row items-center justify-between mb-2">
                    <View className="flex-row items-center flex-1">
                        {getFieldIcon(field.type, '#6B7280')}
                        <Text className="text-gray-900 font-semibold ml-1.5 text-sm">{field.name}</Text>
                    </View>
                    <TouchableOpacity
                        onPress={() => {
                            onDeleteField(fieldIndex);
                            const updated = { ...editedSection };
                            updated.fields.splice(fieldIndex, 1);
                            setEditedSection(updated);
                        }}
                        className="w-7 h-7 rounded-lg bg-red-50 items-center justify-center"
                    >
                        <Trash2 size={12} color="#EF4444" strokeWidth={2.5} />
                    </TouchableOpacity>
                </View>
                <Input
                    label=""
                    value={field.value}
                    onChangeText={(value) => handleFieldValueChange(fieldIndex, value)}
                    placeholder={`Enter ${field.name.toLowerCase()}`}
                    secureTextEntry={field.type === 'password'}
                    multiline={field.type === 'textarea'}
                    numberOfLines={field.type === 'textarea' ? 4 : 1}
                    keyboardType={field.type === 'number' ? 'numeric' : field.type === 'email' ? 'email-address' : 'default'}
                    className="mt-0"
                />
                {hasError && (
                    <View className="flex-row items-center mt-1.5">
                        <AlertCircle size={12} color="#EF4444" />
                        <Text className="text-red-500 text-xs ml-1">{hasError}</Text>
                    </View>
                )}
            </View>
        );
    };

    return (
        <Modal
            animationType="slide"
            transparent={true}
            visible={visible}
            onRequestClose={onClose}
        >
            <View className="flex-1 bg-black/50">
                <KeyboardAvoidingView
                    behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                    style={{ flex: 1 }}
                >
                    <View
                        className="flex-1 bg-white rounded-t-3xl mt-20"
                        style={{
                            ...Platform.select({
                                ios: {
                                    shadowColor: '#000',
                                    shadowOffset: { width: 0, height: -4 },
                                    shadowOpacity: 0.1,
                                    shadowRadius: 12,
                                },
                                android: {
                                    elevation: 8,
                                },
                            }),
                        }}
                    >
                        {/* Header */}
                        <View className="px-6 pt-6 pb-4 border-b border-gray-200">
                            <View className="flex-row items-center justify-between mb-4">
                                <Text className="text-xl font-bold text-gray-900">Edit Section</Text>
                                <TouchableOpacity
                                    onPress={onClose}
                                    className="w-8 h-8 rounded-full bg-gray-100 items-center justify-center"
                                >
                                    <X size={18} color="#6B7280" strokeWidth={2.5} />
                                </TouchableOpacity>
                            </View>

                            {/* Section Name Input */}
                            <View>
                                <Text className="text-gray-700 mb-2 font-semibold text-sm">Section Name</Text>
                                <Input
                                    value={editedSection.title}
                                    onChangeText={(value) => setEditedSection({ ...editedSection, title: value })}
                                    placeholder="e.g., Login Details, Personal Info"
                                    className="bg-gray-50"
                                />
                            </View>
                        </View>

                        {/* Fields List */}
                        <ScrollView
                            className="flex-1 px-6"
                            showsVerticalScrollIndicator={false}
                            contentContainerStyle={{ paddingVertical: 20 }}
                        >
                            <Text className="text-gray-700 mb-3 font-semibold text-sm">
                                Fields ({editedSection.fields.length})
                            </Text>

                            {editedSection.fields.length === 0 ? (
                                <View className="py-12 items-center justify-center">
                                    <View className="w-16 h-16 rounded-full bg-gray-100 items-center justify-center mb-3">
                                        <Type size={28} color="#9CA3AF" />
                                    </View>
                                    <Text className="text-gray-500 text-base font-semibold">No fields yet</Text>
                                    <Text className="text-gray-400 text-sm mt-1">Add fields from the main screen</Text>
                                </View>
                            ) : (
                                editedSection.fields.map((field: Field, fieldIndex: number) =>
                                    renderFieldEdit(field, fieldIndex)
                                )
                            )}
                        </ScrollView>

                        {/* Footer Actions */}
                        <View className="px-6 pb-6 pt-4 border-t border-gray-200 flex-row" style={{ gap: 12 }}>
                            <TouchableOpacity
                                onPress={onClose}
                                className="flex-1 py-3.5 rounded-xl items-center bg-white"
                                style={{ borderWidth: 1.5, borderColor: '#E5E7EB' }}
                            >
                                <Text className="text-gray-700 font-bold text-sm">Cancel</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                onPress={handleSave}
                                className="flex-1 py-3.5 rounded-xl items-center"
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
                                <Text className="text-white font-bold text-sm">Save Changes</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </KeyboardAvoidingView>
            </View>

            {/* Country Code Picker Modal */}
            <CountryCodePickerModal
                visible={showCountryCodePicker}
                onClose={() => setShowCountryCodePicker(false)}
                onSelect={handleSelectCountryCode}
                selectedCode={
                    selectedFieldIndexForCountryCode !== null
                        ? fieldCountryCodes[selectedFieldIndexForCountryCode] ||
                        getCountryCodeAndNumber(editedSection.fields[selectedFieldIndexForCountryCode].value).countryCode
                        : undefined
                }
            />
        </Modal>
    );
};
