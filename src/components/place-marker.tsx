import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';

type PlaceMarkerBadgeProps = {
  icon: string;
  color: string;
  size?: 'default' | 'preview';
};

export function PlaceMarkerBadge({ icon, color, size = 'default' }: PlaceMarkerBadgeProps) {
  const isPreview = size === 'preview';
  const diameter = isPreview ? 48 : 40;

  return (
    <View
      style={[
        styles.badge,
        {
          width: diameter,
          height: diameter,
          borderRadius: diameter / 2,
          backgroundColor: color,
        },
      ]}>
      <ThemedText style={[styles.icon, isPreview && styles.iconPreview]}>{icon}</ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: '#ffffff',
    shadowColor: '#000000',
    shadowOpacity: 0.2,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 4,
  },
  icon: {
    fontSize: 18,
    lineHeight: 22,
  },
  iconPreview: {
    fontSize: 22,
    lineHeight: 26,
  },
});
