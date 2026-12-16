import { useQuery } from '@tanstack/react-query';
import { useRouter, type Href } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { fetchSalesSummary } from '@/src/api/sales';
import { useAuth } from '@/src/auth/AuthContext';
import { AppText as Text } from '@/src/components/AppText';
import { BottomSheet, SheetOption } from '@/src/components/BottomSheet';
import { DateField } from '@/src/components/DateField';
import { EmptyState } from '@/src/components/EmptyState';
import { FilterChip } from '@/src/components/FilterChip';
import { LoadError } from '@/src/components/LoadError';
import { PageSkeleton } from '@/src/components/Skeleton';
import { ResponsiveContent } from '@/src/components/ResponsiveContent';
import { SalesGymCard } from '@/src/components/SalesGymCard';
import { SalesPeriodHero } from '@/src/components/SalesPeriodHero';
import { SearchField } from '@/src/components/SearchField';
import { TabScreenFrame } from '@/src/components/TabScreenFrame';
import { useTheme } from '@/src/context/PreferencesContext';
import { useResponsiveLayout } from '@/src/hooks/useResponsiveLayout';
import { boundsForCustomRangeFrom, boundsForCustomRangeTo } from '@/src/utils/datePickerBounds';
import { formatEtb } from '@/src/utils/formatMoney';
import { pullRefreshing, useQueryScreenLoading } from '@/src/query/useQueryScreenLoading';

const QUICK_PERIODS = [
  { id: 'this_month', labelKey: 'revenue.periodThisMonth' },
  { id: 'all_time', labelKey: 'sales.allTime' },
  { id: 'today', labelKey: 'revenue.periodToday' },
  { id: 'this_week', labelKey: 'revenue.periodThisWeek' },
] as const;

const MORE_PERIODS = [
  { id: 'last_month', labelKey: 'revenue.periodLastMonth' },
  { id: 'last_30_days', labelKey: 'revenue.periodLast30Days' },
  { id: 'this_year', labelKey: 'revenue.periodThisYear' },
] as const;

type Preset = (typeof QUICK_PERIODS)[number]['id'] | (typeof MORE_PERIODS)[number]['id'];

function isIsoDate(value: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value);
}

