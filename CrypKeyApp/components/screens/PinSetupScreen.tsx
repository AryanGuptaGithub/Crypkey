// components/screens/PinSetupScreen.tsx
import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, Platform, Pressable, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { SecurityService } from '../../services/security.service';
import { PinKeypad } from '../common/PinKeypad';
import { ArrowLeft, CheckCircle2, ShieldCheck } from 'lucide-react-native';
import Animated, { FadeIn, FadeOut, useAnimatedStyle, withSequence, withSpring } from 'react-native-reanimated';

interface PinSetupScreenProps {
    onComplete: () => void;
    onCancel?: () => void;
}

type PinType = '4' | '6' | '8' | 'custom';

export const PinSetupScreen: React.FC<PinSetupScreenProps> = ({ onComplete, onCancel }) => {
    const [step, setStep] = useState<'type' | 'enter' | 'confirm'>('type');
    const [pinType, setPinType] = useState<PinType>('4');
    const [pin, setPin] = useState('');
    const [confirmPin, setConfirmPin] = useState('');
    const [shakeTrigger, setShakeTrigger] = useState(0);

    const getPinLength = () => {
        if (pinType === '4') return 4;
        if (pinType === '6') return 6;
        if (pinType === '8') return 8;
        return 12; // Custom max
    };

    const handleNumberPress = (num: string) => {
        const maxLength = getPinLength();
        if (step === 'enter') {
            if (pin.length < maxLength) {
                const newPin = pin + num;
                setPin(newPin);
                if (newPin.length === maxLength) {
                    setTimeout(() => setStep('confirm'), 300);
                }
            }
        } else if (step === 'confirm') {
            if (confirmPin.length < maxLength) {
                const newConfirm = confirmPin + num;
                setConfirmPin(newConfirm);
                if (newConfirm.length === maxLength) {
                    if (newConfirm === pin) {
                        handleSave(newConfirm);
                    } else {
                        // Shake and reset confirmation
                        setShakeTrigger(prev => prev + 1);
                        Alert.alert('Error', 'PINs do not match. Please try again.');
                        setConfirmPin('');
                    }
                }
            }
        }
    };

    const handleDeletePress = () => {
        if (step === 'enter') {
            setPin(pin.slice(0, -1));
        } else if (step === 'confirm') {
            setConfirmPin(confirmPin.slice(0, -1));
        }
    };

    const handleSave = async (finalPin: string) => {
        try {
            await SecurityService.setAppPin(finalPin, pinType);
            onComplete();
        } catch (error) {
            Alert.alert('Error', 'Failed to save PIN. Please try again.');
        }
    };

    const renderTypeSelector = () => (
        <Animated.View exiting={FadeOut} className="px-6 flex-1 justify-center">
            <View className="items-center mb-10">
                <View className="w-16 h-16 bg-blue-100 rounded-full items-center justify-center mb-4">
                    <ShieldCheck size={32} color="#0052FF" />
                </View>
                <Text className="text-2xl font-bold text-gray-900 mb-2">Secure Your Keys</Text>
                <Text className="text-gray-500 text-center">
                    Choose a PIN length to protect your data within CrypKey.
                </Text>
            </View>

            <View className="space-y-4">
                {(['4', '6', '8'] as PinType[]).map((type) => (
                    <Pressable
                        key={type}
                        onPress={() => {
                            setPinType(type);
                            setStep('enter');
                        }}
                        className="flex-row items-center justify-between p-5 bg-white rounded-2xl border border-gray-100 shadow-sm"
                    >
                        <View>
                            <Text className="text-lg font-bold text-gray-900">{type}-Digit PIN</Text>
                            <Text className="text-gray-500">Fast and secure access</Text>
                        </View>
                        <View className="w-10 h-10 bg-gray-50 rounded-full items-center justify-center">
                            <CheckCircle2 size={24} color="#D1D5DB" />
                        </View>
                    </Pressable>
                ))}
            </View>

            {onCancel && (
                <Pressable onPress={onCancel} className="mt-8 self-center">
                    <Text className="text-blue-600 font-bold">Cancel</Text>
                </Pressable>
            )}
        </Animated.View>
    );

    const shakeStyle = useAnimatedStyle(() => {
        return {
            transform: [
                {
                    translateX: shakeTrigger > 0
                        ? withSequence(
                            withSpring(-10, { damping: 5 }),
                            withSpring(10, { damping: 5 }),
                            withSpring(-10, { damping: 5 }),
                            withSpring(0, { damping: 5 })
                        )
                        : 0
                }
            ]
        };
    });

    const renderPinEntry = () => {
        const length = getPinLength();
        const currentInput = step === 'enter' ? pin : confirmPin;

        return (
            <Animated.View entering={FadeIn} className="flex-1 justify-between py-6">
                <View className="px-6">
                    <Pressable
                        onPress={() => {
                            if (step === 'confirm') {
                                setStep('enter');
                                setConfirmPin('');
                            } else {
                                setStep('type');
                                setPin('');
                            }
                        }}
                        className="w-10 h-10 items-center justify-center mb-6"
                    >
                        <ArrowLeft size={24} color="#374151" />
                    </Pressable>

                    <Text className="text-2xl font-bold text-gray-900 mb-2">
                        {step === 'enter' ? 'Enter your PIN' : 'Confirm your PIN'}
                    </Text>
                    <Text className="text-gray-500 mb-10">
                        {step === 'enter'
                            ? `Choose a ${length}-digit PIN you'll remember.`
                            : 'Repeat the PIN to verify it is correct.'}
                    </Text>

                    <Animated.View style={[shakeStyle, styles.pinContainer]} className="flex-row justify-center space-x-4">
                        {Array.from({ length }).map((_, i) => (
                            <View
                                key={i}
                                className={`w-4 h-4 rounded-full ${i < currentInput.length ? 'bg-blue-600' : 'bg-gray-200'
                                    }`}
                            />
                        ))}
                    </Animated.View>
                </View>

                <PinKeypad
                    onNumberPress={handleNumberPress}
                    onDeletePress={handleDeletePress}
                />
            </Animated.View>
        );
    };

    return (
        <SafeAreaView className="flex-1 bg-gray-50">
            {step === 'type' ? renderTypeSelector() : renderPinEntry()}
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    pinContainer: {
        gap: 16,
        flexDirection: 'row',
    }
});
