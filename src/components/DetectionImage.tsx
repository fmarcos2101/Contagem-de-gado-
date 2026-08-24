import { useEffect, useState } from 'react';
import {
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
  type GestureResponderEvent,
} from 'react-native';

import { Colors } from '@/constants/theme';
import type { Deteccao } from '@/domain/types';
import { confirmAction } from '@/utils/dialogs';

type Props = {
  uri: string;
  detections: Deteccao[];
  addMode?: boolean;
  editable?: boolean;
  onRemove?: (detection: Deteccao) => void;
  onAdd?: (box: { x: number; y: number; width: number; height: number; confidence: number }) => void;
};

function pressPoint(event: GestureResponderEvent): { x: number; y: number } {
  const native = event.nativeEvent as typeof event.nativeEvent & {
    offsetX?: number;
    offsetY?: number;
  };
  const x = Number.isFinite(native.locationX) ? native.locationX : (native.offsetX ?? 0);
  const y = Number.isFinite(native.locationY) ? native.locationY : (native.offsetY ?? 0);
  return { x, y };
}

export function DetectionImage({
  uri,
  detections,
  addMode = true,
  editable,
  onRemove,
  onAdd,
}: Props) {
  const { width: screenWidth } = useWindowDimensions();
  const viewWidth = Math.max(280, screenWidth - 32);
  const [natural, setNatural] = useState({ width: 1, height: 1 });

  useEffect(() => {
    Image.getSize(
      uri,
      (width, height) => setNatural({ width, height }),
      () => setNatural({ width: 1, height: 1 })
    );
  }, [uri]);

  const viewHeight = viewWidth * (natural.height / natural.width);

  const toImage = (locationX: number, locationY: number) => {
    const size = Math.max(40, Math.min(natural.width, natural.height) * 0.06);
    const x = (locationX / viewWidth) * natural.width - size / 2;
    const y = (locationY / viewHeight) * natural.height - size / 2;
    return {
      x: Math.max(0, x),
      y: Math.max(0, y),
      width: size,
      height: size,
      confidence: 1,
    };
  };

  return (
    <Pressable
      onPress={(event) => {
        if (!editable || !onAdd) return;
        if (!addMode) return;
        const point = pressPoint(event);
        onAdd(toImage(point.x, point.y));
      }}
      style={[styles.canvas, { width: viewWidth, height: viewHeight }]}
    >
      <View style={styles.image} pointerEvents="none">
        <Image source={{ uri }} style={styles.image} resizeMode="cover" />
      </View>
      {detections.map((det) => (
        <Pressable
          key={det.id}
          onPress={(event) => {
            event.stopPropagation?.();
            if (!editable) return;
            confirmAction('Remover detecção', 'Excluir este animal da contagem?', () =>
              onRemove?.(det)
            );
          }}
          style={[
            styles.box,
            {
              left: (det.x / natural.width) * viewWidth,
              top: (det.y / natural.height) * viewHeight,
              width: (det.largura / natural.width) * viewWidth,
              height: (det.altura / natural.height) * viewHeight,
            },
          ]}
        />
      ))}
      <View style={styles.badge} pointerEvents="none">
        <Text style={styles.badgeText}>{detections.length}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  canvas: {
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#111',
  },
  image: {
    ...StyleSheet.absoluteFill,
    width: '100%',
    height: '100%',
  },
  box: {
    position: 'absolute',
    borderWidth: 2,
    borderColor: Colors.accent,
    backgroundColor: 'rgba(212, 160, 23, 0.12)',
  },
  badge: {
    position: 'absolute',
    right: 8,
    top: 8,
    backgroundColor: Colors.primary,
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  badgeText: {
    color: Colors.white,
    fontWeight: '700',
    fontSize: 12,
  },
});
