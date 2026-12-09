import Svg, { Polygon, Line, Circle, Text as SvgText } from 'react-native-svg';
import { View, Dimensions } from 'react-native';
import { Text } from './AppText';
import { useTheme } from '../lib/theme';

const { width: SCREEN_W } = Dimensions.get('window');

const N  = 5;
// ViewBox is wider than tall. The pentagon sits higher to leave room for labels below.
const VBW = 400, VBH = 300;
const CX  = 200, CY = 160;
const R   = 110;   // radar radius (value=10)
const LR  = 140;   // label radius (axis label positions)

const STATS = [
  { key: 'avg_confidence',       axisLabel: 'Conf.',   name: 'Conf.'    },
  { key: 'avg_clarity',          axisLabel: 'Clarity', name: 'Clarity'  },
  { key: 'avg_energy',           axisLabel: 'Energy',  name: 'Energy'   },
  { key: 'avg_specificity',      axisLabel: 'Spec.',   name: 'Specific' },
  { key: 'avg_active_listening', axisLabel: 'Listen',  name: 'Listen'   },
];

const ang  = i  => (2 * Math.PI * i / N) - Math.PI / 2;
const pt   = (i, r) => [CX + r * Math.cos(ang(i)), CY + r * Math.sin(ang(i))];
const pstr = arr => arr.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');

export default function SkillRadar({ sessions }) {
  const { dark, colors: C } = useTheme();

  if (!sessions?.length) return null;

  const recent = sessions.slice(0, 5);

  const avgs = STATS.map(({ key }) => {
    const vals = recent.map(s => s[key]).filter(v => v != null);
    return vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : 0;
  });

  if (avgs.every(v => v === 0)) return null;

  const gridColor  = C.border;
  const labelColor = C.textMuted;
  const accent     = C.accent;

  const dataPoints = avgs.map((v, i) => pt(i, (Math.min(10, Math.max(0, v)) / 10) * R));

  const svgW = SCREEN_W - 40;
  const svgH = svgW * (VBH / VBW);

  return (
    <View>
      <Svg width={svgW} height={svgH} viewBox={`0 0 ${VBW} ${VBH}`}>
        {/* Grid rings */}
        {[2, 4, 6, 8, 10].map(lvl => (
          <Polygon
            key={lvl}
            points={pstr(Array.from({ length: N }, (_, i) => pt(i, (lvl / 10) * R)))}
            fill="none"
            stroke={gridColor}
            strokeWidth={lvl === 10 ? 1.5 : 0.8}
          />
        ))}

        {/* Ring value labels */}
        {[2, 4, 6, 8].map(lvl => (
          <SvgText
            key={lvl}
            x={CX + 4}
            y={CY - (lvl / 10) * R + 4}
            fill={gridColor}
            fontSize={9}
            textAnchor="start"
          >
            {lvl}
          </SvgText>
        ))}

        {/* Axis lines */}
        {STATS.map((_, i) => {
          const [x2, y2] = pt(i, R);
          return <Line key={i} x1={CX} y1={CY} x2={x2} y2={y2} stroke={gridColor} strokeWidth={0.8} />;
        })}

        {/* Data polygon */}
        <Polygon
          points={pstr(dataPoints)}
          fill={accent + '28'}
          stroke={accent}
          strokeWidth={2.5}
          strokeLinejoin="round"
        />

        {/* Data dots */}
        {dataPoints.map(([x, y], i) => (
          <Circle key={i} cx={x} cy={y} r={5} fill={accent} />
        ))}

        {/* Axis labels */}
        {STATS.map(({ axisLabel }, i) => {
          const [lx, ly] = pt(i, LR);
          const anchor   = lx > CX + 10 ? 'start' : lx < CX - 10 ? 'end' : 'middle';
          return (
            <SvgText
              key={i}
              x={lx}
              y={ly}
              fill={labelColor}
              fontSize={13}
              fontWeight="700"
              textAnchor={anchor}
              dy="4"
            >
              {axisLabel}
            </SvgText>
          );
        })}
      </Svg>

      {/* Score strip */}
      <View style={{ flexDirection: 'row', justifyContent: 'space-around', paddingHorizontal: 8, paddingBottom: 18, marginTop: -4 }}>
        {STATS.map(({ name }, i) => (
          <View key={name} style={{ alignItems: 'center', gap: 2 }}>
            <Text style={{ fontSize: 17, fontWeight: '700', color: accent }}>
              {avgs[i] > 0 ? avgs[i].toFixed(1) : '-'}
            </Text>
            <Text style={{ fontSize: 12, fontWeight: '500', color: labelColor }}>
              {name}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}
