import React, { useRef } from 'react';
import { Pressable, Animated, StyleSheet } from 'react-native';
import { HeartFilled, HeartOutline } from './icons';
import { colors } from '../theme';

interface FavoriteButtonProps {
  isFavorited: boolean;
  onToggle: () => void;
  onLongPress?: () => void;
  size?: number;
}

export default function FavoriteButton({
  isFavorited,
  onToggle,
  onLongPress,
  size = 32,
}: FavoriteButtonProps) {
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const handlePress = () => {
    Animated.sequence([
      Animated.spring(scaleAnim, {
        toValue: 0.85,
        useNativeDriver: true,
        speed: 50,
        bounciness: 10,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        useNativeDriver: true,
        speed: 20,
        bounciness: 15,
      }),
    ]).start();
    onToggle();
  };

  const iconSize = size * 0.5;
  const height = size;
  const paddingH = size * 0.3;

  return (
    <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
      <Pressable
        onPress={handlePress}
        onLongPress={onLongPress}
        hitSlop={8}
        style={[
          styles.button,
          {
            height,
            paddingHorizontal: paddingH,
            borderRadius: 8,
          },
        ]}
      >
        {isFavorited ? (
          <HeartFilled size={iconSize} color={colors.accent} />
        ) : (
          <HeartOutline size={iconSize} color={`${colors.dark}80`} />
        )}
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  button: {
    backgroundColor: 'rgba(255,255,255,0.92)',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.12,
    shadowRadius: 4,
    elevation: 3,
  },
});
