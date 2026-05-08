import React, { useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    Keyboard,
    KeyboardAvoidingView,
    Platform,
    Text,
    TextInput,
    TouchableOpacity,
    TouchableWithoutFeedback,
    View
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LicenseService } from '../../services/licenseService';

interface Props {
    onSuccess: () => void;
    onBack: () => void;
}

export const LicenseActivationScreen: React.FC<Props> = ({ onSuccess, onBack }) => {
    const [licenseKey, setLicenseKey] = useState('');
    const [loading, setLoading] = useState(false);

    const handleActivate = async () => {
        if (!licenseKey.trim()) {
            Alert.alert('Error', 'Please enter your license key');
            return;
        }

        setLoading(true);
        try {
            await LicenseService.activateLicense(licenseKey);
            Alert.alert('Success', 'License activated successfully! You now have lifetime access.', [
                { text: 'Get Started', onPress: onSuccess }
            ]);
        } catch (error: any) {
            Alert.alert('Activation Failed', error.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <SafeAreaView style={{ flex: 1, backgroundColor: '#FFFFFF' }}>
            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={{ flex: 1 }}
            >
                <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
                    <View style={{ flex: 1, padding: 24, justifyContent: 'center' }}>

                        <Text style={{ fontSize: 24, fontWeight: 'bold', color: '#111827', marginBottom: 8, textAlign: 'center' }}>
                            Activate License
                        </Text>
                        <Text style={{ fontSize: 16, color: '#6B7280', marginBottom: 32, textAlign: 'center' }}>
                            Enter the activation key you received from the admin.
                        </Text>

                        <TextInput
                            value={licenseKey}
                            onChangeText={setLicenseKey}
                            placeholder="XXXX-XXXX-XXXX-XXXX-XXXX"
                            autoCapitalize="characters"
                            style={{
                                borderWidth: 2,
                                borderColor: '#E5E7EB',
                                borderRadius: 12,
                                padding: 16,
                                fontSize: 18,
                                textAlign: 'center',
                                letterSpacing: 2,
                                color: '#111827',
                                marginBottom: 24,
                                backgroundColor: '#F9FAFB'
                            }}
                        />

                        <TouchableOpacity
                            onPress={handleActivate}
                            disabled={loading}
                            style={{
                                backgroundColor: '#059669', // Green
                                paddingVertical: 16,
                                borderRadius: 12,
                                alignItems: 'center',
                                shadowColor: '#059669',
                                shadowOffset: { width: 0, height: 4 },
                                shadowOpacity: 0.2,
                                shadowRadius: 8,
                                elevation: 4
                            }}
                        >
                            {loading ? (
                                <ActivityIndicator color="white" />
                            ) : (
                                <Text style={{ color: 'white', fontSize: 16, fontWeight: 'bold' }}>
                                    Activate Now
                                </Text>
                            )}
                        </TouchableOpacity>

                        <TouchableOpacity
                            onPress={onBack}
                            style={{ marginTop: 20, alignItems: 'center', padding: 10 }}
                        >
                            <Text style={{ color: '#6B7280', fontSize: 15 }}>
                                Back to Request Form
                            </Text>
                        </TouchableOpacity>

                    </View>
                </TouchableWithoutFeedback>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
};
