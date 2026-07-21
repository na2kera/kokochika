import * as Haptics from 'expo-haptics';
import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import {
  DEFAULT_CATEGORY,
  getContrastingTextColor,
  PLACE_CATEGORIES,
  RADIUS_PRESETS,
  type PlaceCategory,
} from '@/types/place';

type PlaceFormModalProps = {
  visible: boolean;
  latitude: number;
  longitude: number;
  radius: number;
  onClose: () => void;
  onRadiusChange: (radius: number) => void;
  onCategoryChange: (category: PlaceCategory) => void;
  onSave: (input: {
    name: string;
    radius: number;
    icon: string;
    color: string;
  }) => Promise<void>;
};

export function PlaceFormModal({
  visible,
  latitude,
  longitude,
  radius,
  onClose,
  onRadiusChange,
  onCategoryChange,
  onSave,
}: PlaceFormModalProps) {
  const theme = useTheme();
  const [name, setName] = useState('');
  const [category, setCategory] = useState<PlaceCategory>(DEFAULT_CATEGORY);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const formKey = visible ? `${latitude},${longitude}` : null;
  const [prevFormKey, setPrevFormKey] = useState<string | null>(null);

  if (formKey !== prevFormKey) {
    setPrevFormKey(formKey);

    if (formKey !== null) {
      setName('');
      setCategory(DEFAULT_CATEGORY);
      setError(null);
      setSaving(false);
    }
  }

  const handleSelectCategory = (next: PlaceCategory) => {
    setCategory(next);
    onCategoryChange(next);
    void Haptics.selectionAsync();
  };

  const handleSelectRadius = (next: number) => {
    onRadiusChange(next);
    void Haptics.selectionAsync();
  };

  const handleSave = async () => {
    const trimmedName = name.trim();

    if (!trimmedName) {
      setError('名前を入力してください');
      return;
    }

    setSaving(true);
    setError(null);

    try {
      await onSave({
        name: trimmedName,
        radius,
        icon: category.icon,
        color: category.color,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : '保存に失敗しました');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.overlay}>
        <Pressable style={styles.backdrop} onPress={onClose} />
        <ThemedView type="backgroundElement" style={styles.sheet}>
          <View style={styles.handle} />
          <ThemedText type="subtitle" style={styles.title}>
            地点を登録
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            この場所に近づいたらお知らせします
          </ThemedText>

          <View style={styles.field}>
            <ThemedText type="smallBold">カテゴリ</ThemedText>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.categoryRow}>
              {PLACE_CATEGORIES.map((item) => {
                const selected = item.id === category.id;
                const selectedTextColor = getContrastingTextColor(item.color);
                return (
                  <Pressable
                    key={item.id}
                    onPress={() => handleSelectCategory(item)}
                    style={[
                      styles.categoryChip,
                      {
                        backgroundColor: selected ? item.color : theme.background,
                        borderColor: selected ? item.color : theme.backgroundSelected,
                      },
                    ]}>
                    <ThemedText style={styles.categoryIcon}>{item.icon}</ThemedText>
                    <ThemedText
                      type="smallBold"
                      style={selected ? { color: selectedTextColor } : undefined}
                      themeColor={selected ? undefined : 'textSecondary'}>
                      {item.label}
                    </ThemedText>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>

          <View style={styles.field}>
            <ThemedText type="smallBold">名前</ThemedText>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder={category.placeholder}
              placeholderTextColor={theme.textSecondary}
              style={[styles.input, { color: theme.text, borderColor: theme.backgroundSelected }]}
              autoFocus
            />
          </View>

          <View style={styles.field}>
            <ThemedText type="smallBold">通知する範囲</ThemedText>
            <View style={styles.radiusRow}>
              {RADIUS_PRESETS.map((value) => {
                const selected = value === radius;
                const selectedTextColor = getContrastingTextColor(category.color);
                return (
                  <Pressable
                    key={value}
                    onPress={() => handleSelectRadius(value)}
                    style={[
                      styles.radiusChip,
                      {
                        backgroundColor: selected ? category.color : theme.background,
                        borderColor: selected ? category.color : theme.backgroundSelected,
                      },
                    ]}>
                    <ThemedText
                      type="smallBold"
                      style={selected ? { color: selectedTextColor } : undefined}
                      themeColor={selected ? undefined : 'textSecondary'}>
                      {value >= 1000 ? `${value / 1000}km` : `${value}m`}
                    </ThemedText>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {error ? (
            <ThemedText type="small" style={styles.errorText}>
              {error}
            </ThemedText>
          ) : null}

          <View style={styles.actions}>
            <Pressable
              style={[styles.button, styles.secondaryButton, { borderColor: theme.backgroundSelected }]}
              onPress={onClose}
              disabled={saving}>
              <ThemedText type="smallBold">キャンセル</ThemedText>
            </Pressable>
            <Pressable
              style={[
                styles.button,
                styles.primaryButton,
                { backgroundColor: category.color },
                saving && styles.disabledButton,
              ]}
              onPress={handleSave}
              disabled={saving}>
              <ThemedText
                type="smallBold"
                style={[
                  styles.primaryButtonText,
                  { color: getContrastingTextColor(category.color) },
                ]}>
                {saving ? '保存中...' : `${category.icon} 保存`}
              </ThemedText>
            </Pressable>
          </View>
        </ThemedView>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0, 0, 0, 0.35)',
  },
  sheet: {
    borderTopLeftRadius: Spacing.four,
    borderTopRightRadius: Spacing.four,
    padding: Spacing.four,
    gap: Spacing.three,
  },
  handle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(120, 120, 128, 0.35)',
    marginBottom: Spacing.one,
  },
  title: {
    fontSize: 24,
    lineHeight: 32,
  },
  field: {
    gap: Spacing.one,
  },
  categoryRow: {
    gap: Spacing.two,
    paddingVertical: Spacing.one,
  },
  categoryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderRadius: Spacing.three,
    borderWidth: 1,
  },
  categoryIcon: {
    fontSize: 16,
    lineHeight: 20,
  },
  input: {
    borderWidth: 1,
    borderRadius: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    fontSize: 16,
  },
  radiusRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  radiusChip: {
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderRadius: Spacing.three,
    borderWidth: 1,
  },
  errorText: {
    color: '#d64545',
  },
  actions: {
    flexDirection: 'row',
    gap: Spacing.two,
    marginTop: Spacing.one,
  },
  button: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.three,
    borderRadius: Spacing.three,
  },
  secondaryButton: {
    borderWidth: 1,
  },
  primaryButton: {
    backgroundColor: '#208AEF',
  },
  primaryButtonText: {},
  disabledButton: {
    opacity: 0.6,
  },
});
