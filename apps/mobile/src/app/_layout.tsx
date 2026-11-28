import { router, Stack } from 'expo-router';
import { useEffect } from 'react';
import { ActivityIndicator, Platform, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';

import { AuthProvider, useAuth } from '@/lib/auth';
import { colors } from '@/lib/theme';

function AuthenticatedStack() {
  const { isLoading, user } = useAuth();

  useEffect(() => {
    if (!user?.profileComplete || Platform.OS === 'web') return;
    let active = true;
    let remove: (() => void) | undefined;
    void import('expo-notifications').then(async (Notifications) => {
      if (!active) return;
      const openHome = (response: { notification: { request: { content: { data?: Record<string, unknown> } } } }) => {
        if (response.notification.request.content.data?.kind === 'review-reminder') {
          router.replace('/home');
          void Notifications.clearLastNotificationResponseAsync().catch(() => {});
        }
      };
      const subscription = Notifications.addNotificationResponseReceivedListener(openHome);
      remove = () => subscription.remove();
      const last = await Notifications.getLastNotificationResponseAsync();
      if (active && last) openHome(last);
    }).catch(() => {});
    return () => { active = false; remove?.(); };
  }, [user?.profileComplete]);

  if (isLoading) return <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.white }}><ActivityIndicator color={colors.ink} /></View>;

  return (
    <>
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.fantasy } }}>
        <Stack.Screen name="index" />
        <Stack.Protected guard={!isLoading && !user}>
          <Stack.Screen name="login" />
        </Stack.Protected>
        <Stack.Protected guard={!isLoading && Boolean(user) && !user?.profileComplete}>
          <Stack.Screen name="onboarding" />
        </Stack.Protected>
        <Stack.Protected guard={!isLoading && Boolean(user?.profileComplete)}>
          <Stack.Screen name="home" />
          <Stack.Screen name="knowledge-map" />
          <Stack.Screen name="knowledge-range" />
          <Stack.Screen name="topics" />
          <Stack.Screen name="review" />
          <Stack.Screen name="preferences" />
        </Stack.Protected>
        <Stack.Screen name="disclaimer" />
      </Stack>
      <StatusBar style="dark" />
    </>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
    <AuthProvider>
      <AuthenticatedStack />
    </AuthProvider>
    </SafeAreaProvider>
  );
}
