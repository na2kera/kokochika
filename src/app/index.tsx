import * as Haptics from 'expo-haptics';
import * as Location from 'expo-location';
import { useFocusEffect, useLocalSearchParams } from 'expo-router';
import { Fragment, useCallback, useEffect, useRef, useState } from 'react';
import { Alert, Platform, Pressable, StyleSheet, View } from 'react-native';
import { isGlassEffectAPIAvailable, isLiquidGlassAvailable, GlassView } from 'expo-glass-effect';
import MapView, { Circle, Marker, type MapPressEvent, type Region } from 'react-native-maps';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PermissionBanner } from '@/components/permission-banner';
import { PlaceFormModal } from '@/components/place-form-modal';
import { PlaceMarkerBadge } from '@/components/place-marker';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Toast } from '@/components/toast';
import { BottomTabInset, Spacing } from '@/constants/theme';
import { usePermissions } from '@/hooks/use-permissions';
import { usePlaces } from '@/hooks/use-places';
import { useTheme } from '@/hooks/use-theme';
import { DEFAULT_CATEGORY, DEFAULT_RADIUS, type PlaceCategory } from '@/types/place';

const DEFAULT_REGION: Region = {
  latitude: 35.681236,
  longitude: 139.767125,
  latitudeDelta: 0.05,
  longitudeDelta: 0.05,
};

function HintPill({ visible }: { visible: boolean }) {
  const scale = useSharedValue(1);

  useEffect(() => {
    if (!visible) {
      return;
    }

    scale.value = withRepeat(
      withTiming(1.04, { duration: 900, easing: Easing.inOut(Easing.ease) }),
      -1,
      true,
    );
  }, [scale, visible]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  if (!visible) {
    return null;
  }

  return (
    <Animated.View style={[styles.hintWrap, animatedStyle]}>
      <ThemedView type="backgroundElement" style={styles.hint}>
        <ThemedText type="small">地図をタップして地点を登録</ThemedText>
      </ThemedView>
    </Animated.View>
  );
}

function LocationFab({ onPress }: { onPress: () => void }) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const useGlass =
    Platform.OS === 'ios' && isLiquidGlassAvailable() && isGlassEffectAPIAvailable();

  const content = (
    <ThemedText type="smallBold" style={styles.fabLabel}>
      現在地
    </ThemedText>
  );

  if (useGlass) {
    return (
      <Pressable
        onPress={onPress}
        style={[styles.fab, { bottom: BottomTabInset + insets.bottom + Spacing.three }]}>
        <GlassView style={styles.fabGlass} glassEffectStyle="regular" isInteractive>
          {content}
        </GlassView>
      </Pressable>
    );
  }

  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.fab,
        styles.fabFallback,
        {
          bottom: BottomTabInset + insets.bottom + Spacing.three,
          backgroundColor: theme.backgroundElement,
        },
      ]}>
      {content}
    </Pressable>
  );
}

