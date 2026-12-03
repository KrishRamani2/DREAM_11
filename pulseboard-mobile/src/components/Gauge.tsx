import { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import Svg, { Line, Path } from 'react-native-svg';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { BAND } from '../lib/bands';
import type { Band } from '../lib/pressure';
import { C, R, numeric } from '../theme';

const AnimatedPath = Animated.createAnimatedComponent(Path);

type IconName = React.ComponentProps<typeof MaterialCommunityIcons>['name'];

const RADIUS = 90;
const CX = 120;
const CY = 118;
const SWEEP = 300; // degrees of arc, gap at the bottom
const ARC_LENGTH = 2 * Math.PI * RADIUS * (SWEEP / 360);
const ARC = 'M75 195.94 A90 90 0 1 1 165 195.94';
const VIEW_W = 240;
const VIEW_H = 218;

const ICON: Record<Band, IconName> = {
  cool: 'snowflake',
  steady: 'weather-windy',
  tight: 'alert-outline',
  hot: 'fire',
  critical: 'flash-alert',
};

const TICKS = [-120, -90, -60, -30, 0, 30, 60, 90, 120];

export default function Gauge({
  width,
  value,
  band,
  size: maxSize = 250,
}: {
  width: number;
  value: number;
  band: Band;
  size?: number;
}) {
  const meta = BAND[band];
  const size = Math.min(maxSize, width);
  const height = (size * VIEW_H) / VIEW_W;
  const anim = useRef(new Animated.Value(value)).current;
  const filled = band === 'hot' || band === 'critical';

  useEffect(() => {
    Animated.timing(anim, {
      toValue: value,
      duration: 620,
      useNativeDriver: false,
    }).start();
  }, [anim, value]);

  const dashOffset = anim.interpolate({
    inputRange: [0, 100],
    outputRange: [ARC_LENGTH, 0],
  });

  return (
    <View style={{ width: size, height }}>
      <Svg width={size} height={height} viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}>
        <Path
          d={ARC}
          fill="none"
          stroke={C.hair}
          strokeWidth={15}
          strokeLinecap="round"
        />
        <AnimatedPath
          d={ARC}
          fill="none"
          stroke={C.ink}
          strokeWidth={15}
          strokeLinecap="round"
          strokeDasharray={ARC_LENGTH}
          strokeDashoffset={dashOffset as unknown as number}
        />
        {TICKS.map((deg) => {
          const rad = (deg * Math.PI) / 180;
          const outer = deg === 0 ? 113 : 107;
          return (
            <Line
              key={deg}
              x1={CX + Math.sin(rad) * 100}
              y1={CY - Math.cos(rad) * 100}
              x2={CX + Math.sin(rad) * outer}
              y2={CY - Math.cos(rad) * outer}
              stroke={C.ink}
              strokeWidth={deg === 0 ? 2.6 : 1.8}
              strokeLinecap="round"
            />
          );
        })}
      </Svg>

      <View style={styles.overlay} pointerEvents="none">
        <Text
          style={[
            styles.value,
            numeric,
            { fontSize: size * 0.31, lineHeight: size * 0.31 * 1.04 },
          ]}
        >
          {value}
        </Text>
        <Text style={styles.caption}>PRESSURE / 100</Text>

        <View style={[styles.pill, filled && styles.pillOn]}>
          <MaterialCommunityIcons
            name={ICON[band]}
            size={12}
            color={filled ? C.white : C.ink}
          />
          <Text style={[styles.pillText, filled && { color: C.white }]}>
            {meta.label.toUpperCase()}
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    paddingBottom: 6,
  },
  value: { fontWeight: '900', letterSpacing: -3, color: C.ink },
  caption: {
    marginTop: 2,
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1.9,
    color: C.ink,
  },
  pill: {
    marginTop: 7,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderWidth: 1.2,
    borderColor: C.line,
    borderRadius: R.pill,
    paddingHorizontal: 11,
    paddingVertical: 5,
    backgroundColor: C.white,
  },
  pillOn: { backgroundColor: C.ink },
  pillText: { fontSize: 9.5, fontWeight: '800', letterSpacing: 1.2, color: C.ink },
});
