import { Pressable, StyleSheet } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';

type PermissionBannerProps = {
  foregroundLocation: boolean;
  backgroundLocation: boolean;
  notifications: boolean;
  onRequestPermissions: () => void;
};

export function PermissionBanner({
  foregroundLocation,
  backgroundLocation,
  notifications,
  onRequestPermissions,
}: PermissionBannerProps) {
  const missing: string[] = [];

  if (!foregroundLocation) {
    missing.push('位置情報(使用中)');
  }
  if (!backgroundLocation) {
    missing.push('位置情報(常に)');
  }
  if (!notifications) {
    missing.push('通知');
  }

  if (missing.length === 0) {
    return null;
  }

  return (
    <ThemedView type="backgroundElement" style={styles.banner}>
      <ThemedText type="smallBold">権限が必要です</ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        接近通知には {missing.join('・')} の許可が必要です。
      </ThemedText>
      <Pressable style={styles.button} onPress={onRequestPermissions}>
        <ThemedText type="smallBold" style={styles.buttonText}>
          権限をリクエスト
        </ThemedText>
      </Pressable>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  banner: {
    position: 'absolute',
    top: Spacing.three,
    left: Spacing.three,
    right: Spacing.three,
    padding: Spacing.three,
    borderRadius: Spacing.three,
    gap: Spacing.two,
    zIndex: 1,
  },
  button: {
    alignSelf: 'flex-start',
    backgroundColor: '#208AEF',
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderRadius: Spacing.two,
  },
  buttonText: {
    color: '#ffffff',
  },
});
