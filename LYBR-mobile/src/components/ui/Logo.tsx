/**
 * LYBR Logo Component
 * PNG logo for use throughout the app
 */

import React from 'react';
import { Image, StyleProp, ImageStyle } from 'react-native';
import { colors } from '../../theme';

interface LogoProps {
  size?: number;
  color?: string;
  style?: StyleProp<ImageStyle>;
}

const logoSource = require('../../../assets/Logo.png');

function getLogoDimensions(size: number) {
  const { width, height } = Image.resolveAssetSource(logoSource);
  const aspectRatio = width && height ? width / height : 1;
  return { width: size * aspectRatio, height: size };
}

export function Logo({ size = 40, color = colors.dark, style }: LogoProps) {
  const { width, height } = getLogoDimensions(size);

  return (
    <Image
      source={logoSource}
      resizeMode="contain"
      style={[
        { width, height, tintColor: color },
        style,
      ]}
    />
  );
}

// Simple mark logo (uses the same PNG at smaller size)
export function LogoMark({ size = 32, color = colors.dark, style }: LogoProps) {
  const { width, height } = getLogoDimensions(size);

  return (
    <Image
      source={logoSource}
      resizeMode="contain"
      style={[
        { width, height, tintColor: color },
        style,
      ]}
    />
  );
}

export default Logo;
