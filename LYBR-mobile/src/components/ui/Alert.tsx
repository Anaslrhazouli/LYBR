import React from 'react';
import { View, Text, ViewProps, StyleSheet, ViewStyle } from 'react-native';
import { colors } from '../../theme';

type AlertVariant = 'success' | 'error' | 'warning' | 'info';

interface AlertProps extends ViewProps {
  variant: AlertVariant;
  title?: string;
  message: string;
}

const variantColors: Record<AlertVariant, { bg: string; border: string; text: string }> = {
  success: {
    bg: 'rgba(34, 197, 94, 0.1)',
    border: 'rgba(34, 197, 94, 0.3)',
    text: '#22C55E',
  },
  error: {
    bg: 'rgba(239, 68, 68, 0.1)',
    border: 'rgba(239, 68, 68, 0.3)',
    text: colors.error,
  },
  warning: {
    bg: 'rgba(245, 158, 11, 0.1)',
    border: 'rgba(245, 158, 11, 0.3)',
    text: '#F59E0B',
  },
  info: {
    bg: 'rgba(59, 130, 246, 0.1)',
    border: 'rgba(59, 130, 246, 0.3)',
    text: '#3B82F6',
  },
};

export function Alert({ variant, title, message, style, ...props }: AlertProps) {
  const variantStyle = variantColors[variant];

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: variantStyle.bg,
          borderColor: variantStyle.border,
        },
        style,
      ]}
      {...props}
    >
      {title && (
        <Text style={[styles.title, { color: variantStyle.text }]}>
          {title}
        </Text>
      )}
      <Text style={[styles.message, { color: variantStyle.text }]}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
  },
  title: {
    fontFamily: 'Satoshi-Bold',
    fontSize: 16,
    marginBottom: 4,
  },
  message: {
    fontFamily: 'Satoshi-Regular',
    fontSize: 14,
  },
});
