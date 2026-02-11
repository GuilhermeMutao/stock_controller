import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';

interface IconProps {
  name: string;
  size?: number;
  color?: string;
}

// Map logical names to Feather glyphs (clean, minimal)
const featherMap: Record<string, keyof typeof Feather.glyphMap> = {
  // Navigation / primary
  'upload': 'upload',
  'cloud-upload': 'upload-cloud',
  'download': 'download',
  'home': 'home',

  // Domain
  'cube': 'box',
  'package': 'package',

  // Content
  'document': 'file',
  'file': 'file',
  'folder': 'folder',

  // Status / feedback
  'check': 'check',
  'checkmark': 'check',
  'check-circle': 'check-circle',
  'close': 'x',
  'x': 'x',
  'warning': 'alert-triangle',
  'error': 'alert-triangle',
  'info': 'info',

  // Time
  'time': 'clock',
  'clock': 'clock',
  'history': 'rotate-ccw',
  'sync': 'refresh-ccw',

  // Actions / controls
  'search': 'search',
  'filter': 'sliders',
  'settings': 'settings',
  'options': 'more-horizontal',
  'menu': 'menu',
  'edit': 'edit',
  'delete': 'trash-2',
  'trash': 'trash-2',
  'refresh': 'refresh-ccw',
  'eye': 'eye',

  // Sorting / arrows
  'arrow-up': 'arrow-up',
  'arrow-down': 'arrow-down',
  'arrow-left': 'arrow-left',
  'arrow-right': 'arrow-right',
  'chevron-up': 'chevron-up',
  'chevron-down': 'chevron-down',
  'chevron-left': 'chevron-left',
  'chevron-right': 'chevron-right',

  // Calendar
  'calendar': 'calendar',
  'date': 'calendar',

  // View
  'view': 'eye',
};

export default function Icon({ name, size = 24, color = '#000' }: IconProps) {
  const glyph = featherMap[name];

  if (glyph) {
    return <Feather name={glyph} size={size} color={color} />;
  }

  // Fallback to a minimal dot if an unknown icon is requested
  return (
    <View style={[styles.container, { width: size, height: size }]}>
      <Text style={[styles.icon, { fontSize: size * 0.8, color }]}>•</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  icon: {
    textAlign: 'center',
  },
});
