import * as Clipboard from 'expo-clipboard';
import { Check, Copy, Minus, Plus, RefreshCw, X } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import {
    Alert,
    Modal,
    Platform,
    Text,
    TouchableOpacity,
    View
} from 'react-native';

interface PasswordGeneratorModalProps {
    visible: boolean;
    onClose: () => void;
    onSelectPassword: (password: string) => void;
}

export const PasswordGeneratorModal: React.FC<PasswordGeneratorModalProps> = ({
    visible,
    onClose,
    onSelectPassword,
}) => {
    const [password, setPassword] = useState('');
    const [length, setLength] = useState(16);
    const [useUppercase, setUseUppercase] = useState(true);
    const [useLowercase, setUseLowercase] = useState(true);
    const [useNumbers, setUseNumbers] = useState(true);
    const [useSymbols, setUseSymbols] = useState(true);

    const generatePassword = () => {
        let charset = '';
        if (useUppercase) charset += 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
        if (useLowercase) charset += 'abcdefghijklmnopqrstuvwxyz';
        if (useNumbers) charset += '0123456789';
        if (useSymbols) charset += '!@#$%^&*()_+-=[]{}|;:,.<>?';

        if (charset === '') {
            setPassword('');
            return;
        }

        let newPassword = '';
        for (let i = 0; i < length; i++) {
            newPassword += charset.charAt(Math.floor(Math.random() * charset.length));
        }
        setPassword(newPassword);
    };

    // Regenerate when options change
    useEffect(() => {
        if (visible) {
            generatePassword();
        }
    }, [length, useUppercase, useLowercase, useNumbers, useSymbols, visible]);

    const handleCopy = async () => {
        await Clipboard.setStringAsync(password);
        Alert.alert('Copied', 'Password copied to clipboard');
    };

    const handleUsePassword = () => {
        onSelectPassword(password);
        onClose();
    };

    if (!visible) return null;

    return (
        <Modal
            animationType="fade"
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
                    style={{
                        ...Platform.select({
                            ios: {
                                shadowColor: '#000',
                                shadowOffset: { width: 0, height: -2 },
                                shadowOpacity: 0.25,
                                shadowRadius: 10,
                            },
                            android: {
                                elevation: 10,
                            },
                        }),
                    }}
                >
                    {/* Header */}
                    <View className="px-6 py-4 border-b border-gray-100 flex-row items-center justify-between bg-gray-50">
                        <Text className="text-gray-900 text-lg font-bold">Generate Password</Text>
                        <TouchableOpacity
                            onPress={onClose}
                            className="w-8 h-8 rounded-full bg-gray-200 items-center justify-center"
                        >
                            <X size={18} color="#4B5563" />
                        </TouchableOpacity>
                    </View>

                    <View className="p-6">
                        {/* Password Display */}
                        <View className="bg-gray-100 rounded-2xl p-4 mb-6 flex-row items-center justify-between border border-gray-200">
                            <Text className="text-gray-900 text-xl font-mono font-semibold flex-1 mr-2" numberOfLines={1}>
                                {password}
                            </Text>
                            <View className="flex-row items-center" style={{ gap: 8 }}>
                                <TouchableOpacity
                                    onPress={generatePassword}
                                    className="p-2 bg-white rounded-lg border border-gray-200"
                                >
                                    <RefreshCw size={20} color="#0052FF" />
                                </TouchableOpacity>
                                <TouchableOpacity
                                    onPress={handleCopy}
                                    className="p-2 bg-white rounded-lg border border-gray-200"
                                >
                                    <Copy size={20} color="#0052FF" />
                                </TouchableOpacity>
                            </View>
                        </View>

                        {/* Length Control */}
                        <View className="mb-6">
                            <View className="flex-row items-center justify-between mb-3">
                                <Text className="text-gray-700 font-semibold text-base">Length</Text>
                                <Text className="text-blue-600 font-bold text-lg">{length}</Text>
                            </View>
                            <View className="flex-row items-center justify-between bg-gray-50 rounded-xl p-1 border border-gray-200">
                                <TouchableOpacity
                                    onPress={() => setLength(Math.max(4, length - 1))}
                                    className="w-12 h-12 items-center justify-center bg-white rounded-lg shadow-sm"
                                >
                                    <Minus size={20} color="#4B5563" />
                                </TouchableOpacity>
                                <View className="flex-1 h-2 bg-gray-200 mx-4 rounded-full overflow-hidden">
                                    <View
                                        className="h-full bg-blue-600"
                                        style={{ width: `${((length - 4) / 28) * 100}%` }}
                                    />
                                </View>
                                <TouchableOpacity
                                    onPress={() => setLength(Math.min(32, length + 1))}
                                    className="w-12 h-12 items-center justify-center bg-white rounded-lg shadow-sm"
                                >
                                    <Plus size={20} color="#4B5563" />
                                </TouchableOpacity>
                            </View>
                        </View>

                        {/* Options */}
                        <View className="flex-row flex-wrap mb-8" style={{ gap: 12 }}>
                            <OptionToggle
                                label="Uppercase"
                                example="ABC"
                                active={useUppercase}
                                onPress={() => setUseUppercase(!useUppercase)}
                            />
                            <OptionToggle
                                label="Lowercase"
                                example="abc"
                                active={useLowercase}
                                onPress={() => setUseLowercase(!useLowercase)}
                            />
                            <OptionToggle
                                label="Numbers"
                                example="123"
                                active={useNumbers}
                                onPress={() => setUseNumbers(!useNumbers)}
                            />
                            <OptionToggle
                                label="Symbols"
                                example="!@#"
                                active={useSymbols}
                                onPress={() => setUseSymbols(!useSymbols)}
                            />
                        </View>

                        {/* Action Button */}
                        <TouchableOpacity
                            onPress={handleUsePassword}
                            className="w-full py-4 bg-blue-600 rounded-xl items-center shadow-lg shadow-blue-200"
                            activeOpacity={0.8}
                        >
                            <Text className="text-white font-bold text-lg">Use Password</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </View>
        </Modal>
    );
};

const OptionToggle = ({ label, example, active, onPress }: { label: string, example: string, active: boolean, onPress: () => void }) => (
    <TouchableOpacity
        onPress={onPress}
        activeOpacity={0.7}
        className={`flex-1 min-w-[45%] p-3 rounded-xl border ${active ? 'bg-blue-50 border-blue-200' : 'bg-gray-50 border-gray-200'
            }`}
    >
        <View className="flex-row items-center justify-between mb-1">
            <Text className={`font-semibold ${active ? 'text-blue-700' : 'text-gray-500'}`}>{label}</Text>
            {active && (
                <View className="bg-blue-600 rounded-full p-0.5">
                    <Check size={10} color="white" strokeWidth={4} />
                </View>
            )}
        </View>
        <Text className={`text-xs ${active ? 'text-blue-500' : 'text-gray-400'}`}>{example}</Text>
    </TouchableOpacity>
);
