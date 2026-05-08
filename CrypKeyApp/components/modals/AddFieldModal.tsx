// components/modals/AddFieldModal.tsx

import {
    Calendar,
    FileText,
    Hash,
    Image as ImageIcon,
    Link,
    Lock,
    Mail,
    Phone,
    Type,
    User
} from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import {
    Dimensions,
    KeyboardAvoidingView,
    Modal,
    Platform,
    ScrollView,
    Text,
    TextInput,
    TouchableOpacity,
    TouchableWithoutFeedback,
    View
} from 'react-native';
import { FIELD_TYPES } from '../../constants/fieldTypes';

const { width } = Dimensions.get('window');

interface AddFieldModalProps {
    visible: boolean;
    onClose: () => void;
    onSave: (fieldName: string, fieldType: string) => void;
}

export const AddFieldModal: React.FC<AddFieldModalProps> = ({ visible, onClose, onSave }) => {
    const [step, setStep] = useState<'select-type' | 'enter-name'>('select-type');
    const [fieldName, setFieldName] = useState('');
    const [selectedType, setSelectedType] = useState<string | null>(null);

    // Reset state when modal opens/closes
    useEffect(() => {
        if (visible) {
            setStep('select-type');
            setFieldName('');
            setSelectedType(null);
        }
    }, [visible]);

    const getFieldIcon = (type: string, color: string) => {
        switch (type) {
            case 'text': return <Type size={22} color={color} />;
            case 'password': return <Lock size={22} color={color} />;
            case 'email': return <Mail size={22} color={color} />;
            case 'username': return <User size={22} color={color} />;
            case 'url': return <Link size={22} color={color} />;
            case 'date': return <Calendar size={22} color={color} />;
            case 'number': return <Hash size={22} color={color} />;
            case 'phone': return <Phone size={22} color={color} />;
            case 'image': return <ImageIcon size={22} color={color} />;
            case 'file': return <FileText size={22} color={color} />;
            default: return <Type size={22} color={color} />;
        }
    };

    const handleTypeSelect = (type: string) => {
        setSelectedType(type);
        setStep('enter-name');
    };

    const handleSave = () => {
        if (!fieldName.trim()) {
            // Shake animation or error could go here, but Alert is fine for now
            // We'll show the error in the UI as per the screenshot "Field name can't be empty"
            return;
        }
        if (selectedType) {
            onSave(fieldName, selectedType);
            onClose();
        }
    };

    const handleClose = () => {
        onClose();
    };

    const handleBackToType = () => {
        setStep('select-type');
        setFieldName('');
    };

    if (!visible) return null;

    return (
        <Modal
            animationType="fade"
            transparent={true}
            visible={visible}
            onRequestClose={handleClose}
        >
            <View
                className="flex-1 justify-end"
                style={{ backgroundColor: 'rgba(0, 0, 0, 0.5)' }}
            >
                {/* Step 1: Type Selection (Bottom Sheet Style) */}
                {step === 'select-type' && (
                    <View className="bg-white rounded-t-3xl overflow-hidden h-[80%]">
                        {/* Header */}
                        <View className="px-5 py-4 border-b border-gray-100 flex-row items-center justify-between bg-gray-50">
                            <TouchableOpacity onPress={handleClose} className="py-2">
                                <Text className="text-blue-600 text-base font-semibold">Cancel</Text>
                            </TouchableOpacity>
                            <Text className="text-gray-900 text-lg font-bold">Select Field Type</Text>
                            <View style={{ width: 50 }} />
                        </View>

                        <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
                            {FIELD_TYPES.map((type, index) => (
                                <TouchableOpacity
                                    key={type.id}
                                    onPress={() => handleTypeSelect(type.type)}
                                    activeOpacity={0.7}
                                    className={`flex-row items-center px-6 py-5 ${index !== FIELD_TYPES.length - 1 ? 'border-b border-gray-100' : ''
                                        }`}
                                >
                                    <View className="w-10 h-10 rounded-full bg-blue-50 items-center justify-center mr-4">
                                        {getFieldIcon(type.type, '#0052FF')}
                                    </View>
                                    <View className="flex-1">
                                        <Text className="text-gray-900 text-lg font-medium">{type.name}</Text>
                                        <Text className="text-gray-500 text-xs mt-0.5">
                                            Add a {type.name.toLowerCase()} field
                                        </Text>
                                    </View>
                                </TouchableOpacity>
                            ))}
                            <View className="h-10" />
                        </ScrollView>
                    </View>
                )}

                {/* Step 2: Name Input (Dialog Style) */}
                {step === 'enter-name' && (
                    <KeyboardAvoidingView
                        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                        style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}
                    >
                        <TouchableWithoutFeedback onPress={handleBackToType}>
                            <View className="absolute inset-0" />
                        </TouchableWithoutFeedback>

                        <View
                            className="bg-white rounded-2xl w-[85%] overflow-hidden"
                            style={{
                                maxWidth: 340,
                                ...Platform.select({
                                    ios: {
                                        shadowColor: '#000',
                                        shadowOffset: { width: 0, height: 10 },
                                        shadowOpacity: 0.25,
                                        shadowRadius: 20,
                                    },
                                    android: {
                                        elevation: 10,
                                    },
                                }),
                            }}
                        >
                            <View className="pt-6 px-6 pb-4 items-center">
                                <Text className="text-lg font-bold text-gray-900 mb-1">New Field</Text>
                                <Text className="text-sm text-gray-500 mb-4 text-center">
                                    Enter a name for this {selectedType} field
                                </Text>

                                <TextInput
                                    value={fieldName}
                                    onChangeText={setFieldName}
                                    placeholder="Field Name"
                                    autoFocus={true}
                                    className="w-full bg-gray-100 rounded-lg px-4 py-3 text-base text-gray-900 mb-2"
                                    placeholderTextColor="#9CA3AF"
                                />
                                {!fieldName.trim() && fieldName.length > 0 && (
                                    <Text className="text-red-500 text-xs self-start ml-1">Field name can't be empty</Text>
                                )}
                            </View>

                            <View className="flex-row border-t border-gray-200">
                                <TouchableOpacity
                                    onPress={handleBackToType}
                                    className="flex-1 py-4 items-center border-r border-gray-200 active:bg-gray-50"
                                >
                                    <Text className="text-blue-600 font-semibold text-base">Cancel</Text>
                                </TouchableOpacity>
                                <TouchableOpacity
                                    onPress={handleSave}
                                    className={`flex-1 py-4 items-center active:bg-gray-50 ${!fieldName.trim() ? 'opacity-50' : ''}`}
                                    disabled={!fieldName.trim()}
                                >
                                    <Text className="text-blue-600 font-bold text-base">OK</Text>
                                </TouchableOpacity>
                            </View>
                        </View>
                    </KeyboardAvoidingView>
                )}
            </View>
        </Modal>
    );
};
