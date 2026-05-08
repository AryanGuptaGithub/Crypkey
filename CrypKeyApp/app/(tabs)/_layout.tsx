import { BlurView } from 'expo-blur';
import { Tabs } from 'expo-router';
import { Home, Settings } from 'lucide-react-native';
import React from 'react';
import {
  Image,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const COLORS = {
  primary: '#026ae6',
  primaryDark: '#026ae6',
  white: '#ffffff',
  inactive: 'rgba(255,255,255,0.6)',
  subText: 'rgba(255,255,255,0.75)',
};

export default function TabLayout() {
  const insets = useSafeAreaInsets();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarShowLabel: false,
        tabBarStyle: { display: 'none' },
      }}
      tabBar={({ state, descriptors, navigation }) => (
        <View
          style={{
            position: 'absolute',
            bottom:
              Platform.OS === 'ios'
                ? 10
                : insets.bottom > 0
                  ? insets.bottom + 10
                  : 20,
            left: 16,
            right: 16,
            height: 78,
            borderRadius: 28,
            overflow: 'hidden',
            ...Platform.select({
              ios: {
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 10 },
                shadowOpacity: 0.25,
                shadowRadius: 25,
              },
              android: {
                elevation: 12,
              },
            }),
          }}
        >
          {/* Background */}
          <BlurView
            intensity={35}
            tint="dark"
            style={[
              StyleSheet.absoluteFillObject,
              { backgroundColor: COLORS.primary },
            ]}
          />

          {/* Border */}
          <View
            pointerEvents="none"
            style={[
              StyleSheet.absoluteFillObject,
              {
                borderWidth: 1,
                borderColor: 'rgba(255,255,255,0.25)',
                borderRadius: 28,
              },
            ]}
          />

          {/* CONTENT */}
          <View className="flex-1 flex-row items-center px-4 justify-between">
            {/* LEFT BRAND */}
            <View className="flex-row items-center flex-1 mr-3">
              <View
                style={{
                  width: 48,
                  height: 48,
                  borderRadius: 14,
                  backgroundColor: COLORS.primaryDark,
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginRight: 10,
                  ...Platform.select({
                    ios: {
                      shadowColor: COLORS.primaryDark,
                      shadowOffset: { width: 0, height: 4 },
                      shadowOpacity: 0.35,
                      shadowRadius: 6,
                    },
                    android: {
                      elevation: 5,
                    },
                  }),
                }}
              >
                <Image
                  source={require('../../assets/images/password-manager-icon.png')}
                  style={{ width: 46, height: 46 }}
                  resizeMode="contain"
                />
              </View>

              <View className="flex-1">
                <Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  style={{
                    color: COLORS.white,
                    fontSize: 18,
                    letterSpacing: -0.3,
                    fontFamily: 'Atmospheric',
                  }}
                >
                  <Text style={{ color: '#ff4d4d' }}>C</Text>ryp
                  <Text style={{ color: '#ff4d4d' }}>K</Text>ey
                </Text>
                <Text
                  style={{
                    color: COLORS.subText,
                    fontSize: 11,
                    marginTop: 2,
                    fontWeight: '500',
                  }}
                >
                  Stock. Lock. Fortify.
                </Text>
              </View>
            </View>

            {/* RIGHT TABS */}
            <View style={{ flexDirection: 'row', gap: 10 }}>
              {state.routes.map((route, index) => {
                const isFocused = state.index === index;

                const onPress = () => {
                  if (!isFocused) navigation.navigate(route.name);
                };

                let IconComponent = Home;
                if (route.name === 'settings') IconComponent = Settings;

                return (
                  <TouchableOpacity
                    key={route.key}
                    onPress={onPress}
                    activeOpacity={0.75}
                  >
                    <View
                      style={{
                        width: 46,
                        height: 46,
                        borderRadius: 16,
                        alignItems: 'center',
                        justifyContent: 'center',
                        backgroundColor: isFocused
                          ? 'rgba(255,255,255,0.95)'   // ✅ FIXED
                          : 'rgba(255,255,255,0.18)',
                        transform: [{ scale: isFocused ? 1.08 : 1 }],
                        ...Platform.select({
                          ios: isFocused
                            ? {
                              shadowColor: '#000',
                              shadowOffset: { width: 0, height: 4 },
                              shadowOpacity: 0.25,
                              shadowRadius: 8,
                            }
                            : {},
                          android: isFocused ? { elevation: 6 } : {},
                        }),
                      }}
                    >
                      <IconComponent
                        size={24}
                        color={isFocused ? '#1a4fd6' : 'rgba(255,255,255,0.65)'} // 🔥 clear
                        strokeWidth={isFocused ? 2.6 : 2}
                      />
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>

          </View>
        </View>
      )}
    >
      <Tabs.Screen name="index" options={{ title: 'Home' }} />
      <Tabs.Screen name="settings" options={{ title: 'Settings' }} />
    </Tabs>
  );
}
