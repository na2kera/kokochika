import { Alert, FlatList, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { BottomTabInset, Spacing } from '@/constants/theme';
import { usePlaces } from '@/hooks/use-places';
import { MAX_PLACES, type Place } from '@/types/place';

export default function PlacesScreen() {
  const { places, loading, error, removePlace } = usePlaces();

  const handleDelete = (place: Place) => {
    Alert.alert('地点を削除', `「${place.name}」を削除しますか？`, [
      { text: 'キャンセル', style: 'cancel' },
      {
        text: '削除',
        style: 'destructive',
        onPress: async () => {
          try {
            await removePlace(place.id);
          } catch (err) {
            Alert.alert('エラー', err instanceof Error ? err.message : '削除に失敗しました');
          }
        },
      },
    ]);
  };

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <View style={styles.header}>
          <ThemedText type="subtitle" style={styles.title}>
            地点一覧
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
              <ThemedText type="smallBold">登録された地点はありません</ThemedText>
              <ThemedText type="small" themeColor="textSecondary" style={styles.centerText}>
                地図タブで地点をタップして追加してください。
              </ThemedText>
            </ThemedView>
          }
          renderItem={({ item }) => (
            <ThemedView type="backgroundElement" style={styles.card}>
              <View style={styles.cardBody}>
                <ThemedText type="smallBold">{item.name}</ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  半径 {item.radius}m
                </ThemedText>
                <ThemedText type="code">
                  {item.latitude.toFixed(6)}, {item.longitude.toFixed(6)}
                </ThemedText>
              </View>
              <Pressable style={styles.deleteButton} onPress={() => handleDelete(item)}>
                <ThemedText type="smallBold" style={styles.deleteButtonText}>
                  削除
                </ThemedText>
              </Pressable>
            </ThemedView>
          )}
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
  },
  centerText: {
    textAlign: 'center',
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.three,
    borderRadius: Spacing.three,
    gap: Spacing.three,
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