export default function MapScreen() {
  const mapRef = useRef<MapView>(null);
  const params = useLocalSearchParams<{
    focusLat?: string;
    focusLng?: string;
    focusId?: string;
    focusNonce?: string;
  }>();
  const { places, addPlace, error: placesError } = usePlaces();
  const {
    loading: permissionsLoading,
    foregroundLocation,
    backgroundLocation,
    notifications,
    requestPermissions,
  } = usePermissions();
  const [region, setRegion] = useState<Region>(DEFAULT_REGION);
  const [selectedCoordinate, setSelectedCoordinate] = useState<{
    latitude: number;
    longitude: number;
  } | null>(null);
  const [draftRadius, setDraftRadius] = useState(DEFAULT_RADIUS);
  const [draftIcon, setDraftIcon] = useState(DEFAULT_CATEGORY.icon);
  const [draftColor, setDraftColor] = useState(DEFAULT_CATEGORY.color);
  const [modalVisible, setModalVisible] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const suppressLocationCenterRef = useRef(false);
  const lastFocusNonceRef = useRef<string | null>(null);
  const pendingFocusRef = useRef<{
    latitude: number;
    longitude: number;
    nonce: string;
  } | null>(null);
  const hideToast = useCallback(() => setToastMessage(null), []);

  useEffect(() => {
    if (!foregroundLocation) {
      return;
    }

    let active = true;

    Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    })
      .then((current) => {
        if (!active || suppressLocationCenterRef.current) {
          return;
        }

        const nextRegion: Region = {
          latitude: current.coords.latitude,
          longitude: current.coords.longitude,
          latitudeDelta: 0.02,
          longitudeDelta: 0.02,
        };

        setRegion(nextRegion);
        mapRef.current?.animateToRegion(nextRegion, 500);
      })
      .catch(() => {
        // 測位失敗は致命的ではない（権限はあるが位置情報サービスが無効など）
      });

    return () => {
      active = false;
    };
  }, [foregroundLocation]);

  useEffect(() => {
    if (placesError) {
      Alert.alert('エラー', placesError);
    }
  }, [placesError]);

  const applyFocusRegion = useCallback((latitude: number, longitude: number, nonce: string) => {
    if (!mapRef.current) {
      pendingFocusRef.current = { latitude, longitude, nonce };
      return false;
    }

    lastFocusNonceRef.current = nonce;
    pendingFocusRef.current = null;
    suppressLocationCenterRef.current = true;
    mapRef.current.animateToRegion(
      {
        latitude,
        longitude,
        latitudeDelta: 0.01,
        longitudeDelta: 0.01,
      },
      600,
    );
    return true;
  }, []);

  const focusPlaceOnMap = useCallback(() => {
    const lat = Number(params.focusLat);
    const lng = Number(params.focusLng);
    const nonce = params.focusNonce;
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || !nonce) {
      return;
    }
    if (lastFocusNonceRef.current === nonce) {
      return;
    }

    applyFocusRegion(lat, lng, nonce);
  }, [applyFocusRegion, params.focusLat, params.focusLng, params.focusNonce]);

  const handleMapReady = useCallback(() => {
    const pending = pendingFocusRef.current;
    if (!pending || lastFocusNonceRef.current === pending.nonce) {
      return;
    }
    applyFocusRegion(pending.latitude, pending.longitude, pending.nonce);
  }, [applyFocusRegion]);

  // タブ表示時・同一地点の再選択時（focusNonce 更新）の両方で地図を移動する
  useFocusEffect(
    useCallback(() => {
      focusPlaceOnMap();
    }, [focusPlaceOnMap]),
  );

  useEffect(() => {
    focusPlaceOnMap();
  }, [focusPlaceOnMap]);

  const handleMapPress = (event: MapPressEvent) => {
    const { latitude, longitude } = event.nativeEvent.coordinate;
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setSelectedCoordinate({ latitude, longitude });
    setDraftRadius(DEFAULT_RADIUS);
    setDraftIcon(DEFAULT_CATEGORY.icon);
    setDraftColor(DEFAULT_CATEGORY.color);
    setModalVisible(true);
  };

  const handleSavePlace = async (input: {
    name: string;
    radius: number;
    icon: string;
    color: string;
  }) => {
    if (!selectedCoordinate) {
      return;
    }

    const { notificationStatus } = await addPlace({
      name: input.name,
      latitude: selectedCoordinate.latitude,
      longitude: selectedCoordinate.longitude,
      radius: input.radius,
      icon: input.icon,
      color: input.color,
    });

    const saved = `${input.icon} 「${input.name}」を保存しました。`;

    if (notificationStatus === 'ready') {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setToastMessage(`${input.icon} 「${input.name}」を登録しました！近づいたらお知らせします`);
    } else if (notificationStatus === 'missing-location') {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      setToastMessage(`${saved}位置情報（常に）を許可してください`);
    } else if (notificationStatus === 'missing-notifications') {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      setToastMessage(`${saved}通知を有効にしてください`);
    } else if (notificationStatus === 'missing-both') {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      setToastMessage(`${saved}位置情報（常に）と通知を有効にしてください`);
    } else {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      setToastMessage(`${saved}接近通知の設定に失敗したため、権限を確認してください`);
    }

    setSelectedCoordinate(null);
  };

  const handleCloseModal = () => {
    setModalVisible(false);
    setSelectedCoordinate(null);
  };

  const goToCurrentLocation = async () => {
    if (!foregroundLocation) {
      await requestPermissions();
      return;
    }

    try {
      const current = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      const nextRegion: Region = {
        latitude: current.coords.latitude,
        longitude: current.coords.longitude,
        latitudeDelta: 0.015,
        longitudeDelta: 0.015,
      };
      mapRef.current?.animateToRegion(nextRegion, 500);
      void Haptics.selectionAsync();
    } catch {
      Alert.alert('エラー', '現在地を取得できませんでした');
    }
  };

  if (Platform.OS === 'web') {
    return (
      <ThemedView style={styles.webFallback}>
        <ThemedText type="subtitle">地図はモバイルで利用できます</ThemedText>
        <ThemedText type="small" themeColor="textSecondary" style={styles.centerText}>
          iOS / Android の development build で地図と接近通知を確認してください。
        </ThemedText>
      </ThemedView>
    );
  }

  return (
    <View style={styles.container}>
      <MapView
        ref={mapRef}
        style={styles.map}
        initialRegion={region}
        onMapReady={handleMapReady}
        onRegionChangeComplete={setRegion}
        onPress={handleMapPress}
        showsUserLocation={foregroundLocation}
        showsMyLocationButton={false}>
        {places.map((place) => (
          <Fragment key={place.id}>
            <Marker
              coordinate={{
                latitude: place.latitude,
                longitude: place.longitude,
              }}
              title={place.name}
              description={`半径 ${place.radius}m`}
              anchor={{ x: 0.5, y: 0.5 }}>
              <PlaceMarkerBadge icon={place.icon} color={place.color} />
            </Marker>
            <Circle
              center={{
                latitude: place.latitude,
                longitude: place.longitude,
              }}
              radius={place.radius}
              strokeColor={place.color}
              fillColor={`${place.color}26`}
              strokeWidth={2}
            />
          </Fragment>
        ))}

        {selectedCoordinate ? (
          <Fragment>
            <Marker
              key={`preview-${draftIcon}-${draftColor}-${selectedCoordinate.latitude}-${selectedCoordinate.longitude}`}
              coordinate={selectedCoordinate}
              anchor={{ x: 0.5, y: 0.5 }}>
              <PlaceMarkerBadge icon={draftIcon} color={draftColor} size="preview" />
            </Marker>
            <Circle
              center={selectedCoordinate}
              radius={draftRadius}
              strokeColor={draftColor}
              fillColor={`${draftColor}33`}
              strokeWidth={2}
            />
          </Fragment>
        ) : null}
      </MapView>

      {!permissionsLoading && (
        <PermissionBanner
          foregroundLocation={foregroundLocation}
          backgroundLocation={backgroundLocation}
          notifications={notifications}
          onRequestPermissions={requestPermissions}
        />
      )}

      <HintPill visible={places.length === 0 && !modalVisible} />

      <LocationFab onPress={goToCurrentLocation} />

      <Toast message={toastMessage} onHide={hideToast} />

      <PlaceFormModal
        visible={modalVisible}
        latitude={selectedCoordinate?.latitude ?? 0}
        longitude={selectedCoordinate?.longitude ?? 0}
        radius={draftRadius}
        onClose={handleCloseModal}
        onRadiusChange={setDraftRadius}
        onCategoryChange={(category: PlaceCategory) => {
          setDraftIcon(category.icon);
          setDraftColor(category.color);
        }}
        onSave={handleSavePlace}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  map: {
    flex: 1,
  },
  hintWrap: {
    position: 'absolute',
    bottom: BottomTabInset + Spacing.three,
    alignSelf: 'center',
  },
  hint: {
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderRadius: Spacing.three,
  },
  fab: {
    position: 'absolute',
    right: Spacing.three,
    zIndex: 2,
  },
  fabGlass: {
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderRadius: Spacing.three,
    overflow: 'hidden',
  },
  fabFallback: {
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderRadius: Spacing.three,
    shadowColor: '#000000',
    shadowOpacity: 0.12,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  fabLabel: {
    fontSize: 13,
  },
  webFallback: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.four,
    gap: Spacing.three,
  },
  centerText: {
    textAlign: 'center',
  },
});
