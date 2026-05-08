import { LicenseActivationScreen } from '@/components/screens/LicenseActivationScreen';
import { useRouter } from 'expo-router';
import React from 'react';

export default function LicenseActivationPage() {
    const router = useRouter();

    return (
        <LicenseActivationScreen
            onSuccess={() => router.replace('/(tabs)')}
            onBack={() => router.back()}
        />
    );
}
