import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AppText as Text } from '@/src/components/AppText';
import { SalesPayoutPill } from '@/src/components/SalesPayoutPill';
import { SoftSurface } from '@/src/components/ui/SoftSurface';
import { useTheme } from '@/src/context/PreferencesContext';
import { formatDisplayDate } from '@/src/utils/date';
import { formatEtb } from '@/src/utils/formatMoney';
import type { SalesGym, SalesPayout } from '@/src/api/sales';

type Mode = 'home' | 'period' | 'all';

function licenseLabel(gym: SalesGym, t: (key: string) => string) {
  if (gym.license_bucket === 'trial') return t('sales.onTrial');
  if (gym.license_bucket === 'due_soon') return t('sales.dueSoon');
  if (gym.license_bucket === 'active') return t('sales.active');
  if (gym.subscription_status === 'suspended') return t('sales.suspended');
  return t('sales.expired');
}

function MoneyRow({
  label,
  amount,
  status,
  muted,
}: {
  label: string;
  amount: string;
  status?: SalesPayout;
  muted?: boolean;
}) {
  const { colors: c } = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8 }}>
      <Text style={{ flex: 1, fontSize: 13, color: c.dim }} numberOfLines={1}>{label}</Text>
      <Text latin style={{ fontSize: 15, fontWeight: '600', color: muted ? c.dim : c.text }}>{amount}</Text>
      {status ? <SalesPayoutPill status={status} /> : null}
    </View>
  );
}

export function SalesGymCard({
  gym,
  mode,
  onPress,
}: {
  gym: SalesGym;
  mode: Mode;
  onPress: () => void;
}) {
  const { t } = useTranslation();
  const { colors: c } = useTheme();
  const place = [gym.owner_name, gym.city].filter(Boolean).join(' · ');
  const license = [gym.plan_name || null, licenseLabel(gym, t), gym.end_date ? t('sales.endsOn', { date: formatDisplayDate(gym.end_date) }) : null]
    .filter(Boolean)
    .join(' · ');

  const paid = mode === 'period'
    ? Number(gym.first_in_period || 0) + Number(gym.later_in_period || 0)
    : Number(gym.first_payment || 0);
  const signup = mode === 'period' ? Number(gym.first_commission_in_period || 0) : Number(gym.first_commission || 0);
  const signupStatus = mode === 'period' ? gym.first_payout_in_period : gym.first_payout_status;
  const renewal = mode === 'period' ? Number(gym.monthly_commission_in_period || 0) : Number(gym.monthly_commission || 0);
  const renewalStatus = mode === 'period' ? gym.later_payout_in_period : gym.later_payout_status;
  const next = gym.next_renewal;

  return (
    <SoftSurface variant="row" onPress={onPress} accessibilityRole="button" accessibilityLabel={gym.name} style={{ padding: 14, marginBottom: 10 }}>
      <Text listRow style={{ fontSize: 16, fontWeight: '600', color: c.text }} numberOfLines={1}>{gym.name}</Text>
      {gym.phone ? (
        <Text latin style={{ marginTop: 3, fontSize: 13, color: c.muted }} numberOfLines={1}>{gym.phone}</Text>
      ) : null}
      {place ? (
        <Text style={{ marginTop: 2, fontSize: 13, color: c.muted }} numberOfLines={1}>{place}</Text>
      ) : null}
      {license ? (
        <Text style={{ marginTop: 2, fontSize: 12, color: c.dim }} numberOfLines={2}>{license}</Text>
      ) : null}
      <MoneyRow label={t('sales.paidToNiku')} amount={formatEtb(paid)} />
      <MoneyRow label={t('sales.signupCut')} amount={formatEtb(signup)} status={signupStatus ?? null} />
      {mode === 'all' ? (
        <MoneyRow
          label={t('sales.nextRenewal')}
          amount={next == null ? '—' : formatEtb(next)}
          muted={next == null}
        />
      ) : (
        <MoneyRow label={t('sales.renewalCut')} amount={formatEtb(renewal)} status={renewalStatus ?? null} />
      )}
    </SoftSurface>
  );
}
