import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    Image,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    Text,
    TextInput,
    TouchableOpacity,
    View
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { LicenseService } from '@/services/licenseService';

interface Props {
    onSuccess: () => void;
}

export const LicenseRevokedScreen: React.FC<Props> = ({ onSuccess }) => {
    const [reasonType, setReasonType] = useState('Mistakenly Revoked');
    const [description, setDescription] = useState('');
    const [loading, setLoading] = useState(false);
    const [revokedKey, setRevokedKey] = useState<string>('');
    const [status, setStatus] = useState<'form' | 'pending'>('form');

    useEffect(() => {
        loadRevokedInfo();
        checkPendingStatus();
    }, []);

    const checkPendingStatus = async () => {
        try {
            const isPending = await AsyncStorage.getItem('unrevoke_request_pending');
            if (isPending === 'true') {
                setStatus('pending');
            }
        } catch (e) {
            console.error('Error checking pending status', e);
        }
    };

    const loadRevokedInfo = async () => {
        try {
            const key = await AsyncStorage.getItem('revoked_license_key');
            const userInfo = await AsyncStorage.getItem('revoked_user_info');

            if (key) {
                setRevokedKey(key);
            }

            if (userInfo) {
                // we don't need user info anymore for the form
                // const parsed = JSON.parse(userInfo);
            }
        } catch (error) {
            console.error('Error loading revoked info:', error);
        }
    };

    const handleSubmit = async () => {
        if (!description.trim()) {
            Alert.alert('Error', 'Please explain your request in the query box');
            return;
        }

        // if (!revokedKey) {
        //     Alert.alert('Error', 'Revoked license key not found. Please contact support.');
        //     return;
        // }

        setLoading(true);
        try {
            const response = await LicenseService.submitUnrevokeRequest({
                reasonType,
                reason: description,
                revokedLicenseKey: revokedKey
            });

            // If backend returned the found key (e.g. from email lookup), save it
            if (response.licenseKey) {
                await AsyncStorage.setItem('revoked_license_key', response.licenseKey);
                setRevokedKey(response.licenseKey);
            }

            await AsyncStorage.setItem('unrevoke_request_pending', 'true');
            setStatus('pending');

            Alert.alert(
                'Request Submitted',
                'Your un-revocation request has been sent to the administrator. You can check the status here.',
                [{ text: 'OK' }]
            );
        } catch (error: any) {
            Alert.alert('Submission Failed', error.message);
        } finally {
            setLoading(false);
        }
    };

    const handleCheckStatus = async () => {
        setLoading(true);
        try {
            // Try to validate with the revoked key
            // If admin approved/reactivated, validateWithServer will return true (as it validates against ActiveLicense)
            const isValid = await LicenseService.validateWithServer(revokedKey);

            if (isValid) {
                // Reactivation successful!
                await LicenseService.activateLicense(revokedKey); // Re-save key to secure storage
                await LicenseService.clearRevokedInfo();
                await AsyncStorage.removeItem('unrevoke_request_pending');

                Alert.alert('Success', 'Your account has been reactivated!', [
                    { text: 'Open App', onPress: onSuccess }
                ]);
            } else {
                Alert.alert('Still Pending', 'Your request is still under review by the administrator.');
            }
        } catch (error) {
            console.error('Check status error', error);
            Alert.alert('Error', 'Could not check status. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    if (status === 'pending') {
        return (
            <SafeAreaView style={{ flex: 1, backgroundColor: '#FEF2F2' }}>
                <View style={{ flex: 1, padding: 24, alignItems: 'center', justifyContent: 'center' }}>
                    <View style={{ padding: 24, backgroundColor: 'white', borderRadius: 16, alignItems: 'center', width: '100%', shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 10, elevation: 5 }}>
                        <ActivityIndicator size="large" color="#DC2626" style={{ marginBottom: 20 }} />

                        <Text style={{ fontSize: 24, fontWeight: 'bold', color: '#111827', marginBottom: 12, textAlign: 'center' }}>
                            Request Under Review
                        </Text>

                        <Text style={{ fontSize: 16, color: '#6B7280', textAlign: 'center', marginBottom: 32, lineHeight: 24 }}>
                            Your un-revocation request has been submitted and is currently being reviewed by an administrator.
                        </Text>

                        <TouchableOpacity
                            onPress={handleCheckStatus}
                            disabled={loading}
                            style={{
                                backgroundColor: '#DC2626',
                                paddingVertical: 14,
                                width: '100%',
                                borderRadius: 8,
                                alignItems: 'center',
                                opacity: loading ? 0.7 : 1
                            }}
                        >
                            {loading ? (
                                <ActivityIndicator color="white" />
                            ) : (
                                <Text style={{ color: 'white', fontSize: 16, fontWeight: '600' }}>
                                    Check Status
                                </Text>
                            )}
                        </TouchableOpacity>

                        <TouchableOpacity
                            onPress={async () => {
                                await AsyncStorage.removeItem('unrevoke_request_pending');
                                setStatus('form');
                            }}
                            style={{ marginTop: 16, padding: 8 }}
                        >
                            <Text style={{ color: '#6B7280', fontSize: 14, fontWeight: '500' }}>
                                Edit Request Details
                            </Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </SafeAreaView>
        );
    }

    return (
        <SafeAreaView style={{ flex: 1, backgroundColor: '#FEF2F2' }}>
            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={{ flex: 1 }}
            >
                <ScrollView contentContainerStyle={{ padding: 24, alignItems: 'center' }}>

                    {/* Logo */}
                    <Image
                        source={require('../../assets/images/password-manager-icon.png')}
                        style={{ width: 100, height: 100, marginBottom: 24 }}
                        resizeMode="contain"
                    />

                    {/* Warning Header */}
                    <View style={{
                        backgroundColor: '#FEE2E2',
                        borderRadius: 12,
                        padding: 16,
                        marginBottom: 24,
                        width: '100%',
                        borderWidth: 1,
                        borderColor: '#FCA5A5'
                    }}>
                        <Text style={{
                            fontSize: 24,
                            fontWeight: 'bold',
                            color: '#991B1B',
                            marginBottom: 8,
                            textAlign: 'center'
                        }}>
                            🚫 Account Revoked
                        </Text>
                        <Text style={{
                            fontSize: 14,
                            color: '#7F1D1D',
                            textAlign: 'center',
                            lineHeight: 20
                        }}>
                            Your license has been revoked by the administrator.
                        </Text>
                    </View>

                    {/* Reassurance */}
                    <View style={{
                        backgroundColor: '#DBEAFE',
                        borderRadius: 12,
                        padding: 16,
                        marginBottom: 24,
                        width: '100%',
                        borderWidth: 1,
                        borderColor: '#93C5FD'
                    }}>
                        <Text style={{
                            fontSize: 14,
                            color: '#1E40AF',
                            textAlign: 'center',
                            lineHeight: 20
                        }}>
                            ✅ Your data is safe and will be restored once your account is reactivated.
                        </Text>
                    </View>

                    {/* Heading */}
                    <Text style={{ fontSize: 20, fontWeight: 'bold', color: '#111827', marginBottom: 8, textAlign: 'center' }}>
                        Request Un-revocation
                    </Text>

                    {/* Subtitle */}
                    <Text style={{ fontSize: 14, color: '#6B7280', marginBottom: 24, textAlign: 'center', lineHeight: 20 }}>
                        Please fill out the form below to request reactivation of your account.
                    </Text>

                    {/* Form Fields */}
                    {/* Reason Type Selector */}
                    <View style={{ width: '100%', marginBottom: 24 }}>
                        <Text style={{ fontSize: 14, fontWeight: '500', color: '#374151', marginBottom: 12, textAlign: 'center' }}>
                            Select Reason Type
                        </Text>
                        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center' }}>
                            {['Mistakenly Revoked', 'Payment Issue', 'Technical Issue', 'Other'].map((type) => (
                                <TouchableOpacity
                                    key={type}
                                    onPress={() => setReasonType(type)}
                                    style={{
                                        paddingHorizontal: 16,
                                        paddingVertical: 8,
                                        backgroundColor: reasonType === type ? '#DC2626' : '#F3F4F6',
                                        borderRadius: 20,
                                        borderWidth: 1,
                                        borderColor: reasonType === type ? '#DC2626' : '#E5E7EB'
                                    }}
                                >
                                    <Text style={{
                                        color: reasonType === type ? 'white' : '#4B5563',
                                        fontSize: 14,
                                        fontWeight: '500'
                                    }}>
                                        {type}
                                    </Text>
                                </TouchableOpacity>
                            ))}
                        </View>
                    </View>

                    {/* Description Input */}
                    <View style={{ width: '100%' }}>
                        <Text style={{ fontSize: 14, fontWeight: '500', color: '#374151', marginBottom: 6 }}>
                            Query / Description
                        </Text>
                        <TextInput
                            value={description}
                            onChangeText={setDescription}
                            placeholder="Please check my account..."
                            multiline
                            numberOfLines={4}
                            textAlignVertical="top"
                            style={{
                                borderWidth: 1,
                                borderColor: '#D1D5DB',
                                borderRadius: 8,
                                padding: 12,
                                fontSize: 16,
                                color: '#111827',
                                backgroundColor: '#FFFFFF',
                                minHeight: 120
                            }}
                        />
                    </View>

                    {/* Submit Button */}
                    <View style={{ marginTop: 32, width: '100%' }}>
                        <TouchableOpacity
                            onPress={handleSubmit}
                            disabled={loading}
                            style={{
                                backgroundColor: '#DC2626',
                                paddingVertical: 14,
                                borderRadius: 8,
                                alignItems: 'center',
                                opacity: loading ? 0.7 : 1
                            }}
                        >
                            {loading ? (
                                <ActivityIndicator color="white" />
                            ) : (
                                <Text style={{ color: 'white', fontSize: 16, fontWeight: '600' }}>
                                    Submit Un-revocation Request
                                </Text>
                            )}
                        </TouchableOpacity>
                    </View>

                </ScrollView>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
};
