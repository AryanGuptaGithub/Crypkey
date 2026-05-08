// components/common/PinKeypad.tsx
import React from 'react';
import { View, Text, Pressable, StyleSheet, Platform } from 'react-native';
import { Delete } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';

interface PinKeypadProps {
    onNumberPress: (num: string) => void;
    onDeletePress: () => void;
    disabled?: boolean;
}

export const PinKeypad: React.FC<PinKeypadProps> = ({
    onNumberPress,
    onDeletePress,
    disabled = false,
}) => {
    const handlePress = (value: string) => {
        if (disabled) return;
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onNumberPress(value);
    };

    const handleDelete = () => {
        if (disabled) return;
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        onDeletePress();
    };

    const renderKey = (value: string | null, index: number) => {
        if (value === null) return <View key={`empty-${index}`} className="flex-1 m-2" />;

        return (
            <Pressable
                key={value}
                onPress={() => handlePress(value)}
                disabled={disabled}
                className="flex-1 m-2 h-16 rounded-2xl bg-white items-center justify-center border border-gray-100 shadow-sm"
                style={({ pressed }) => [
                    {
                        backgroundColor: pressed ? '#F3F4F6' : '#FFFFFF',
                        transform: [{ scale: pressed ? 0.95 : 1 }],
                    },
                    styles.keyShadow
                ]}
            >
                <Text className="text-2xl font-bold text-gray-800">{value}</Text>
            </Pressable>
        );
    };

    return (
        <View className="w-full px-4 mb-2">
            <View className="flex-row">
                {['1', '2', '3'].map((v, i) => renderKey(v, i))}
            </View>
            <View className="flex-row">
                {['4', '5', '6'].map((v, i) => renderKey(v, i))}
            </View>
            <View className="flex-row">
                {['7', '8', '9'].map((v, i) => renderKey(v, i))}
            </View>
            <View className="flex-row">
                <View className="flex-1 m-2" />
                {renderKey('0', 10)}
                <Pressable
                    onPress={handleDelete}
                    disabled={disabled}
                    className="flex-1 m-2 h-16 rounded-2xl bg-gray-50 items-center justify-center border border-gray-100"
                    style={({ pressed }) => [
                        {
                            backgroundColor: pressed ? '#E5E7EB' : '#F9FAFB',
                            transform: [{ scale: pressed ? 0.95 : 1 }],
                        }
                    ]}
                >
                    <Delete color="#ef4444" size={24} strokeWidth={2.5} />
                </Pressable>
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    keyShadow: {
        ...Platform.select({
            ios: {
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.1,
                shadowRadius: 4,
            },
            android: {
                elevation: 2,
            },
        }),
    },
});
