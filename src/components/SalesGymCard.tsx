import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AppText as Text } from '@/src/components/AppText';
import { SalesPayoutPill } from '@/src/components/SalesPayoutPill';
import { SoftSurface } from '@/src/components/ui/SoftSurface';
import { usePreferences, useTheme } from '@/src/context/PreferencesContext';
import { formatFriendlyDate } from '@/src/utils/date';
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
  compact = false,
  onPress,
}: {
  gym: SalesGym;
  mode: Mode;
  /** Revenue list: name, place, and this period’s cut. The rest opens on press. */
  compact?: boolean;
  onPress?: () => void;
}) {
  const { t } = useTranslation();
  const { language } = usePreferences();
  const { colors: c } = useTheme();
  const place = [gym.owner_name, gym.city].filter(Boolean).join(' · ');
  const license = [gym.plan_name || null, licenseLabel(gym, t), gym.end_date ? t('sales.endsOn', { date: formatFriendlyDate(gym.end_date, language) }) : null]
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

  const thirdLabel = mode === 'all' ? t('sales.nextRenewal') : t('sales.renewalCut');
  const thirdAmount = mode === 'all' ? (next == null ? '—' : formatEtb(next)) : formatEtb(renewal);
  const cut = mode === 'period'
    ? Number(gym.first_commission_in_period || 0) + Number(gym.monthly_commission_in_period || 0)
    : Number(gym.first_commission || 0) + Number(gym.monthly_commission || 0);

  if (compact) {
    return (
      <SoftSurface
        variant="row"
        onPress={onPress}
        accessibilityRole={onPress ? 'button' : undefined}
        accessibilityLabel={`${gym.name}. ${formatEtb(cut)}. ${place}`}
        style={{ padding: 14, marginBottom: 10 }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text listRow style={{ fontSize: 16, fontWeight: '600', color: c.text }} numberOfLines={1}>{gym.name}</Text>
            {place ? (
              <Text style={{ marginTop: 2, fontSize: 13, color: c.muted }} numberOfLines={1}>{place}</Text>
            ) : null}
          </View>
          <Text
            latin
            style={{ fontSize: 16, fontWeight: '600', color: cut === 0 ? c.dim : c.text }}
            numberOfLines={1}
          >
            {formatEtb(cut)}
          </Text>
          {onPress ? <Ionicons name="chevron-forward" size={16} color={c.dim} /> : null}
        </View>
      </SoftSurface>
    );
  }

  return (
    <SoftSurface
      variant="row"
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${gym.name}. ${t('sales.paidToNiku')} ${formatEtb(paid)}. ${t('sales.signupCut')} ${formatEtb(signup)}. ${thirdLabel} ${thirdAmount}`}
      style={{ padding: 14, marginBottom: 10 }}
    >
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
      <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: c.border, marginTop: 12 }} />
      <MoneyRow label={t('sales.paidToNiku')} amount={formatEtb(paid)} muted={paid === 0} />
      <MoneyRow label={t('sales.signupCut')} amount={formatEtb(signup)} status={signup > 0 ? signupStatus ?? null : null} muted={signup === 0} />
      {mode === 'all' ? (
        <MoneyRow
          label={t('sales.nextRenewal')}
          amount={thirdAmount}
          muted={next == null || next === 0}
        />
      ) : (
        <MoneyRow label={t('sales.renewalCut')} amount={formatEtb(renewal)} status={renewal > 0 ? renewalStatus ?? null : null} muted={renewal === 0} />
      )}
    </SoftSurface>
  );
}
