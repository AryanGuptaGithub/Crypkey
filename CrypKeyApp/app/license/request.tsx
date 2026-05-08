import { LicenseRequestScreen } from '@/components/screens/LicenseRequestScreen';
import { useRouter } from 'expo-router';
import React from 'react';

export default function LicenseRequestPage() {
    const router = useRouter();

    return (
        <LicenseRequestScreen
            onGoToActivation={() => router.push('/license/activate')}
        />
    );
}
