import { LicenseRevokedScreen } from '@/components/screens/LicenseRevokedScreen';
import { useRouter } from 'expo-router';

export default function RevokedPage() {
    const router = useRouter();

    const handleSuccess = () => {
        // After submitting un-revoke request, user waits for admin approval
        // Show a message or navigate to a waiting screen
        router.replace('/(tabs)'); // Or stay on revoked screen
    };

    return <LicenseRevokedScreen onSuccess={handleSuccess} />;
}
