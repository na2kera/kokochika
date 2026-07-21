import { DarkTheme, DefaultTheme, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { useColorScheme } from 'react-native';

import AppTabs from '@/components/app-tabs';
import { syncGeofences } from '@/lib/geofencing';
import { setupNotificationChannel, setupNotificationHandler } from '@/lib/notifications';

SplashScreen.preventAutoHideAsync();

setupNotificationHandler();

export default function TabLayout() {
  const colorScheme = useColorScheme();

  useEffect(() => {
    const bootstrap = async () => {
      await setupNotificationChannel();
      await SplashScreen.hideAsync();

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

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <AppTabs />
    </ThemeProvider>
  );
}
