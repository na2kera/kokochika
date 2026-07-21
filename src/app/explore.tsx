import * as Haptics from 'expo-haptics';
import * as Location from 'expo-location';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown, FadeOut, LinearTransition } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { BottomTabInset, Spacing } from '@/constants/theme';
import { usePlaces } from '@/hooks/use-places';
import { useTheme } from '@/hooks/use-theme';
import { distanceInMeters } from '@/lib/geofencing';
import { MAX_PLACES, type Place } from '@/types/place';

function formatDistance(meters: number): string {
  if (meters < 1000) {
    return `いま約${Math.round(meters)}m`;
  }
  return `いま約${(meters / 1000).toFixed(1)}km`;
}

export default function PlacesScreen() {
  const theme = useTheme();
  const { places, loading, error, removePlace } = usePlaces();
  const [userLocation, setUserLocation] = useState<{
    latitude: number;
    longitude: number;
  } | null>(null);

  useFocusEffect(
    useCallback(() => {
      let active = true;

      Location.getForegroundPermissionsAsync()
        .then(async (permission) => {
          if (permission.status !== 'granted') {
            if (active) {
              setUserLocation(null);
            }
            return;
          }

          try {
            const current = await Location.getCurrentPositionAsync({
              accuracy: Location.Accuracy.Balanced,
            });
            if (active) {
              setUserLocation({
                latitude: current.coords.latitude,
                longitude: current.coords.longitude,
              });
            }
          } catch {
            if (active) {
              setUserLocation(null);
            }
          }
        })
        .catch(() => {
          if (active) {
            setUserLocation(null);
          }
        });

      return () => {
        active = false;
      };
    }, []),
  );

  const handleDelete = (place: Place) => {
    Alert.alert('地点を削除', `「${place.name}」を削除しますか？`, [
      { text: 'キャンセル', style: 'cancel' },
      {
        text: '削除',
        style: 'destructive',
        onPress: async () => {
          try {
            await removePlace(place.id);
            void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
          } catch (err) {
            Alert.alert('エラー', err instanceof Error ? err.message : '削除に失敗しました');
          }
        },
      },
    ]);
  };

  const handleOpenOnMap = useCallback((place: Place) => {
    void Haptics.selectionAsync();
    // push で params（特に focusNonce）の更新を確実にし、同一地点の再選択でも地図が動くようにする
    router.push({
      pathname: '/',
      params: {
        focusLat: String(place.latitude),
        focusLng: String(place.longitude),
        focusId: place.id,
        focusNonce: String(Date.now()),
      },
    });
  }, []);

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <View style={styles.header}>
          <ThemedText type="subtitle" style={styles.title}>
            わたしの場所
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {places.length} / {MAX_PLACES} 件
          </ThemedText>
        </View>

        {error ? (
          <ThemedView type="backgroundElement" style={styles.messageBox}>
            <ThemedText type="small" style={styles.errorText}>
              {error}
            </ThemedText>
          </ThemedView>
        ) : null}

        <FlatList
          data={places}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            <ThemedView type="backgroundElement" style={styles.emptyState}>
              <ThemedText style={styles.emptyEmoji}>📍</ThemedText>
              <ThemedText type="smallBold">はじめての地点を登録しよう</ThemedText>
              <ThemedText type="small" themeColor="textSecondary" style={styles.centerText}>
                大切な場所を地図にピン留めすると、近づいたときにお知らせします。
              </ThemedText>
              <Pressable
                style={[styles.ctaButton, { backgroundColor: theme.backgroundSelected }]}
                onPress={() => router.navigate('/')}>
                <ThemedText type="smallBold">地図を開く</ThemedText>
              </Pressable>
            </ThemedView>
          }
          renderItem={({ item, index }) => {
            const distance =
              userLocation != null
                ? distanceInMeters(
                    userLocation.latitude,
                    userLocation.longitude,
                    item.latitude,
                    item.longitude,
                  )
                : null;

            return (
              <Animated.View
                entering={FadeInDown.delay(index * 40).springify()}
                exiting={FadeOut.duration(180)}
                layout={LinearTransition.springify()}>
                <Pressable onPress={() => handleOpenOnMap(item)}>
                  <ThemedView type="backgroundElement" style={styles.card}>
                    <View style={[styles.badge, { backgroundColor: item.color }]}>
                      <ThemedText style={styles.badgeIcon}>{item.icon}</ThemedText>
                    </View>
                    <View style={styles.cardBody}>
                      <ThemedText type="smallBold">{item.name}</ThemedText>
                      <ThemedText type="small" themeColor="textSecondary">
                        半径 {item.radius}m
                        {distance != null ? ` · ${formatDistance(distance)}` : ''}
                      </ThemedText>
                    </View>
                    <Pressable
                      style={styles.deleteButton}
                      onPress={() => handleDelete(item)}
                      hitSlop={8}>
                      <ThemedText type="smallBold" style={styles.deleteButtonText}>
                        削除
                      </ThemedText>
                    </Pressable>
                  </ThemedView>
                </Pressable>
              </Animated.View>
            );
          }}
          refreshing={loading}
        />
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  header: {
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.three,
    paddingBottom: Spacing.two,
    gap: Spacing.one,
  },
  title: {
    fontSize: 28,
    lineHeight: 36,
  },
  messageBox: {
    marginHorizontal: Spacing.four,
    marginBottom: Spacing.two,
    padding: Spacing.three,
    borderRadius: Spacing.three,
  },
  errorText: {
    color: '#d64545',
  },
  listContent: {
    paddingHorizontal: Spacing.four,
    paddingBottom: BottomTabInset + Spacing.four,
    gap: Spacing.two,
  },
  emptyState: {
    padding: Spacing.four,
    borderRadius: Spacing.three,
    gap: Spacing.two,
    alignItems: 'center',
  },
  emptyEmoji: {
    fontSize: 40,
    lineHeight: 48,
    marginBottom: Spacing.one,
  },
  centerText: {
    textAlign: 'center',
  },
  ctaButton: {
    marginTop: Spacing.two,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.two,
    borderRadius: Spacing.three,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.three,
    borderRadius: Spacing.three,
    gap: Spacing.three,
  },
  badge: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeIcon: {
    fontSize: 22,
    lineHeight: 26,
  },
  cardBody: {
    flex: 1,
    gap: Spacing.one,
  },
  deleteButton: {
    backgroundColor: '#d64545',
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderRadius: Spacing.two,
  },
  deleteButtonText: {
    color: '#ffffff',
  },
});
