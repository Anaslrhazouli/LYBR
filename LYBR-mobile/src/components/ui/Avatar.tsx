import React from 'react';
import { View, Text, Image } from 'react-native';
import { colors } from '../../theme';

interface AvatarProps {
  src?: string | null;
  name?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
}

const sizeStyles = {
  sm: { container: 'w-8 h-8', text: 'text-xs' },
  md: { container: 'w-10 h-10', text: 'text-sm' },
  lg: { container: 'w-14 h-14', text: 'text-base' },
  xl: { container: 'w-20 h-20', text: 'text-xl' },
};

const sizePx = {
  sm: 32,
  md: 40,
  lg: 56,
  xl: 80,
};

function getInitials(name: string): string {
  return name
    .split(' ')
    .map((part) => part[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

export function Avatar({ src, name = '', size = 'md' }: AvatarProps) {
  const style = sizeStyles[size];
  const dimension = sizePx[size];

  if (src) {
    return (
      <Image
        source={{ uri: src }}
        className={`${style.container} rounded-full bg-light`}
        style={{ width: dimension, height: dimension }}
      />
    );
  }

  return (
    <View
      className={`${style.container} rounded-full bg-primary/15 items-center justify-center`}
      style={{ width: dimension, height: dimension }}
    >
      <Text className={`${style.text} font-sans-bold text-primary`}>
        {getInitials(name)}
      </Text>
    </View>
  );
}
