/**
 * Skeleton Loader Component
 * Provides consistent loading placeholders across the app
 */
import React from 'react';
import { View, StyleSheet, Animated, Easing } from 'react-native';
import { useTheme } from '../context/ThemeContext';

const SkeletonLoader = ({ 
  width = '100%', 
  height = 20, 
  borderRadius = 4,
  style,
  variant = 'default' // 'default', 'circular', 'text', 'card'
}) => {
  const { theme } = useTheme();
  const animatedValue = React.useRef(new Animated.Value(0)).current;

  React.useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(animatedValue, {
          toValue: 1,
          duration: 1000,
          easing: Easing.linear,
          useNativeDriver: true,
        }),
        Animated.timing(animatedValue, {
          toValue: 0,
          duration: 1000,
          easing: Easing.linear,
          useNativeDriver: true,
        }),
      ])
    );
    animation.start();
    return () => animation.stop();
  }, [animatedValue]);

  const opacity = animatedValue.interpolate({
    inputRange: [0, 1],
    outputRange: [0.3, 0.7],
  });

  const getStyles = () => {
    const baseStyle = {
      width: typeof width === 'string' ? width : width,
      height: typeof height === 'string' ? height : height,
      borderRadius,
      backgroundColor: theme.subtleBackground || '#e0e0e0',
    };

    switch (variant) {
      case 'circular':
        return { ...baseStyle, borderRadius: height / 2 };
      case 'text':
        return { ...baseStyle, height: 16, borderRadius: 2 };
      case 'card':
        return { ...baseStyle, borderRadius: 8, padding: 12 };
      default:
        return baseStyle;
    }
  };

  return (
    <Animated.View
      style={[
        getStyles(),
        { opacity },
        style,
      ]}
    />
  );
};

// Pre-built skeleton components for common use cases
export const SkeletonText = ({ lines = 3, style }) => {
  return (
    <View style={[{ gap: 8 }, style]}>
      {Array.from({ length: lines }).map((_, i) => (
        <SkeletonLoader
          key={i}
          variant="text"
          width={i === lines - 1 ? '80%' : '100%'}
          height={16}
        />
      ))}
    </View>
  );
};

export const SkeletonCard = ({ style }) => {
  const { theme } = useTheme();
  return (
    <View style={[
      {
        backgroundColor: theme.cardBackground,
        borderRadius: 12,
        padding: 16,
        marginBottom: 12,
        borderWidth: 1,
        borderColor: theme.inputBorder,
      },
      style,
    ]}>
      <SkeletonLoader variant="circular" width={40} height={40} />
      <View style={{ marginTop: 12, gap: 8 }}>
        <SkeletonLoader width="70%" height={20} />
        <SkeletonLoader width="100%" height={16} />
        <SkeletonLoader width="50%" height={16} />
      </View>
    </View>
  );
};

export const SkeletonMatchCard = ({ style }) => {
  const { theme } = useTheme();
  return (
    <View style={[
      {
        backgroundColor: theme.cardBackground,
        borderRadius: 12,
        padding: 16,
        marginBottom: 12,
        borderWidth: 1,
        borderColor: theme.inputBorder,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
      },
      style,
    ]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
        <SkeletonLoader variant="circular" width={40} height={40} />
        <View style={{ marginLeft: 12, flex: 1 }}>
          <SkeletonLoader width="60%" height={16} />
          <SkeletonLoader width="40%" height={14} style={{ marginTop: 6 }} />
        </View>
      </View>
      <SkeletonLoader width={60} height={30} borderRadius={6} />
    </View>
  );
};

export const SkeletonNewsCard = ({ style }) => {
  const { theme } = useTheme();
  return (
    <View style={[
      {
        backgroundColor: theme.cardBackground,
        borderRadius: 12,
        marginBottom: 16,
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: theme.inputBorder,
      },
      style,
    ]}>
      <SkeletonLoader width="100%" height={200} borderRadius={0} />
      <View style={{ padding: 12 }}>
        <SkeletonLoader width="80%" height={18} />
        <SkeletonLoader width="100%" height={14} style={{ marginTop: 8 }} />
        <SkeletonLoader width="60%" height={14} style={{ marginTop: 6 }} />
      </View>
    </View>
  );
};

export default SkeletonLoader;

