import { StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { AppText as Text } from '@/src/components/AppText';
import { SoftSurface } from '@/src/components/ui/SoftSurface';
import { usePreferences, useTheme } from '@/src/context/PreferencesContext';
import { appTextStyle, metricDisplayStyle } from '@/src/theme/typography';
import { formatEtb } from '@/src/utils/formatMoney';

function HeroAtmosphere({ isLight }: { isLight: boolean }) {
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Svg width="100%" height="100%" style={StyleSheet.absoluteFill}>
        <Defs>
          {isLight ? (
            <LinearGradient id="salesHeroFill" x1="0%" y1="0%" x2="100%" y2="100%">
              <Stop offset="0%" stopColor="#D8E9E8" stopOpacity="0.95" />
              <Stop offset="48%" stopColor="#F3F8F8" stopOpacity="0.55" />
              <Stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
            </LinearGradient>
          ) : (
            <LinearGradient id="salesHeroFill" x1="0%" y1="0%" x2="90%" y2="100%">
              <Stop offset="0%" stopColor="#1B2C32" stopOpacity="1" />
              <Stop offset="50%" stopColor="#1A1E26" stopOpacity="0.55" />
              <Stop offset="100%" stopColor="#1A1E26" stopOpacity="0" />
            </LinearGradient>
          )}
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill="url(#salesHeroFill)" />
      </Svg>
      <View
        style={[
          StyleSheet.absoluteFillObject,
          {
            borderTopWidth: StyleSheet.hairlineWidth,
            borderTopColor: isLight ? 'rgba(15,118,110,0.18)' : 'rgba(94,234,212,0.16)',
          },
        ]}
      />
    </View>
  );
}

export type SalesHeroColumn = {
  key: string;
  label: string;
  amount: number;
};

/**
 * Sales period total, matching the gym Revenue hero:
 * period name, large total, one meta line, then a hairline row of parts.
 */
export function SalesPeriodHero({
  label,
  total,
  meta,
  metaEmphasis,
  columns,
  footnote,
}: {
  label: string;
  total: number;
  meta?: string;
  /** Revenue uses this for Paid to Niku, the line under the total. */
  metaEmphasis?: boolean;
  columns: SalesHeroColumn[];
  footnote?: string;
}) {
  const { language } = usePreferences();
  const { theme, colors: c } = useTheme();
  const isAm = language === 'am';
  const quiet = total === 0;
  const columnText = columns.map((column) => `${column.label} ${formatEtb(column.amount)}`).join('. ');

  return (
    <SoftSurface
      variant="panel"
      style={styles.hero}
      accessibilityLabel={[`${label}: ${formatEtb(total)}`, meta, columnText, footnote].filter(Boolean).join('. ')}
    >
      <HeroAtmosphere isLight={theme === 'light'} />
      <View style={styles.content}>
        <Text
          style={[
            appTextStyle(language, styles.label),
            { color: c.dim },
            isAm ? null : styles.labelCaps,
          ]}
        >
          {label}
        </Text>
        <Text
          latin
          display
          style={[metricDisplayStyle(styles.total), { color: quiet ? c.dim : c.text }]}
        >
          {formatEtb(total)}
        </Text>
        {meta ? (
          <Text style={[metaEmphasis ? styles.metaEmphasis : styles.meta, { color: metaEmphasis ? c.muted : c.dim }]}>
            {meta}
          </Text>
        ) : null}
        {columns.length > 0 ? (
          <View style={[styles.row, { borderTopColor: c.border }]}>
            {columns.map((column, index) => (
              <View
                key={column.key}
                style={[
                  styles.column,
                  index > 0 ? { borderLeftWidth: StyleSheet.hairlineWidth, borderLeftColor: c.border } : null,
                ]}
              >
                <Text style={[styles.columnLabel, { color: c.muted }]} numberOfLines={2}>
                  {column.label}
                </Text>
                <Text
                  latin
                  display
                  style={[metricDisplayStyle(styles.columnValue), { color: column.amount === 0 ? c.dim : c.text }]}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.8}
                >
                  {formatEtb(column.amount)}
                </Text>
              </View>
            ))}
          </View>
        ) : null}
        {footnote ? <Text style={[styles.footnote, { color: c.dim }]}>{footnote}</Text> : null}
      </View>
    </SoftSurface>
  );
}

const styles = StyleSheet.create({
  hero: {
    paddingVertical: 14,
    paddingHorizontal: 16,
    overflow: 'hidden',
    marginBottom: 12,
  },
  content: { zIndex: 1 },
  label: {
    fontSize: 11,
    fontWeight: '700',
  },
  labelCaps: {
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  total: {
    marginTop: 6,
    fontSize: 32,
    letterSpacing: -1,
  },
  meta: { marginTop: 4, fontSize: 12 },
  metaEmphasis: { marginTop: 6, fontSize: 14, lineHeight: 20 },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  column: {
    flex: 1,
    minWidth: 0,
    alignItems: 'flex-start',
    paddingRight: 10,
  },
  columnLabel: {
    fontSize: 13,
    fontWeight: '500',
    lineHeight: 18,
  },
  columnValue: {
    marginTop: 4,
    fontSize: 16,
    letterSpacing: -0.3,
    maxWidth: '100%',
  },
  footnote: { marginTop: 8, fontSize: 12, lineHeight: 17 },
});
