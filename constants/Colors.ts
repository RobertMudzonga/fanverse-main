/**
 * Below are the colors that are used in the app. The colors are defined in the light and dark mode.
 * There are many other ways to style your app. For example, [Nativewind](https://www.nativewind.dev/), [Tamagui](https://tamagui.dev/), [unistyles](https://reactnativeunistyles.vercel.app), etc.
 */

const tintColorLight = '#0a7ea4';
const tintColorDark = '#fff';

export const Colors = {
  light: {
    text: '#11181C',
    background: '#fff',
    tint: tintColorLight,
    icon: '#687076',
    tabIconDefault: '#687076',
    tabIconSelected: tintColorLight,
    primary: '#0a7ea4', // Added primary color
    cardBackground: '#f8f9fa', // Added card background color
    border: '#e0e0e0', // Added border color
    chipBackground: '#e8f5fe', // Added chip background color
    textPrimary: '#11181C', // Added text primary color
    textSecondary: '#687076', // Added text secondary color
    textOnPrimary: '#ffffff', // Added text on primary color
  },
  dark: {
    text: '#ECEDEE',
    background: '#151718',
    tint: tintColorDark,
    icon: '#9BA1A6',
    tabIconDefault: '#9BA1A6',
    tabIconSelected: tintColorDark,
    primary: '#1e90ff', // Added primary color
    cardBackground: '#1c1c1e', // Added card background color
    border: '#2c2c2e', // Added border color
    chipBackground: '#2a2a2d', // Added chip background color
    textPrimary: '#ECEDEE', // Added text primary color
    textSecondary: '#9BA1A6', // Added text secondary color
    textOnPrimary: '#000000', // Added text on primary color
  },
};
