import { useQuery } from '@tanstack/react-query';
import { Redirect, Stack, useLocalSearchParams } from 'expo-router';
import { ScrollView, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { fetchSalesGymPayments, fetchSalesSummary } from '@/src/api/sales';
import { useAuth } from '@/src/auth/AuthContext';
import { AppText as Text } from '@/src/components/AppText';
import { EmptyState } from '@/src/components/EmptyState';
import { LoadError } from '@/src/components/LoadError';
import { PageSkeleton } from '@/src/components/Skeleton';
import { SalesGymCard } from '@/src/components/SalesGymCard';
import { SalesPayoutPill } from '@/src/components/SalesPayoutPill';
import { SoftSurface } from '@/src/components/ui/SoftSurface';
import { useTheme } from '@/src/context/PreferencesContext';
import { useResponsiveLayout } from '@/src/hooks/useResponsiveLayout';
import { formatDisplayDate } from '@/src/utils/date';
import { formatEtb } from '@/src/utils/formatMoney';
import { isSales } from '@/src/utils/roles';

function one(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] || '' : value || '';
}

function isIsoDate(value: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value);
}

export default function SalesGymPayments() {
  const { t } = useTranslation();
  const params = useLocalSearchParams<{ id: string; scope?: string; preset?: string; from?: string; to?: string }>();
  const { token, user } = useAuth();
  const { colors: c } = useTheme();
  const { pagePadding } = useResponsiveLayout();
  const gymId = Number(one(params.id));
  const scope = one(params.scope);
  const preset = one(params.preset);
  const from = one(params.from);
  const to = one(params.to);
  const custom = scope === 'period' && isIsoDate(from) && isIsoDate(to);
  const mode = scope === 'period' ? 'period' : scope === 'all' ? 'all' : 'home';
  const summaryQueryKey = custom
    ? ['sales-summary', 'custom', from, to]
    : ['sales-summary', mode === 'period' && preset ? preset : 'all_time', '', ''] as const;
  const summaryArgs = custom
    ? { from, to }
    : { preset: mode === 'period' && preset ? preset : 'all_time' };

  const summaryQuery = useQuery({
    queryKey: summaryQueryKey,
    queryFn: () => fetchSalesSummary(token!, summaryArgs),
    enabled: Boolean(token && Number.isInteger(gymId) && gymId > 0),
  });
  const historyQuery = useQuery({
    queryKey: ['sales-payments', gymId],
    queryFn: () => fetchSalesGymPayments(token!, gymId),
    enabled: Boolean(token && Number.isInteger(gymId) && gymId > 0),
  });
  const gym = summaryQuery.data?.gyms.find((row) => row.id === gymId) ?? null;
  const historyGym = historyQuery.data?.gym;
  const payments = historyQuery.data?.payments ?? [];

  if (!user || !isSales(user.role)) return <Redirect href="/login" />;

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Stack.Screen options={{ title: gym?.name || historyGym?.name || t('sales.paymentHistory') }} />
      {(summaryQuery.isLoading && !summaryQuery.data) || (historyQuery.isLoading && !historyQuery.data) ? (
        <PageSkeleton />
      ) : summaryQuery.isError || historyQuery.isError ? (
        <LoadError
          error={summaryQuery.error || historyQuery.error}
          onRetry={() => {
            void summaryQuery.refetch();
            void historyQuery.refetch();
          }}
        />
      ) : (
        <ScrollView contentContainerStyle={{ padding: pagePadding, paddingBottom: 32 }}>
          {gym ? <SalesGymCard gym={gym} mode={mode} /> : null}
          <Text style={{ color: c.muted, fontSize: 14, marginTop: 6 }}>{t('sales.paymentHistory')}</Text>
          <Text style={{ color: c.dim, fontSize: 13, marginTop: 4, marginBottom: 14 }}>{t('sales.paymentHistoryHelp')}</Text>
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
