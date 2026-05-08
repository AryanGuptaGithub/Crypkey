import { AlertCircle, X } from 'lucide-react-native';
import React from 'react';
import {
    Modal,
    Platform,
    Text,
    TouchableOpacity,
    View
} from 'react-native';

interface ErrorModalProps {
    visible: boolean;
    title: string;
    message: string;
    suggestion?: string;
    onClose: () => void;
}

export const ErrorModal: React.FC<ErrorModalProps> = ({
    visible,
    title,
    message,
    suggestion,
    onClose,
}) => {
    return (
        <Modal
            animationType="fade"
            transparent={true}
            visible={visible}
            onRequestClose={onClose}
        >
            <View
                className="flex-1 justify-center items-center"
                style={{ backgroundColor: 'rgba(0, 0, 0, 0.5)' }}
            >
                <View
                    className="bg-white rounded-3xl w-full mx-5 overflow-hidden"
                    style={{
                        maxWidth: 420,
                        ...Platform.select({
                            ios: {
                                shadowColor: '#EF4444',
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
                    <View className="px-6 pt-6 pb-5 bg-red-500">
                        <View className="flex-row items-center justify-between">
                            <View className="flex-row items-center flex-1">
                                <View className="w-10 h-10 rounded-full bg-white/20 items-center justify-center mr-3">
                                    <AlertCircle size={24} color="#FFFFFF" strokeWidth={2.5} />
                                </View>
                                <View className="flex-1">
                                    <Text className="text-white text-xl font-bold">{title}</Text>
                                </View>
                            </View>
                            <TouchableOpacity
                                onPress={onClose}
                                className="w-8 h-8 rounded-full items-center justify-center ml-2"
                                style={{ backgroundColor: 'rgba(255, 255, 255, 0.2)' }}
                            >
                                <X size={18} color="#FFFFFF" strokeWidth={2.5} />
                            </TouchableOpacity>
                        </View>
                    </View>

                    {/* Content */}
                    <View className="px-6 py-5">
                        <Text className="text-gray-900 text-base leading-6 mb-4">
                            {message}
                        </Text>

                        {suggestion && (
                            <View className="bg-blue-50 rounded-xl p-4 border border-blue-200">
                                <Text className="text-blue-900 font-semibold text-sm mb-1">
                                    💡 Suggestion
                                </Text>
                                <Text className="text-blue-800 text-sm leading-5">
                                    {suggestion}
                                </Text>
                            </View>
                        )}

                        {/* Close Button */}
                        <TouchableOpacity
                            onPress={onClose}
                            className="mt-5 py-3.5 rounded-xl items-center"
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
                            <Text className="text-white font-bold text-base">Got it</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </View>
        </Modal>
    );
};
