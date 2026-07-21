import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { DEFAULT_RADIUS } from '@/types/place';

type PlaceFormModalProps = {
  visible: boolean;
  latitude: number;
  longitude: number;
  onClose: () => void;
  onSave: (input: { name: string; radius: number }) => Promise<void>;
};

export function PlaceFormModal({
  visible,
  latitude,
  longitude,
  onClose,
  onSave,
}: PlaceFormModalProps) {
  const theme = useTheme();
  const [name, setName] = useState('');
  const [radius, setRadius] = useState(String(DEFAULT_RADIUS));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // 開くたび（および開いたまま座標が変わったとき）にフォームを初期化する。
  // effect ではなくレンダー中の状態調整で行い、余計な描画パスを避ける。
  const formKey = visible ? `${latitude},${longitude}` : null;
  const [prevFormKey, setPrevFormKey] = useState<string | null>(null);

  if (formKey !== prevFormKey) {
    setPrevFormKey(formKey);

    if (formKey !== null) {
      setName('');
      setRadius(String(DEFAULT_RADIUS));
      setError(null);
      setSaving(false);
    }
  }

  const handleSave = async () => {
    const trimmedName = name.trim();
    const parsedRadius = Number(radius);

    if (!trimmedName) {
      setError('名前を入力してください');
      return;
    }

    if (!Number.isFinite(parsedRadius) || parsedRadius <= 0) {
      setError('半径は1以上の数値で入力してください');
      return;
    }

    setSaving(true);
    setError(null);

    try {
      await onSave({ name: trimmedName, radius: parsedRadius });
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
          <ThemedText type="subtitle" style={styles.title}>
            地点を登録
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            緯度: {latitude.toFixed(6)} / 経度: {longitude.toFixed(6)}
          </ThemedText>

          <View style={styles.field}>
            <ThemedText type="smallBold">名前</ThemedText>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="例: 東京駅"
              placeholderTextColor={theme.textSecondary}
              style={[styles.input, { color: theme.text, borderColor: theme.backgroundSelected }]}
              autoFocus
            />
          </View>

          <View style={styles.field}>
            <ThemedText type="smallBold">半径 (m)</ThemedText>
            <TextInput
              value={radius}
              onChangeText={setRadius}
              keyboardType="number-pad"
              placeholder={String(DEFAULT_RADIUS)}
              placeholderTextColor={theme.textSecondary}
              style={[styles.input, { color: theme.text, borderColor: theme.backgroundSelected }]}
            />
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
              style={[styles.button, styles.primaryButton, saving && styles.disabledButton]}
              onPress={handleSave}
              disabled={saving}>
              <ThemedText type="smallBold" style={styles.primaryButtonText}>
                {saving ? '保存中...' : '保存'}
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
  title: {
    fontSize: 24,
    lineHeight: 32,
  },
  field: {
    gap: Spacing.one,
  },
  input: {
    borderWidth: 1,
    borderRadius: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    fontSize: 16,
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
  primaryButtonText: {
    color: '#ffffff',
  },
  disabledButton: {
    opacity: 0.6,
  },
});
