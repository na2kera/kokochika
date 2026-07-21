import { useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { usePermissions } from '@/hooks/use-permissions';

type OnboardingModalProps = {
  visible: boolean;
  onComplete: () => void | Promise<void>;
};

const STEPS = [
  {
    emoji: '📍',
    title: '大切な場所を登録',
    body: '家・駅・お気に入りの店など、近づいたら知りたい場所を地図にピン留めしましょう。',
  },
  {
    emoji: '🔔',
    title: '近づくとお知らせ',
    body: '登録した場所の近くに入ると、通知でそっと教えてくれます。',
  },
  {
    emoji: '🔐',
    title: '許可が必要です',
    body: '接近通知のため、位置情報（常に）と通知の許可をお願いします。いつでも設定から変更できます。',
  },
] as const;

export function OnboardingModal({ visible, onComplete }: OnboardingModalProps) {
  const { requestPermissions } = usePermissions();
  const [step, setStep] = useState(0);
  const current = STEPS[step];
  const isLast = step === STEPS.length - 1;

  const handleNext = async () => {
    if (!isLast) {
      setStep((prev) => prev + 1);
      return;
    }

    await requestPermissions();
    await onComplete();
  };

  const handleSkip = async () => {
    await onComplete();
  };

  return (
    <Modal visible={visible} animationType="fade" presentationStyle="fullScreen">
      <ThemedView style={styles.container}>
        <SafeAreaView style={styles.safeArea}>
          <View style={styles.topBar}>
            <ThemedText type="smallBold" style={styles.brand}>
              kokochika
            </ThemedText>
            {!isLast ? (
              <Pressable onPress={handleSkip} hitSlop={8}>
                <ThemedText type="small" themeColor="textSecondary">
                  スキップ
                </ThemedText>
              </Pressable>
            ) : null}
          </View>

          <View style={styles.content}>
            <ThemedText style={styles.emoji}>{current.emoji}</ThemedText>
            <ThemedText type="subtitle" style={styles.title}>
              {current.title}
            </ThemedText>
            <ThemedText type="default" themeColor="textSecondary" style={styles.body}>
              {current.body}
            </ThemedText>
          </View>

          <View style={styles.footer}>
            <View style={styles.dots}>
              {STEPS.map((item, index) => (
                <View
                  key={item.title}
                  style={[styles.dot, index === step ? styles.dotActive : styles.dotInactive]}
                />
              ))}
            </View>

            <Pressable style={styles.primaryButton} onPress={handleNext}>
              <ThemedText type="smallBold" style={styles.primaryButtonText}>
                {isLast ? '許可してはじめる' : 'つぎへ'}
              </ThemedText>
            </Pressable>
          </View>
        </SafeAreaView>
      </ThemedView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
    paddingHorizontal: Spacing.four,
    paddingBottom: Spacing.four,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: Spacing.two,
  },
  brand: {
    fontSize: 16,
    letterSpacing: 0.3,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    gap: Spacing.three,
    paddingBottom: Spacing.six,
  },
  emoji: {
    fontSize: 64,
    lineHeight: 72,
  },
  title: {
    fontSize: 30,
    lineHeight: 38,
  },
  body: {
    lineHeight: 26,
  },
  footer: {
    gap: Spacing.four,
  },
  dots: {
    flexDirection: 'row',
    gap: Spacing.two,
    justifyContent: 'center',
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  dotActive: {
    backgroundColor: '#208AEF',
    width: 20,
  },
  dotInactive: {
    backgroundColor: '#C7C9CE',
  },
  primaryButton: {
    backgroundColor: '#208AEF',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.three,
    borderRadius: Spacing.three,
  },
  primaryButtonText: {
    color: '#ffffff',
  },
});
