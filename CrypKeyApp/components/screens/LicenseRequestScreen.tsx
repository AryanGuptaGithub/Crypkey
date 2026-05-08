import { useRouter } from 'expo-router';
import React, { useState } from 'react';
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
import { CountryCodePicker } from '../CountryCodePicker';

interface Props {
  onGoToActivation: () => void;
}

export const LicenseRequestScreen: React.FC<Props> = ({ onGoToActivation }) => {
  const router = useRouter();
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    phone: ''
  });

  const [countryCode, setCountryCode] = useState("+91");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    if (!formData.fullName || !formData.email || !formData.phone) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }

    setLoading(true);
    try {
      await LicenseService.submitRequest({
        ...formData,
        phone: `${countryCode}${formData.phone}`
      });

      Alert.alert(
        'Request Submitted',
        'Your license request has been sent! Our admin will contact you with your activation key.',
        [{ text: 'I have a key', onPress: onGoToActivation }]
      );
    } catch (error: any) {
      Alert.alert('Submission Failed', error.message);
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
        <ScrollView contentContainerStyle={{ padding: 24, alignItems: 'center' }}>

          {/* Logo */}
          <Image
            source={require('../../assets/images/password-manager-icon.png')}
            style={{ width: 100, height: 100, marginBottom: 24 }}
            resizeMode="contain"
          />

          {/* Heading */}
          <Text style={{ fontSize: 24, fontWeight: 'bold', color: '#111827', marginBottom: 8, textAlign: 'center' }}>
            Request License
          </Text>

          {/* Subtitle */}
          <Text style={{ fontSize: 16, color: '#6B7280', marginBottom: 32, textAlign: 'center', lineHeight: 22 }}>
            This app requires a device-bound license. This license is completely <Text style={{ fontWeight: 'bold' }}>free of cost</Text> — no credit card required. Please fill out the form below to request one.
          </Text>

          {/* Form Fields */}
          <View style={{ width: '100%', gap: 16 }}>
            {/* Full Name */}
            <View>
              <Text style={{ fontSize: 14, fontWeight: '500', color: '#374151', marginBottom: 6 }}>
                Full Name
              </Text>
              <TextInput
                value={formData.fullName}
                onChangeText={(t) => setFormData({ ...formData, fullName: t })}
                placeholder="John Doe"
                style={{
                  borderWidth: 1,
                  borderColor: '#D1D5DB',
                  borderRadius: 8,
                  padding: 12,
                  fontSize: 16,
                  color: '#111827'
                }}
              />
            </View>

            {/* Email Address */}
            <View>
              <Text style={{ fontSize: 14, fontWeight: '500', color: '#374151', marginBottom: 6 }}>
                Email Address
              </Text>
              <TextInput
                value={formData.email}
                onChangeText={(t) => setFormData({ ...formData, email: t })}
                placeholder="john@example.com"
                keyboardType="email-address"
                autoCapitalize="none"
                style={{
                  borderWidth: 1,
                  borderColor: '#D1D5DB',
                  borderRadius: 8,
                  padding: 12,
                  fontSize: 16,
                  color: '#111827'
                }}
              />
            </View>

            {/* Phone + Country Code */}
            <View>
              <Text style={{ fontSize: 14, fontWeight: '500', color: '#374151', marginBottom: 6 }}>
                Phone Number
              </Text>

              <View style={{ flexDirection: 'row', gap: 12 }}>
                {/* Country picker */}
                <View style={{ width: 110 }}>
                  <CountryCodePicker
                    selectedCode={countryCode}
                    onSelect={(code) => setCountryCode(code)}
                  />
                </View>

                {/* Phone Input */}
                <TextInput
                  value={formData.phone}
                  onChangeText={(t) => setFormData({ ...formData, phone: t })}
                  placeholder="9876543210"
                  keyboardType="phone-pad"
                  style={{
                    flex: 1,
                    borderWidth: 1,
                    borderColor: '#D1D5DB',
                    borderRadius: 8,
                    padding: 12,
                    fontSize: 16,
                    color: '#111827'
                  }}
                />
              </View>
            </View>
          </View>

          {/* Buttons */}
          <View style={{ marginTop: 32, width: '100%', gap: 12 }}>
            <TouchableOpacity
              onPress={handleSubmit}
              disabled={loading}
              style={{
                backgroundColor: '#2563EB',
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
                  Submit Request
                </Text>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              onPress={onGoToActivation}
              style={{ paddingVertical: 14, alignItems: 'center' }}
            >
              <Text style={{ color: '#2563EB', fontSize: 16, fontWeight: '600' }}>
                I already have a key
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => router.replace('/license/revoked')}
              style={{ marginTop: 8, alignItems: 'center' }}
            >
              <Text style={{ color: '#6B7280', fontSize: 14 }}>
                Unable to access the app? <Text style={{ color: '#2563EB', fontWeight: '500' }}>Request for un-revoke</Text>
              </Text>
            </TouchableOpacity>
          </View>

        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};
