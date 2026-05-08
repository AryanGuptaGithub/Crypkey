import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const NOTIFICATION_ENABLED_KEY = 'backup_reminder_enabled';

Notifications.setNotificationHandler({
    handleNotification: async () => ({
        shouldShowAlert: true,
        shouldPlaySound: true,
        shouldSetBadge: true,
        shouldShowBanner: true,
        shouldShowList: true,
    }),
});

export const NotificationService = {
    async requestPermissions() {
        if (Platform.OS === 'web') return false;

        const { status: existingStatus } = await Notifications.getPermissionsAsync();
        let finalStatus = existingStatus;

        if (existingStatus !== 'granted') {
            const { status } = await Notifications.requestPermissionsAsync();
            finalStatus = status;
        }

        return finalStatus === 'granted';
    },

    async scheduleWeeklyBackupReminder() {
        try {
            if (Platform.OS === 'web') return;

            // Cancel all to start fresh
            await this.cancelAllReminders();

            const enabled = await this.isReminderEnabled();
            if (!enabled) return;

            const hasPermission = await this.requestPermissions();
            if (!hasPermission) {
                console.warn('Notifications permission not granted');
                return;
            }

            // Android Channel Setup (Critical for Production)
            if (Platform.OS === 'android') {
                await Notifications.setNotificationChannelAsync('backup-reminders', {
                    name: 'Backup Reminders',
                    importance: Notifications.AndroidImportance.HIGH,
                    vibrationPattern: [0, 250, 250, 250],
                    lightColor: '#FF231F7C',
                });
            }

            const content = {
                title: "🔐 Backup CrypKey",
                body: "Don't forget to take a weekly backup of your secure data! Safety first.",
                sound: true,
                priority: Notifications.AndroidNotificationPriority.HIGH,
            };

            if (Platform.OS === 'ios') {
                // iOS supports clean calendar triggers (Sunday = 1)
                await Notifications.scheduleNotificationAsync({
                    content,
                    trigger: {
                        type: Notifications.SchedulableTriggerInputTypes.CALENDAR,
                        weekday: 1, // Sunday
                        hour: 10,
                        minute: 0,
                        repeats: true,
                    },
                });
                console.log('Weekly reminder scheduled for iOS (Recurring)');
            } else {
                /**
                 * Android "Expo Go" Workaround: 
                 * Since 'calendar' trigger is limited, we schedule the next 4 occurrences
                 * as one-time notifications. This provides a 1-month buffer if the user 
                 * doesn't open the app for a while.
                 */
                const targetHour = 10;
                const targetMinute = 0;
                const sundayIndexJS = 0; // Sunday in JS Date

                for (let i = 0; i < 4; i++) {
                    const now = new Date();
                    const target = new Date();
                    target.setHours(targetHour, targetMinute, 0, 0);

                    const currentDay = now.getDay();
                    // Calculate days until the very next Sunday
                    let nextSundayDays = (sundayIndexJS - currentDay + 7) % 7;

                    // If it's Sunday but already past 10 AM, move to next Sunday
                    if (nextSundayDays === 0 && now.getTime() >= target.getTime()) {
                        nextSundayDays = 7;
                    }

                    const totalDaysUntil = nextSundayDays + (i * 7);
                    target.setDate(now.getDate() + totalDaysUntil);

                    const seconds = Math.floor((target.getTime() - now.getTime()) / 1000);

                    if (seconds > 0) {
                        await Notifications.scheduleNotificationAsync({
                            content: {
                                ...content,
                                channelId: 'backup-reminders' // Top-level property
                            } as any,
                            trigger: {
                                type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
                                seconds: seconds,
                                repeats: false,
                            },
                        });
                    }
                }
                console.log('4-week buffer reminders scheduled for Android');
            }
        } catch (error) {
            console.error('Production Error in scheduleWeeklyBackupReminder:', error);
        }
    },

    async cancelAllReminders() {
        await Notifications.cancelAllScheduledNotificationsAsync();
    },

    async isReminderEnabled(): Promise<boolean> {
        const val = await AsyncStorage.getItem(NOTIFICATION_ENABLED_KEY);
        return val === null ? true : val === 'true'; // Default to true
    },

    async setReminderEnabled(enabled: boolean) {
        await AsyncStorage.setItem(NOTIFICATION_ENABLED_KEY, enabled.toString());
        if (enabled) {
            const hasPermission = await this.requestPermissions();
            if (hasPermission) {
                await this.scheduleWeeklyBackupReminder();
            }
        } else {
            await this.cancelAllReminders();
        }
    }
};
