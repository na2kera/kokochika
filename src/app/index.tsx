import * as Location from 'expo-location';
import { Fragment, useEffect, useRef, useState } from 'react';
import { Alert, Platform, StyleSheet, View } from 'react-native';
import MapView, { Circle, Marker, type MapPressEvent, type Region } from 'react-native-maps';

import { PermissionBanner } from '@/components/permission-banner';
import { PlaceFormModal } from '@/components/place-form-modal';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { BottomTabInset, Spacing } from '@/constants/theme';
import { usePermissions } from '@/hooks/use-permissions';
import { usePlaces } from '@/hooks/use-places';

const DEFAULT_REGION: Region = {
  latitude: 35.681236,
  longitude: 139.767125,
  latitudeDelta: 0.05,
  longitudeDelta: 0.05,
};

export default function MapScreen() {
  const mapRef = useRef<MapView>(null);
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
  const [modalVisible, setModalVisible] = useState(false);

  useEffect(() => {
    if (!foregroundLocation) {
      return;
    }

    let active = true;

    Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    }).then((current) => {
      if (!active) {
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

  const handleMapPress = (event: MapPressEvent) => {
    const { latitude, longitude } = event.nativeEvent.coordinate;
    setSelectedCoordinate({ latitude, longitude });
    setModalVisible(true);
  };

  const handleSavePlace = async (input: { name: string; radius: number }) => {
    if (!selectedCoordinate) {
      return;
    }

    await addPlace({
      name: input.name,
      latitude: selectedCoordinate.latitude,
      longitude: selectedCoordinate.longitude,
      radius: input.radius,
    });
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
            />
            <Circle
              center={{
                latitude: place.latitude,
                longitude: place.longitude,
              }}
              radius={place.radius}
              strokeColor="rgba(32, 138, 239, 0.8)"
              fillColor="rgba(32, 138, 239, 0.15)"
            />
          </Fragment>
        ))}
      </MapView>

      {!permissionsLoading && (
        <PermissionBanner
          foregroundLocation={foregroundLocation}
          backgroundLocation={backgroundLocation}
          notifications={notifications}
          onRequestPermissions={requestPermissions}
        />
      )}

      <ThemedView type="backgroundElement" style={styles.hint}>
        <ThemedText type="small">地図をタップして地点を登録</ThemedText>
      </ThemedView>

      <PlaceFormModal
        visible={modalVisible}
        latitude={selectedCoordinate?.latitude ?? 0}
        longitude={selectedCoordinate?.longitude ?? 0}
        onClose={() => setModalVisible(false)}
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
  hint: {
    position: 'absolute',
    bottom: BottomTabInset + Spacing.three,
    alignSelf: 'center',
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderRadius: Spacing.three,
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
