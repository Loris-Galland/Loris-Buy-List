/*
 * Centralized design tokens for colors, shadows, border radii, and spacing.
 * Import from here instead of hardcoding values across files.
 */

export const COLORS = {
  bg: '#F5F5F7',
  surface: '#FFFFFF',
  primary: '#1C1C1E',
  secondary: '#8E8E93',
  muted: '#C7C7CC',
  border: '#E5E5EA',
  divider: '#F2F2F7',
  success: '#22C55E',
  danger: '#EF4444',
  warning: '#EAB308',
  info: '#0891B2',
  blue: '#3B82F6',
} as const

export const SHADOWS = {
  xs: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 2,
    elevation: 1,
  },
  sm: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  md: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.09,
    shadowRadius: 8,
    elevation: 4,
  },
  lg: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.14,
    shadowRadius: 16,
    elevation: 8,
  },
} as const

export const RADIUS = {
  xs: 6,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  full: 9999,
} as const

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const
