import React from 'react';
import { View, Text, ViewProps } from 'react-native';

type BadgeVariant = 'default' | 'primary' | 'success' | 'warning' | 'error' | 'info';

interface BadgeProps extends ViewProps {
  variant?: BadgeVariant;
  children: React.ReactNode;
  size?: 'sm' | 'md';
}

const variantStyles: Record<BadgeVariant, { container: string; text: string }> = {
  default: {
    container: 'bg-dark/10',
    text: 'text-dark',
  },
  primary: {
    container: 'bg-primary/15',
    text: 'text-primary',
  },
  success: {
    container: 'bg-success/15',
    text: 'text-success',
  },
  warning: {
    container: 'bg-warning/15',
    text: 'text-warning',
  },
  error: {
    container: 'bg-error/15',
    text: 'text-error',
  },
  info: {
    container: 'bg-info/15',
    text: 'text-info',
  },
};

const sizeStyles = {
  sm: {
    container: 'px-2 py-0.5',
    text: 'text-xs',
  },
  md: {
    container: 'px-3 py-1',
    text: 'text-sm',
  },
};

export function Badge({
  variant = 'default',
  size = 'md',
  children,
  className,
  ...props
}: BadgeProps) {
  const variantStyle = variantStyles[variant];
  const sizeStyle = sizeStyles[size];

  return (
    <View
      className={`
        rounded-full self-start
        ${variantStyle.container}
        ${sizeStyle.container}
        ${className ?? ''}
      `}
      {...props}
    >
      <Text className={`font-sans-medium ${variantStyle.text} ${sizeStyle.text}`}>
        {children}
      </Text>
    </View>
  );
}
