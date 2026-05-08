import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Device from 'expo-device';
import * as SecureStore from 'expo-secure-store';


//   http://192.168.1.22:3000  //Healthcare
//   http://192.168.1.6:3000  //zapwms
const API_BASE_URL = 'https://crypkey.devaccounts.com/api';

const LICENSE_KEY_STORAGE = 'activated_license_key';

export const LicenseService = {
    /**
     * Submit a new license request for this device
     */
    async submitRequest(userData: { fullName: string; email: string; phone: string }) {
        try {
            const deviceId = await this.getDeviceId();
            const deviceInfo = {
                deviceId,
                deviceName: Device.deviceName || 'Unknown Device',
                deviceModel: Device.modelName || 'Unknown Model',
            };

            const response = await fetch(`${API_BASE_URL}/request`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ...userData, ...deviceInfo }),
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || 'Failed to submit request');
            }

            return data;
        } catch (error: any) {
            console.error('License Request Error:', error);
            throw error;
        }
    },

    /**
     * Submit an un-revoke request for a revoked license
     */
    async submitUnrevokeRequest(data: {
        reason: string;
        reasonType?: string;
        revokedLicenseKey?: string;
    }) {
        try {
            const deviceId = await this.getDeviceId();
            const deviceInfo = {
                deviceId,
                deviceName: Device.deviceName || 'Unknown Device',
                deviceModel: Device.modelName || 'Unknown Model',
            };

            const response = await fetch(`${API_BASE_URL}/request`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    ...deviceInfo,
                    requestType: 'unrevoke',
                    revokedLicenseKey: data.revokedLicenseKey,
                    unrevocationReason: data.reasonType ? `${data.reasonType}: ${data.reason}` : data.reason
                }),
            });

            const responseData = await response.json();

            if (!response.ok) {
                throw new Error(responseData.error || 'Failed to submit un-revoke request');
            }

            return responseData;
        } catch (error: any) {
            console.error('Un-revoke Request Error:', error);
            throw error;
        }
    },

    /**
     * Activate the app using a license key
     */
    async activateLicense(licenseKey: string) {
        try {
            const deviceId = await this.getDeviceId();

            const response = await fetch(`${API_BASE_URL}/activate`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ licenseKey, deviceId }),
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || 'Activation failed');
            }

            // If successful, store the key securely
            await SecureStore.setItemAsync(LICENSE_KEY_STORAGE, licenseKey);
            return { success: true };

        } catch (error: any) {
            console.error('Activation Error:', error);
            throw error;
        }
    },

    /**
     * Check internet connectivity
     */
    async checkInternetConnection(): Promise<boolean> {
        try {
            const controller = new AbortController();
            const timeout = setTimeout(() => controller.abort(), 3000);

            const response = await fetch('https://www.google.com', {
                method: 'HEAD',
                signal: controller.signal
            });

            clearTimeout(timeout);
            return response.ok;
        } catch (error) {
            console.log('Internet check failed:', error);
            return false;
        }
    },

    /**
     * Validate license with server
     */

    async validateWithServer(licenseKey: string): Promise<string> {
        try {
            const deviceId = await this.getDeviceId();

            const controller = new AbortController();
            const timeout = setTimeout(() => controller.abort(), 5000);

            const response = await fetch(`${API_BASE_URL}/validate`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ licenseKey, deviceId }),
                signal: controller.signal
            });

            clearTimeout(timeout);

            const data = await response.json();

            if (data.valid && data.status === 'active') {
                console.log('License validated successfully');
                return 'active';
            }

            // Return specific status from server, or 'error' if undefined
            console.log('License validation response:', data);
            return data.status || 'error';

        } catch (error: any) {
            console.error('Validation error:', error);
            // Network error -> returns 'error' (handled as offline/active in isActivated)
            return 'error';
        }
    },

    /**
     * Check if license is activated and valid
     */
    async isActivated(): Promise<boolean> {
        try {
            const key = await SecureStore.getItemAsync(LICENSE_KEY_STORAGE);
            if (!key) return false;

            // Check internet connectivity
            const isOnline = await this.checkInternetConnection();
            if (!isOnline) {
                console.log('Offline mode - skipping validation');
                return true;
            }

            // Online - validate
            console.log('Validating license key:', key);
            const status = await this.validateWithServer(key);
            console.log('Server validation status:', status);

            if (status === 'active') {
                return true;
            }

            if (status === 'revoked') {
                console.log('License revoked by server');
                // Store info for revoked screen
                await AsyncStorage.setItem('revoked_license_key', key);
                await SecureStore.deleteItemAsync(LICENSE_KEY_STORAGE);
                return false;
            }

            if (status === 'not_found') {
                console.log('License not found on server (Deleted)');
                // Reset app
                await SecureStore.deleteItemAsync(LICENSE_KEY_STORAGE);
                await this.clearRevokedInfo();
                return false;
            }

            // Status is 'error' or unknown (e.g. 500, 400, or network fail)
            // Fail open (allow access) to prevent lockout during server issues
            console.warn('Unknown validation status or error, defaulting to active:', status);
            return true;

        } catch (error) {
            console.error('Error checking activation:', error);
            return false;
        }
    },

    /**
     * Clear revoked license info (call after successful reactivation)
     */
    async clearRevokedInfo(): Promise<void> {
        try {
            await AsyncStorage.removeItem('revoked_license_key');
            await AsyncStorage.removeItem('revoked_user_info');
        } catch (error) {
            console.error('Error clearing revoked info:', error);
        }
    },

    /**
     * Get unique device identifier
     */
    async getDeviceId(): Promise<string> {
        // Determine a unique ID. expo-device provides reliable IDs.
        // Fallback to OS build ID if needed.
        return Device.osBuildId || Device.osInternalBuildId || 'unknown-device-id';
    }
};
