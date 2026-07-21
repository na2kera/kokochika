import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';

type PermissionBannerProps = {
  foregroundLocation: boolean;
  backgroundLocation: boolean;
  notifications: boolean;
  onRequestPermissions: () => void;
};

type PermissionItem = {
  key: string;
  label: string;
  granted: boolean;
};

export function PermissionBanner({
  foregroundLocation,
  backgroundLocation,
  notifications,
  onRequestPermissions,
}: PermissionBannerProps) {
  const items: PermissionItem[] = [
    { key: 'foreground', label: '位置情報(使用中)', granted: foregroundLocation },
    { key: 'background', label: '位置情報(常に)', granted: backgroundLocation },
    { key: 'notifications', label: '通知', granted: notifications },
  ];

  const missing = items.filter((item) => !item.granted);

  if (missing.length === 0) {
    return null;
  }

  return (
    <ThemedView type="backgroundElement" style={styles.banner}>
      <ThemedText type="smallBold">あと少し！</ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        {missing.map((item) => item.label).join('・')} を許可すると、接近通知が届きます。
      </ThemedText>

      <View style={styles.checklist}>
        {items.map((item) => (
          <ThemedText
            key={item.key}
            type="small"
            themeColor={item.granted ? 'text' : 'textSecondary'}
            style={styles.checkItem}>
            {item.granted ? '✓' : '○'} {item.label}
          </ThemedText>
        ))}
      </View>

      <Pressable style={styles.button} onPress={onRequestPermissions}>
        <ThemedText type="smallBold" style={styles.buttonText}>
          許可する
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
  checklist: {
    gap: Spacing.one,
  },
  checkItem: {
    fontSize: 13,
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
