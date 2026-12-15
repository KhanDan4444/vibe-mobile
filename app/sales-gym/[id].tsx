import { useQuery } from '@tanstack/react-query';
import { Redirect, Stack, useLocalSearchParams } from 'expo-router';
import { ScrollView, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { fetchSalesGymPayments } from '@/src/api/sales';
import { useAuth } from '@/src/auth/AuthContext';
import { AppText as Text } from '@/src/components/AppText';
import { EmptyState } from '@/src/components/EmptyState';
import { LoadError } from '@/src/components/LoadError';
import { PageSkeleton } from '@/src/components/Skeleton';
import { SalesPayoutPill } from '@/src/components/SalesPayoutPill';
import { SoftSurface } from '@/src/components/ui/SoftSurface';
import { useTheme } from '@/src/context/PreferencesContext';
import { useResponsiveLayout } from '@/src/hooks/useResponsiveLayout';
import { formatDisplayDate } from '@/src/utils/date';
import { formatEtb } from '@/src/utils/formatMoney';
import { isSales } from '@/src/utils/roles';

export default function SalesGymPayments() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { token, user } = useAuth();
  const { colors: c } = useTheme();
  const { pagePadding } = useResponsiveLayout();
  const gymId = Number(id);

  const historyQuery = useQuery({
    queryKey: ['sales-payments', gymId],
    queryFn: () => fetchSalesGymPayments(token!, gymId),
    enabled: Boolean(token && Number.isInteger(gymId) && gymId > 0),
  });
  const gym = historyQuery.data?.gym;
  const payments = historyQuery.data?.payments ?? [];
  const subtitle = [gym?.owner_name, gym?.city].filter(Boolean).join(' · ');

  if (!user || !isSales(user.role)) return <Redirect href="/login" />;

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Stack.Screen options={{ title: gym?.name || t('sales.paymentHistory') }} />
      {historyQuery.isLoading ? (
        <PageSkeleton />
      ) : historyQuery.isError ? (
        <LoadError error={historyQuery.error} onRetry={() => historyQuery.refetch()} />
      ) : (
        <ScrollView contentContainerStyle={{ padding: pagePadding, paddingBottom: 32 }}>
          <Text style={{ color: c.muted, fontSize: 14 }}>{t('sales.paymentHistoryHelp')}</Text>
          {subtitle ? (
            <Text style={{ color: c.dim, fontSize: 13, marginTop: 4, marginBottom: 14 }}>{subtitle}</Text>
          ) : (
            <View style={{ height: 14 }} />
          )}
          {payments.length === 0 ? (
            <EmptyState icon="receipt-outline" tone="quiet" title={t('sales.noPayments')} />
          ) : (
            payments.map((payment) => (
              <SoftSurface key={payment.id} variant="row" style={{ padding: 14, marginBottom: 10 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text latin style={{ fontSize: 15, fontWeight: '600', color: c.text }}>
                      {formatDisplayDate(payment.date)}
                    </Text>
                    <Text style={{ marginTop: 3, fontSize: 13, color: c.muted }}>
                      {t('sales.paidToNiku')} · {formatEtb(payment.amount)}
                    </Text>
                    <Text style={{ marginTop: 2, fontSize: 13, color: c.dim }}>
                      {t(payment.kind === 'signup' ? 'sales.signupCut' : 'sales.renewalCut')}
                      {payment.percent == null ? '' : ` · ${Number(payment.percent)}%`}
                    </Text>
                  </View>
                  <View style={{ alignItems: 'flex-end', gap: 6 }}>
                    <Text latin style={{ fontSize: 16, fontWeight: '600', color: c.text }}>
                      {formatEtb(payment.cut)}
                    </Text>
                    <SalesPayoutPill status={payment.payout_status} />
                  </View>
                </View>
              </SoftSurface>
            ))
          )}
        </ScrollView>
      )}
    </View>
  );
}
