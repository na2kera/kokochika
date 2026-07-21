import { DarkTheme, DefaultTheme, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useState } from 'react';
import { useColorScheme } from 'react-native';

import AppTabs from '@/components/app-tabs';
import { OnboardingModal } from '@/components/onboarding-modal';
import { PermissionsProvider } from '@/hooks/use-permissions';
import { syncGeofences } from '@/lib/geofencing';
import { setupNotificationChannel, setupNotificationHandler } from '@/lib/notifications';
import { getOnboarded, setOnboarded } from '@/lib/storage';

SplashScreen.preventAutoHideAsync();

setupNotificationHandler();

export default function TabLayout() {
  const colorScheme = useColorScheme();
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const bootstrap = async () => {
      try {
        await setupNotificationChannel();
        const onboarded = await getOnboarded();
        setShowOnboarding(!onboarded);
      } catch (error) {
        console.warn('Failed to bootstrap app:', error);
        // 読み込み失敗時は初回扱いとし、アプリ起動自体は止めない
        setShowOnboarding(true);
      } finally {
        setReady(true);
        try {
          await SplashScreen.hideAsync();
        } catch (error) {
          console.warn('Failed to hide splash screen:', error);
        }
      }

      // syncGeofences は内部で位置取得を行い数秒かかることがあるため、
      // スプラッシュ非表示後にバックグラウンドで実行する
      try {
        await syncGeofences('startup');
      } catch (error) {
        console.warn('Failed to sync geofences on startup:', error);
      }
    };

    bootstrap();
  }, []);

  const handleOnboardingComplete = async () => {
    try {
      await setOnboarded();
    } catch (error) {
      console.warn('Failed to persist onboarding state:', error);
    } finally {
      setShowOnboarding(false);
    }
  };

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <PermissionsProvider>
        <AppTabs />
        {ready ? (
          <OnboardingModal visible={showOnboarding} onComplete={handleOnboardingComplete} />
        ) : null}
      </PermissionsProvider>
    </ThemeProvider>
  );
}
