import React, { useState } from 'react';
import {
    Modal,
    ScrollView,
    Text,
    TextInput,
    TouchableOpacity,
    View
} from 'react-native';
import { COUNTRY_CODES } from './data/countryCodes';

interface Props {
    selectedCode: string;
    onSelect: (code: string) => void;
}

export const CountryCodePicker: React.FC<Props> = ({ selectedCode, onSelect }) => {
    const [open, setOpen] = useState(false);
    const [search, setSearch] = useState('');

    const filteredList = COUNTRY_CODES.filter(item =>
        item.name.toLowerCase().includes(search.toLowerCase()) ||
        item.dialCode.includes(search)
    );

    return (
        <>
            <TouchableOpacity
                onPress={() => setOpen(true)}
                style={{
                    borderWidth: 1,
                    borderColor: '#D1D5DB',
                    borderRadius: 8,
                    padding: 12,
                    paddingVertical: 16
                }}
            >
                <Text style={{ fontSize: 16, fontWeight: '500', color: '#111827' }}>
                    {selectedCode}
                </Text>
            </TouchableOpacity>

            {/* Modal */}
            <Modal visible={open} transparent animationType="slide">
                <View style={{ flex: 1, backgroundColor: '#00000099', justifyContent: 'center' }}>
                    <View
                        style={{
                            marginHorizontal: 20,
                            backgroundColor: 'white',
                            borderRadius: 12,
                            maxHeight: '70%',
                            paddingBottom: 10
                        }}
                    >
                        {/* Search Input */}
                        <View style={{ padding: 12 }}>
                            <TextInput
                                value={search}
                                onChangeText={setSearch}
                                placeholder="Search country or code..."
                                style={{
                                    borderWidth: 1,
                                    borderColor: '#D1D5DB',
                                    borderRadius: 8,
                                    padding: 10,
                                    fontSize: 16,
                                    color: '#111827'
                                }}
                            />
                        </View>

                        {/* List */}
                        <ScrollView>
                            {filteredList.map((item) => (
                                <TouchableOpacity
                                    key={item.code}
                                    onPress={() => {
                                        onSelect(item.dialCode);
                                        setOpen(false);
                                        setSearch('');
                                    }}
                                    style={{
                                        paddingVertical: 14,
                                        paddingHorizontal: 18,
                                        borderBottomWidth: 1,
                                        borderColor: '#E5E7EB'
                                    }}
                                >
                                    <Text style={{ fontSize: 16 }}>
                                        {item.name} ({item.dialCode})
                                    </Text>
                                </TouchableOpacity>
                            ))}

                            {filteredList.length === 0 && (
                                <View style={{ padding: 20, alignItems: 'center' }}>
                                    <Text style={{ fontSize: 16, color: '#6B7280' }}>No results found</Text>
                                </View>
                            )}
                        </ScrollView>

                        {/* Close Button */}
                        <TouchableOpacity
                            onPress={() => {
                                setOpen(false);
                                setSearch('');
                            }}
                            style={{ padding: 14, alignItems: 'center' }}
                        >
                            <Text style={{ color: '#2563EB', fontSize: 16, fontWeight: '600' }}>Close</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>
        </>
    );
};