export default function SalesRevenue() {
  const { t } = useTranslation();
  const router = useRouter();
  const { token } = useAuth();
  const { colors: c } = useTheme();
  const { pagePadding } = useResponsiveLayout();
  const [preset, setPreset] = useState<Preset>('this_month');
  const [custom, setCustom] = useState(false);
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');
  const [moreOpen, setMoreOpen] = useState(false);
  const [query, setQuery] = useState('');
  const customReady = custom && isIsoDate(customFrom) && isIsoDate(customTo);
  const allTime = !custom && preset === 'all_time';
  const moreActive = custom || MORE_PERIODS.some((period) => period.id === preset);

  const summaryQuery = useQuery({
    queryKey: ['sales-summary', custom ? 'custom' : preset, customFrom, customTo],
    queryFn: () => fetchSalesSummary(token!, custom ? { from: customFrom, to: customTo } : { preset }),
    enabled: Boolean(token) && (!custom || customReady),
  });
  const data = summaryQuery.data;
  const waitingForDates = custom && !customReady;
  const loading = !waitingForDates && useQueryScreenLoading(summaryQuery.isLoading, Boolean(data), summaryQuery.isPending);

  const gyms = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return (data?.gyms || []).filter((gym) => {
      if (!allTime && !(Number(gym.first_in_period) > 0 || Number(gym.later_in_period) > 0)) return false;
      if (!needle) return true;
      return `${gym.name} ${gym.city || ''} ${gym.owner_name || ''}`.toLowerCase().includes(needle);
    });
  }, [allTime, data?.gyms, query]);

  const paid = allTime
    ? Number(data?.firstPayment || 0)
    : Number(data?.periodFirstPayment || 0) + Number(data?.periodLaterPayment || 0);
  const signup = allTime ? Number(data?.firstCommission || 0) : Number(data?.periodFirstCommission || 0);
  const renewalEarned = allTime
    ? Number(data?.monthlyCommission || 0)
    : Number(data?.periodMonthlyCommission || 0);
  const earned = signup + renewalEarned;
  const renewalRate = data?.monthlyCommissionPercent;
  const nextMissing = renewalRate == null;
  const nextRenewal = nextMissing ? null : Number(data?.nextRenewal || 0);
  const periodLabelKey = custom
    ? 'revenue.customRange'
    : [...QUICK_PERIODS, ...MORE_PERIODS].find((period) => period.id === preset)?.labelKey;
  const moreLabelKey = custom
    ? 'revenue.customRange'
    : MORE_PERIODS.some((period) => period.id === preset)
      ? [...MORE_PERIODS].find((period) => period.id === preset)?.labelKey
      : 'revenue.periodMore';
  const fromBounds = boundsForCustomRangeFrom(customTo);
  const toBounds = boundsForCustomRangeTo(customFrom);
  const pickPreset = (next: Preset) => {
    setCustom(false);
    setPreset(next);
  };
  const chipScrollRef = useRef<ScrollView>(null);
  const chipX = useRef<Record<string, number>>({});
  const selectedChip = moreActive ? 'more' : preset;

  useEffect(() => {
    const x = chipX.current[selectedChip];
    if (x == null) return;
    const frame = requestAnimationFrame(() => {
      chipScrollRef.current?.scrollTo({ x: Math.max(0, x - 16), animated: true });
    });
    return () => cancelAnimationFrame(frame);
  }, [selectedChip]);

  const periodChips = (
    <ScrollView
      ref={chipScrollRef}
      horizontal
      nestedScrollEnabled
      showsHorizontalScrollIndicator={false}
      style={[styles.chipScroll, { marginHorizontal: -pagePadding }]}
      contentContainerStyle={[styles.chipRow, { paddingHorizontal: pagePadding }]}
    >
      {QUICK_PERIODS.map((period) => (
        <View
          key={period.id}
          onLayout={(event) => {
            chipX.current[period.id] = event.nativeEvent.layout.x;
          }}
        >
          <FilterChip
            label={t(period.labelKey)}
            selected={!custom && preset === period.id}
            onPress={() => pickPreset(period.id)}
          />
        </View>
      ))}
      <View
        onLayout={(event) => {
          chipX.current.more = event.nativeEvent.layout.x;
        }}
      >
        <FilterChip
          label={t(moreLabelKey || 'revenue.periodMore')}
          selected={moreActive}
          onPress={() => setMoreOpen(true)}
        />
      </View>
    </ScrollView>
  );

  return (
    <TabScreenFrame>
      {loading ? (
        <PageSkeleton />
      ) : summaryQuery.isError ? (
        <LoadError error={summaryQuery.error} onRetry={() => summaryQuery.refetch()} />
      ) : (
        <ScrollView
          contentContainerStyle={{ paddingHorizontal: pagePadding, paddingBottom: 28 }}
          refreshControl={
            <RefreshControl
              refreshing={pullRefreshing(summaryQuery.isRefetching)}
              onRefresh={() => summaryQuery.refetch()}
              tintColor={c.accentText}
            />
          }
        >
          <ResponsiveContent>
            {waitingForDates ? (
              <>
                {periodChips}
                <View style={styles.dates}>
                  <View style={{ width: 132 }}>
                    <DateField value={customFrom} onChange={setCustomFrom} maximumDate={fromBounds.maximumDate} />
                  </View>
                  <Text style={{ fontSize: 14, color: c.muted }}>{t('common.to')}</Text>
                  <View style={{ width: 132 }}>
                    <DateField
                      value={customTo}
                      onChange={setCustomTo}
                      minimumDate={toBounds.minimumDate}
                      maximumDate={toBounds.maximumDate}
                    />
                  </View>
                </View>
                <EmptyState icon="calendar-outline" tone="quiet" title={t('sales.chooseDates')} />
              </>
            ) : (
            <>
            <SalesPeriodHero
              label={t(periodLabelKey || 'sales.thisMonth')}
              total={earned}
              meta={`${t('sales.paidToNiku')} · ${formatEtb(paid)}`}
              metaEmphasis
              columns={[
                { key: 'signup', label: t('sales.signupCut'), amount: signup },
                { key: 'renewal', label: t('sales.renewalCut'), amount: renewalEarned },
              ]}
              footnote={allTime
                ? (nextMissing
                  ? t('sales.nextRenewalNotEarned')
                  : `${t('sales.nextRenewal')} · ${formatEtb(nextRenewal ?? 0)}. ${t('sales.nextRenewalHint', { percent: Number(renewalRate) })}`)
                : undefined}
            />
            {periodChips}
            {custom ? (
              <View style={styles.dates}>
                <View style={{ width: 132 }}>
                  <DateField value={customFrom} onChange={setCustomFrom} maximumDate={fromBounds.maximumDate} />
                </View>
                <Text style={{ fontSize: 14, color: c.muted }}>{t('common.to')}</Text>
                <View style={{ width: 132 }}>
                  <DateField
                    value={customTo}
                    onChange={setCustomTo}
                    minimumDate={toBounds.minimumDate}
                    maximumDate={toBounds.maximumDate}
                  />
                </View>
              </View>
            ) : null}
            <SearchField value={query} onChangeText={setQuery} placeholder={t('sales.search')} style={{ marginBottom: 12 }} />
            {gyms.length === 0 ? (
              <EmptyState
                icon={query.trim() ? 'search-outline' : 'cash-outline'}
                tone="quiet"
                title={query.trim()
                  ? t('sales.noMatch')
                  : allTime
                    ? t('sales.noGyms')
                    : t('sales.revenuePeriodEmpty')}
                body={query.trim() || !allTime ? undefined : t('sales.noGymsBody')}
              />
            ) : (
              gyms.map((gym) => (
                <SalesGymCard
                  key={gym.id}
                  gym={gym}
                  mode={allTime ? 'all' : 'period'}
                  compact
                  onPress={() => router.push({
                    pathname: '/sales-gym/[id]',
                    params: {
                      id: String(gym.id),
                      scope: allTime ? 'all' : 'period',
                      preset: custom ? '' : preset,
                      from: custom ? customFrom : '',
                      to: custom ? customTo : '',
                    },
                  } as Href)}
                />
              ))
            )}
            </>
            )}
          </ResponsiveContent>
        </ScrollView>
      )}
      <BottomSheet visible={moreOpen} title={t('revenue.periodMoreTitle')} onClose={() => setMoreOpen(false)} compact>
        {MORE_PERIODS.map((period) => (
          <SheetOption
            key={period.id}
            label={t(period.labelKey)}
            selected={!custom && preset === period.id}
            onPress={() => {
              pickPreset(period.id);
              setMoreOpen(false);
            }}
          />
        ))}
        <SheetOption
          label={t('revenue.customRange')}
          selected={custom}
          onPress={() => {
            setCustom(true);
            setMoreOpen(false);
          }}
        />
      </BottomSheet>
    </TabScreenFrame>
  );
}

const styles = StyleSheet.create({
  chipScroll: { flexGrow: 0, marginBottom: 14 },
  chipRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dates: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 14 },
});
