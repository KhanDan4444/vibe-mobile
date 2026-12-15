import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AppText as Text } from '@/src/components/AppText';
import { useTheme } from '@/src/context/PreferencesContext';
import type { SalesPayout } from '@/src/api/sales';

/** Read-only Paid / Pending mark. Sales cannot change it on the phone. */
export function SalesPayoutPill({ status }: { status: SalesPayout }) {
  const { t } = useTranslation();
  const { colors: c } = useTheme();
  if (status !== 'paid' && status !== 'pending') return null;
  const paid = status === 'paid';
  const color = paid ? c.statusActive : c.statusUnpaid;
  return (
    <View style={[styles.pill, { backgroundColor: `${color}18`, borderColor: `${color}33` }]}>
      <View style={[styles.dot, { backgroundColor: color }]} />
      <Text style={[styles.label, { color }]}>
        {t(paid ? 'sales.paid' : 'sales.pending')}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 3,
    gap: 6,
  },
  dot: { width: 6, height: 6, borderRadius: 3 },
  label: { fontSize: 12, fontWeight: '500' },
});
