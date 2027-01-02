import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Animated, KeyboardAvoidingView, Modal, PanResponder, Platform, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C } from '../theme.ts';
import { IconButton, s, T } from './base.tsx';
import { Notice, Saving } from './Notice.tsx';

const native = Platform.OS !== 'web';

/** A panel from the bottom, near the thumb. Closes by dragging its top down, tapping outside, or the phone's back button. */
export function Sheet({ open, onClose, title, sub, children }: { open: boolean; onClose: () => void; title: string; sub?: string; children: ReactNode }) {
  const { height } = useWindowDimensions();
  const { bottom } = useSafeAreaInsets();
  const [shown, setShown] = useState(open);
  const y = useRef(new Animated.Value(height)).current;
  const close = useRef(onClose);
  close.current = onClose;

  useEffect(() => {
    if (open) {
      setShown(true);
      y.setValue(height);
      Animated.spring(y, { toValue: 0, useNativeDriver: native, speed: 16, bounciness: 3 }).start();
    } else {
      Animated.timing(y, { toValue: height, duration: 180, useNativeDriver: native }).start(() => setShown(false));
    }
    // Turning the phone must not replay the movement.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const [drag] = useState(() =>
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) => g.dy > 6 && g.dy > Math.abs(g.dx),
      onPanResponderMove: (_, g) => y.setValue(Math.max(0, g.dy)),
      onPanResponderRelease: (_, g) => {
        if (g.dy > 110 || g.vy > 0.9) close.current();
        else Animated.spring(y, { toValue: 0, useNativeDriver: native }).start();
      },
      onPanResponderTerminate: () => Animated.spring(y, { toValue: 0, useNativeDriver: native }).start(),
    }),
  );

  if (!shown) return null;
  return (
    <Modal transparent visible animationType="none" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(35,31,32,0.5)', opacity: y.interpolate({ inputRange: [0, height], outputRange: [1, 0] }) }]} />
      <KeyboardAvoidingView style={{ flex: 1, justifyContent: 'flex-end' }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <Pressable accessible={false} style={StyleSheet.absoluteFill} onPress={onClose} />
        <Animated.View style={{ transform: [{ translateY: y }], backgroundColor: C.card, borderTopLeftRadius: 28, borderTopRightRadius: 28, maxHeight: height * 0.88, width: '100%', maxWidth: 640, alignSelf: 'center' }}>
          <View {...drag.panHandlers} style={{ paddingHorizontal: 20, paddingTop: 10, paddingBottom: 8 }}>
            <View style={{ width: 42, height: 5, borderRadius: 3, backgroundColor: C.line, alignSelf: 'center', marginBottom: 10 }} />
            <View style={s.row}>
              <View style={{ flexShrink: 1 }}>
                <T v="title" style={{ fontSize: 24, lineHeight: 30 }}>{title}</T>
                {sub && <T v="small">{sub}</T>}
              </View>
              <IconButton icon="x" label="Close" onPress={onClose} />
            </View>
          </View>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: Math.max(bottom, 16) + 8, gap: 14 }}>
            {children}
          </ScrollView>
        </Animated.View>
      </KeyboardAvoidingView>
      {/* A phone draws this panel above the whole app, so it needs its own messages. */}
      <Saving />
      <Notice fresh />
    </Modal>
  );
}
