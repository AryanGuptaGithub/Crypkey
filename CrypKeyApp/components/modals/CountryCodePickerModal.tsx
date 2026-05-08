// components/modals/CountryCodePickerModal.tsx

import { ChevronRight, Search, X } from 'lucide-react-native';
import React, { useState } from 'react';
import {
    Modal,
    Platform,
    ScrollView,
    Text,
    TextInput,
    TouchableOpacity,
    View
} from 'react-native';
import { COUNTRY_CODES } from '../data/countryCodes';

interface CountryCodePickerModalProps {
    visible: boolean;
    onClose: () => void;
    onSelect: (countryCode: string) => void;
    selectedCode?: string;
}

export const CountryCodePickerModal: React.FC<CountryCodePickerModalProps> = ({
    visible,
    onClose,
    onSelect,
    selectedCode = '+1'
}) => {
    const [searchQuery, setSearchQuery] = useState('');

    const filteredCountries = COUNTRY_CODES.filter(country => {
        const query = searchQuery.toLowerCase();
        return (
            country.name.toLowerCase().includes(query) ||
            country.dialCode.includes(query) ||
            country.code.toLowerCase().includes(query)
        );
    });

    const handleSelect = (dialCode: string) => {
        onSelect(dialCode);
        setSearchQuery('');
        onClose();
    };

    if (!visible) return null;

    return (
        <Modal
            animationType="slide"
            transparent={true}
            visible={visible}
            onRequestClose={onClose}
        >
            <View
                className="flex-1 justify-end"
                style={{ backgroundColor: 'rgba(0, 0, 0, 0.5)' }}
            >
                <View
                    className="bg-white rounded-t-3xl overflow-hidden"
                    style={{ height: '85%' }}
                >
                    {/* Header */}
                    <View className="px-5 py-4 border-b border-gray-100 flex-row items-center justify-between bg-blue-600">
                        <Text className="text-white text-lg font-bold">Select Country Code</Text>
                        <TouchableOpacity
                            onPress={onClose}
                            className="w-8 h-8 rounded-full items-center justify-center"
                            style={{ backgroundColor: 'rgba(255, 255, 255, 0.2)' }}
                        >
                            <X size={18} color="#FFFFFF" strokeWidth={2.5} />
                        </TouchableOpacity>
                    </View>

                    {/* Search Bar */}
                    <View className="px-5 py-3 bg-gray-50 border-b border-gray-100">
                        <View
                            className="bg-white rounded-xl px-4 flex-row items-center"
                            style={{
                                height: 48,
                                ...Platform.select({
                                    ios: {
                                        shadowColor: '#000',
                                        shadowOffset: { width: 0, height: 1 },
                                        shadowOpacity: 0.05,
                                        shadowRadius: 2,
                                    },
                                    android: {
                                        elevation: 1,
                                    },
                                }),
                            }}
                        >
                            <Search size={18} color="#9CA3AF" strokeWidth={2.5} />
                            <TextInput
                                value={searchQuery}
                                onChangeText={setSearchQuery}
                                placeholder="Search countries or codes..."
                                placeholderTextColor="#9CA3AF"
                                style={{
                                    flex: 1,
                                    marginLeft: 12,
                                    fontSize: 15,
                                    color: '#111827',
                                    height: 48,
                                    paddingVertical: 0,
                                }}
                            />
                            {searchQuery.length > 0 && (
                                <TouchableOpacity
                                    onPress={() => setSearchQuery('')}
                                    style={{ padding: 4 }}
                                >
                                    <X size={16} color="#9CA3AF" strokeWidth={2.5} />
                                </TouchableOpacity>
                            )}
                        </View>
                    </View>

                    {/* Country List */}
                    <ScrollView
                        className="flex-1"
                        showsVerticalScrollIndicator={false}
                        keyboardShouldPersistTaps="handled"
                    >
                        {filteredCountries.length === 0 ? (
                            <View className="items-center justify-center py-12">
                                <View className="w-16 h-16 rounded-full bg-gray-100 items-center justify-center mb-3">
                                    <Search size={28} color="#9CA3AF" strokeWidth={2} />
                                </View>
                                <Text className="text-gray-900 text-base font-semibold mb-1">
                                    No countries found
                                </Text>
                                <Text className="text-gray-500 text-sm">
                                    Try a different search term
                                </Text>
                            </View>
                        ) : (
                            filteredCountries.map((country, index) => {
                                const isSelected = country.dialCode === selectedCode;
                                return (
                                    <TouchableOpacity
                                        key={`${country.code}-${index}`}
                                        onPress={() => handleSelect(country.dialCode)}
                                        activeOpacity={0.7}
                                        className={`flex-row items-center px-5 py-4 ${index !== filteredCountries.length - 1 ? 'border-b border-gray-100' : ''
                                            }`}
                                        style={{
                                            backgroundColor: isSelected ? '#F0F4FF' : '#FFFFFF',
                                        }}
                                    >
                                        <View className="flex-1">
                                            <Text
                                                className={`text-base font-semibold ${isSelected ? 'text-blue-600' : 'text-gray-900'
                                                    }`}
                                            >
                                                {country.name}
                                            </Text>
                                            <Text className="text-gray-500 text-xs mt-0.5">
                                                {country.code}
                                            </Text>
                                        </View>
                                        <View className="flex-row items-center">
                                            <Text
                                                className={`text-base font-bold mr-2 ${isSelected ? 'text-blue-600' : 'text-gray-700'
                                                    }`}
                                            >
                                                {country.dialCode}
                                            </Text>
                                            {isSelected && (
                                                <View className="w-6 h-6 rounded-full bg-blue-600 items-center justify-center">
                                                    <Text className="text-white text-xs font-bold">✓</Text>
                                                </View>
                                            )}
                                            {!isSelected && (
                                                <ChevronRight size={18} color="#9CA3AF" strokeWidth={2} />
                                            )}
                                        </View>
                                    </TouchableOpacity>
                                );
                            })
                        )}
                        <View className="h-10" />
                    </ScrollView>
                </View>
            </View>
        </Modal>
    );
};
