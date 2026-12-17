import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Circle, G, Line, Path, Rect } from 'react-native-svg';

export type OkiMood = 'happy' | 'scan' | 'family' | 'inspect' | 'careful';

interface OkiMascotProps {
  size?: number;
  mood?: OkiMood;
  showBadge?: boolean;
  badgeColor?: string;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}

const NAVY = '#1E294B';
const FEATHER_LIGHT = '#D6E0EC';
const FEATHER_SHADE = '#C2CFE0';
const WHITE = '#FFFFFF';
const BEAK = '#FBBF24';
const TEAL = '#0EA5A4';
const INDIGO = '#3B5BDB';
const AMBER = '#E67700';

export function OkiMascot({
  size = 96,
  mood = 'happy',
  showBadge = false,
  badgeColor = INDIGO,
  style,
  accessibilityLabel,
}: OkiMascotProps) {
  const isDecorative = !accessibilityLabel;

  // Spostamento lieve delle pupille in base all'espressione
  const pupilOffsetX =
    mood === 'inspect' ? 2.5 : mood === 'scan' ? 0 : mood === 'careful' ? 0 : 1.5;
  const pupilOffsetY =
    mood === 'inspect' ? 1.5 : mood === 'scan' ? 1 : mood === 'careful' ? 0 : -0.5;

  return (
    <View
      style={[styles.wrap, { width: size, height: size }, style]}
      accessible={!isDecorative}
      accessibilityRole={isDecorative ? undefined : 'image'}
      accessibilityLabel={accessibilityLabel}
      importantForAccessibility={
        isDecorative ? 'no-hide-descendants' : 'yes'
      }
    >
      <Svg width={size} height={size} viewBox="0 0 120 120">
        {showBadge ? (
          <Rect x={4} y={4} width={112} height={112} rx={30} fill={badgeColor} />
        ) : null}

        <G
          transform={
            showBadge ? 'translate(14, 14) scale(0.77)' : 'translate(0, 0)'
          }
        >
          {/* Ombra di base morbida quando senza badge */}
          {!showBadge ? (
            <Path
              d="M 32 108 Q 60 114 88 108"
              stroke="rgba(30, 41, 75, 0.14)"
              strokeWidth={6}
              strokeLinecap="round"
              fill="none"
            />
          ) : null}

          {/* Testa e ciuffetti geometrici di Oki */}
          <Path
            d="M 60 30 C 74 30, 83 27, 92 19 C 98 17, 100 25, 97 32 C 101 34, 99 39, 95 42 C 104 51, 108 64, 104 78 C 98 96, 81 104, 60 104 C 39 104, 22 96, 16 78 C 12 64, 16 51, 25 42 C 21 39, 19 34, 23 32 C 20 25, 22 17, 28 19 C 37 27, 46 30, 60 30 Z"
            fill={FEATHER_LIGHT}
          />

          {/* Mascherina inferiore chiara */}
          <Path
            d="M 22 70 Q 25 97 60 99 Q 95 97 98 70 Q 85 78 60 76 Q 35 78 22 70 Z"
            fill={WHITE}
          />

          {/* Accento morbido sui ciuffetti */}
          <Path
            d="M 28 24 C 34 30, 42 33, 49 34 C 38 35, 30 33, 25 29 Z"
            fill={FEATHER_SHADE}
          />
          <Path
            d="M 92 24 C 86 30, 78 33, 71 34 C 82 35, 90 33, 95 29 Z"
            fill={FEATHER_SHADE}
          />

          {/* Contorno principale della testa */}
          <Path
            d="M 60 30 C 74 30, 83 27, 92 19 C 98 17, 100 25, 97 32 C 101 34, 99 39, 95 42 C 104 51, 108 64, 104 78 C 98 96, 81 104, 60 104 C 39 104, 22 96, 16 78 C 12 64, 16 51, 25 42 C 21 39, 19 34, 23 32 C 20 25, 22 17, 28 19 C 37 27, 46 30, 60 30 Z"
            fill="none"
            stroke={NAVY}
            strokeWidth={5.5}
            strokeLinejoin="round"
            strokeLinecap="round"
          />

          {/* Manico lente d'ingrandimento per la modalità "inspect" */}
          {mood === 'inspect' ? (
            <Line
              x1={96}
              y1={76}
              x2={112}
              y2={94}
              stroke={NAVY}
              strokeWidth={7.5}
              strokeLinecap="round"
            />
          ) : null}

          {/* Ponte degli occhiali */}
          <Path
            d="M 55 57 Q 60 52.5 65 57"
            fill="none"
            stroke={NAVY}
            strokeWidth={5.2}
            strokeLinecap="round"
          />

          {/* Lente sinistra */}
          <Circle
            cx={38.5}
            cy={61}
            r={17.5}
            fill={WHITE}
            stroke={NAVY}
            strokeWidth={5.2}
          />

          {/* Lente destra */}
          <Circle
            cx={81.5}
            cy={61}
            r={17.5}
            fill={WHITE}
            stroke={mood === 'inspect' ? TEAL : NAVY}
            strokeWidth={5.2}
          />

          {/* Riflesso azzurro sulla lente in modalità "scan" */}
          {mood === 'scan' ? (
            <Line
              x1={27}
              y1={61}
              x2={50}
              y2={61}
              stroke={TEAL}
              strokeWidth={3}
              strokeLinecap="round"
              strokeOpacity={0.65}
            />
          ) : null}

          {/* Pupilla sinistra + riflesso */}
          <Circle
            cx={38.5 + pupilOffsetX}
            cy={61 + pupilOffsetY}
            r={7.5}
            fill={NAVY}
          />
          <Circle
            cx={38.5 + pupilOffsetX + 2.8}
            cy={61 + pupilOffsetY - 2.8}
            r={2.7}
            fill={WHITE}
          />

          {/* Pupilla destra + riflesso */}
          <Circle
            cx={81.5 + pupilOffsetX}
            cy={61 + pupilOffsetY}
            r={7.5}
            fill={NAVY}
          />
          <Circle
            cx={81.5 + pupilOffsetX + 2.8}
            cy={61 + pupilOffsetY - 2.8}
            r={2.7}
            fill={WHITE}
          />

          {/* Sopracciglia calme e serie per "careful" (avvertenza etichetta) */}
          {mood === 'careful' ? (
            <>
              <Line
                x1={26}
                y1={40}
                x2={47}
                y2={42}
                stroke={NAVY}
                strokeWidth={4}
                strokeLinecap="round"
              />
              <Line
                x1={94}
                y1={40}
                x2={73}
                y2={42}
                stroke={NAVY}
                strokeWidth={4}
                strokeLinecap="round"
              />
            </>
          ) : null}

          {/* Becco dorato */}
          <Path
            d="M 60 66 C 65 66, 66 73, 60 79.5 C 54 73, 55 66, 60 66 Z"
            fill={BEAK}
            stroke={NAVY}
            strokeWidth={3.5}
            strokeLinejoin="round"
          />

          {/* Piccoli badge di contesto per family / careful */}
          {mood === 'family' ? (
            <G transform="translate(88, 6)">
              <Circle cx={13} cy={13} r={13} fill={TEAL} stroke={WHITE} strokeWidth={3} />
              <Path
                d="M 13 19 C 13 19, 6.5 14.5, 6.5 10.5 C 6.5 8.2, 8.3 6.8, 10.3 6.8 C 11.7 6.8, 12.6 7.5, 13 8.4 C 13.4 7.5, 14.3 6.8, 15.7 6.8 C 17.7 6.8, 19.5 8.2, 19.5 10.5 C 19.5 14.5, 13 19, 13 19 Z"
                fill={WHITE}
              />
            </G>
          ) : null}

          {mood === 'careful' ? (
            <G transform="translate(88, 6)">
              <Circle cx={13} cy={13} r={13} fill={AMBER} stroke={WHITE} strokeWidth={3} />
              <Line
                x1={13}
                y1={7.5}
                x2={13}
                y2={13.5}
                stroke={WHITE}
                strokeWidth={2.8}
                strokeLinecap="round"
              />
              <Circle cx={13} cy={18} r={1.8} fill={WHITE} />
            </G>
          ) : null}
        </G>
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
