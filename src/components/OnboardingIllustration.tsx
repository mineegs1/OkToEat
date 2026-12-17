import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Line, Path, Rect } from 'react-native-svg';

import { OkiMascot } from '@/components/OkiMascot';
import { useTheme } from '@/theme/ThemeContext';

export type OnboardingSlideVariant = 'scan' | 'family' | 'verdict' | 'label';

interface OnboardingIllustrationProps {
  variant: OnboardingSlideVariant;
  width?: number;
}

export function OnboardingIllustration({
  variant,
  width = 280,
}: OnboardingIllustrationProps) {
  const { colors, isDark } = useTheme();
  const height = Math.round(width * 0.78);

  const blobBg = isDark ? '#1E294B' : '#EBF1FF';
  const cardBg = isDark ? '#161D2B' : '#FFFFFF';
  const lineColor = isDark ? '#475569' : '#CBD5E1';
  const strongBorder = isDark ? '#334155' : '#1E294B';

  const okiSize = Math.round(width * 0.36);

  return (
    <View
      style={[styles.container, { width, height }]}
      importantForAccessibility="no-hide-descendants"
    >
      <Svg width={width} height={height} viewBox="0 0 280 220">
        {/* Sfondo geometrico pulito comune */}
        <Circle cx={140} cy={112} r={92} fill={blobBg} />
        <Circle
          cx={56}
          cy={54}
          r={10}
          fill={colors.primary}
          fillOpacity={0.18}
        />
        <Circle
          cx={232}
          cy={168}
          r={14}
          fill="#0EA5A4"
          fillOpacity={isDark ? 0.28 : 0.2}
        />

        {variant === 'scan' ? (
          <>
            {/* Scatola prodotto con codice a barre */}
            <Rect
              x={132}
              y={52}
              width={92}
              height={120}
              rx={16}
              fill={cardBg}
              stroke={strongBorder}
              strokeWidth={4}
            />
            <Rect x={148} y={68} width={60} height={14} rx={7} fill="#0EA5A4" fillOpacity={0.22} />
            <Rect x={148} y={90} width={44} height={7} rx={3.5} fill={lineColor} />
            {/* Barre del codice a barre */}
            <Rect x={148} y={114} width={4} height={38} rx={1} fill={strongBorder} />
            <Rect x={156} y={114} width={8} height={38} rx={1} fill={strongBorder} />
            <Rect x={168} y={114} width={3} height={38} rx={1} fill={strongBorder} />
            <Rect x={175} y={114} width={6} height={38} rx={1} fill={strongBorder} />
            <Rect x={185} y={114} width={4} height={38} rx={1} fill={strongBorder} />
            <Rect x={193} y={114} width={9} height={38} rx={1} fill={strongBorder} />
            <Rect x={206} y={114} width={4} height={38} rx={1} fill={strongBorder} />
            {/* Angoli mirino + fascio scanner */}
            <Path d="M 122 108 L 122 98 L 132 98" fill="none" stroke={colors.primary} strokeWidth={4.5} strokeLinecap="round" strokeLinejoin="round" />
            <Path d="M 224 98 L 234 98 L 234 108" fill="none" stroke={colors.primary} strokeWidth={4.5} strokeLinecap="round" strokeLinejoin="round" />
            <Path d="M 122 158 L 122 168 L 132 168" fill="none" stroke={colors.primary} strokeWidth={4.5} strokeLinecap="round" strokeLinejoin="round" />
            <Path d="M 234 158 L 234 168 L 224 168" fill="none" stroke={colors.primary} strokeWidth={4.5} strokeLinecap="round" strokeLinejoin="round" />
            <Line
              x1={126}
              y1={133}
              x2={230}
              y2={133}
              stroke="#0EA5A4"
              strokeWidth={4}
              strokeLinecap="round"
            />
          </>
        ) : null}

        {variant === 'family' ? (
          <>
            {/* Tre bolle profilo familiari */}
            <Circle cx={182} cy={66} r={26} fill={cardBg} stroke={strongBorder} strokeWidth={3.5} />
            <Circle cx={182} cy={66} r={18} fill="#3B5BDB" />
            <Circle cx={182} cy={62} r={6} fill="#FFFFFF" />
            <Path d="M 171 76 Q 182 69 193 76" fill="#FFFFFF" />

            <Circle cx={218} cy={118} r={24} fill={cardBg} stroke={strongBorder} strokeWidth={3.5} />
            <Circle cx={218} cy={118} r={16.5} fill="#0EA5A4" />
            <Circle cx={218} cy={114} r={5.5} fill="#FFFFFF" />
            <Path d="M 208 127 Q 218 120 228 127" fill="#FFFFFF" />

            <Circle cx={166} cy={158} r={24} fill={cardBg} stroke={strongBorder} strokeWidth={3.5} />
            <Circle cx={166} cy={158} r={16.5} fill="#D9480F" />
            <Circle cx={166} cy={154} r={5.5} fill="#FFFFFF" />
            <Path d="M 156 167 Q 166 160 176 167" fill="#FFFFFF" />

            {/* Collegamenti tratteggiati leggeri */}
            <Line x1={122} y1={98} x2={156} y2={74} stroke={colors.primary} strokeWidth={3} strokeDasharray="5 5" strokeLinecap="round" />
            <Line x1={134} y1={116} x2={192} y2={118} stroke="#0EA5A4" strokeWidth={3} strokeDasharray="5 5" strokeLinecap="round" />
            <Line x1={122} y1={138} x2={144} y2={152} stroke="#D9480F" strokeWidth={3} strokeDasharray="5 5" strokeLinecap="round" />
          </>
        ) : null}

        {variant === 'verdict' ? (
          <>
            {/* Tre pillole semaforo chiare: icona + riga testo */}
            {/* Rosso */}
            <Rect x={126} y={48} width={118} height={36} rx={18} fill={colors.dangerSoft} stroke={colors.danger} strokeWidth={2.5} />
            <Circle cx={146} cy={66} r={10} fill={colors.danger} />
            <Line x1={142} y1={62} x2={150} y2={70} stroke="#FFFFFF" strokeWidth={2.4} strokeLinecap="round" />
            <Line x1={150} y1={62} x2={142} y2={70} stroke="#FFFFFF" strokeWidth={2.4} strokeLinecap="round" />
            <Rect x={164} y={62} width={60} height={8} rx={4} fill={colors.danger} fillOpacity={0.75} />

            {/* Giallo */}
            <Rect x={136} y={96} width={118} height={36} rx={18} fill={colors.warningSoft} stroke={colors.warning} strokeWidth={2.5} />
            <Circle cx={156} cy={114} r={10} fill={colors.warning} />
            <Line x1={156} y1={108.5} x2={156} y2={114.5} stroke="#FFFFFF" strokeWidth={2.4} strokeLinecap="round" />
            <Circle cx={156} cy={118.5} r={1.6} fill="#FFFFFF" />
            <Rect x={174} y={110} width={58} height={8} rx={4} fill={colors.warning} fillOpacity={0.75} />

            {/* Verde */}
            <Rect x={126} y={144} width={118} height={36} rx={18} fill={colors.safeSoft} stroke={colors.safe} strokeWidth={2.5} />
            <Circle cx={146} cy={162} r={10} fill={colors.safe} />
            <Path d="M 141.5 162 L 144.8 165.3 L 151 159" fill="none" stroke="#FFFFFF" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
            <Rect x={164} y={158} width={62} height={8} rx={4} fill={colors.safe} fillOpacity={0.75} />
          </>
        ) : null}

        {variant === 'label' ? (
          <>
            {/* Etichetta fisica degli ingredienti */}
            <Rect
              x={130}
              y={48}
              width={106}
              height={128}
              rx={14}
              fill={cardBg}
              stroke={strongBorder}
              strokeWidth={4}
            />
            <Rect x={144} y={64} width={58} height={9} rx={4.5} fill={strongBorder} fillOpacity={0.85} />
            <Rect x={144} y={82} width={78} height={6} rx={3} fill={lineColor} />
            <Rect x={144} y={96} width={72} height={6} rx={3} fill={lineColor} />
            <Rect x={144} y={110} width={78} height={6} rx={3} fill={colors.warning} fillOpacity={0.75} />
            <Rect x={144} y={124} width={64} height={6} rx={3} fill={lineColor} />
            <Rect x={144} y={138} width={74} height={6} rx={3} fill={lineColor} />
            {/* Piccolo scudo ambra calmo in basso a destra */}
            <Path
              d="M 222 146 L 239 152 L 239 166 C 239 175, 232 182, 222 186 C 212 182, 205 175, 205 166 L 205 152 Z"
              fill={colors.warning}
              stroke={cardBg}
              strokeWidth={3.5}
              strokeLinejoin="round"
            />
            <Line x1={222} y1={157} x2={222} y2={167} stroke="#FFFFFF" strokeWidth={2.8} strokeLinecap="round" />
            <Circle cx={222} cy={173} r={1.8} fill="#FFFFFF" />
          </>
        ) : null}
      </Svg>

      {/* Oki posizionato come fratello per piena affidabilità su iOS e Android */}
      <View
        style={[
          styles.okiAnchor,
          {
            left: Math.round(width * 0.08),
            top: Math.round(height * 0.28),
          },
        ]}
      >
        <OkiMascot
          size={okiSize}
          mood={
            variant === 'scan'
              ? 'scan'
              : variant === 'family'
                ? 'family'
                : variant === 'verdict'
                  ? 'happy'
                  : 'careful'
          }
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'relative',
    alignSelf: 'center',
    justifyContent: 'center',
    alignItems: 'center',
  },
  okiAnchor: {
    position: 'absolute',
  },
});
