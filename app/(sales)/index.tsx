import { useQuery } from '@tanstack/react-query';
import { useRouter, type Href } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { RefreshControl, ScrollView, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { fetchSalesSummary, type SalesGym } from '@/src/api/sales';
import { useAuth } from '@/src/auth/AuthContext';
import { AppText as Text } from '@/src/components/AppText';
import { EmptyState } from '@/src/components/EmptyState';
import { FilterChip } from '@/src/components/FilterChip';
import { LoadError } from '@/src/components/LoadError';
import { MetricStatCard } from '@/src/components/MetricStatCard';
import { PageSkeleton } from '@/src/components/Skeleton';
import { ResponsiveContent } from '@/src/components/ResponsiveContent';
import { SalesGymCard } from '@/src/components/SalesGymCard';
import { SearchField } from '@/src/components/SearchField';
import { TabScreenFrame } from '@/src/components/TabScreenFrame';
import { useTheme } from '@/src/context/PreferencesContext';
import { useResponsiveLayout } from '@/src/hooks/useResponsiveLayout';
import { formatEtb } from '@/src/utils/formatMoney';
import { pullRefreshing, useQueryScreenLoading } from '@/src/query/useQueryScreenLoading';

type Bucket = 'all' | 'trial' | 'active' | 'due_soon' | 'expired';

export default function SalesDashboard() {
  const { t } = useTranslation();
  const router = useRouter();
  const { token } = useAuth();
  const { colors: c } = useTheme();
  const { statCardLayoutStyle, pagePadding } = useResponsiveLayout();
  const [query, setQuery] = useState('');
  const [bucket, setBucket] = useState<Bucket>('all');
  const [picked, setPicked] = useState(false);

  const summaryQuery = useQuery({
    queryKey: ['sales-summary', 'home'],
    queryFn: () => fetchSalesSummary(token!),
    enabled: Boolean(token),
  });
  const data = summaryQuery.data;
  const loading = useQueryScreenLoading(summaryQuery.isLoading, Boolean(data), summaryQuery.isPending);

  useEffect(() => {
    if (picked || !data || data.counts.dueSoon === 0) return;
    setBucket('due_soon');
    setPicked(true);
  }, [data, picked]);

  const gyms = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return (data?.gyms || []).filter((gym) => {
      if (bucket === 'trial' && gym.license_bucket !== 'trial') return false;
      if (bucket === 'active' && gym.license_bucket !== 'active') return false;
      if (bucket === 'due_soon' && gym.license_bucket !== 'due_soon') return false;
      if (bucket === 'expired' && gym.license_bucket !== 'expired') return false;
      if (!needle) return true;
      return `${gym.name} ${gym.city || ''} ${gym.owner_name || ''}`.toLowerCase().includes(needle);
    });
  }, [data?.gyms, query, bucket]);

  const openGym = (gym: SalesGym) => router.push(`/sales-gym/${gym.id}` as Href);
  const subtitle =
    data?.commissionPercent == null || data?.monthlyCommissionPercent == null
      ? t('sales.homeSubtitleUnset')
      : t('sales.homeSubtitle', {
          signup: Number(data.commissionPercent),
          renewal: Number(data.monthlyCommissionPercent),
        });
  const signupHint = data?.commissionPercent == null
    ? t('sales.rateUnset')
    : t('sales.percentOf', { percent: Number(data.commissionPercent), amount: formatEtb(Number(data.firstPayment || 0)) });
  const renewalHint = data?.monthlyCommissionPercent == null
    ? t('sales.rateUnset')
    : t('sales.percentOf', { percent: Number(data.monthlyCommissionPercent), amount: formatEtb(Number(data.laterPayment || 0)) });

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
            <Text style={{ color: c.muted, fontSize: 14, marginBottom: 14 }}>{subtitle}</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
              <MetricStatCard layoutStyle={statCardLayoutStyle} label={t('sales.gyms')} value={data?.gymCount ?? 0} icon="business-outline" accent={c.accentText} />
              <MetricStatCard layoutStyle={statCardLayoutStyle} label={t('sales.signupCut')} value={formatEtb(Number(data?.firstCommission || 0))} caption={signupHint} icon="cash-outline" accent={c.accentText} />
              <MetricStatCard layoutStyle={statCardLayoutStyle} label={t('sales.renewalCut')} value={formatEtb(Number(data?.monthlyCommission || 0))} caption={renewalHint} icon="repeat-outline" accent={c.accentText} />
              <MetricStatCard
                layoutStyle={statCardLayoutStyle}
                label={t('sales.thisMonth')}
                value={formatEtb(Number(data?.commissionThisMonth || 0))}
                caption={t('sales.monthHint', {
                  signup: formatEtb(Number(data?.firstCommissionThisMonth || 0)),
                  renewal: formatEtb(Number(data?.monthlyCommissionThisMonth || 0)),
                })}
                icon="calendar-outline"
                accent={c.accentText}
              />
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingBottom: 10 }}>
              <FilterChip label={t('sales.all')} count={data?.gyms.length ?? 0} selected={bucket === 'all'} onPress={() => setBucket('all')} />
              <FilterChip label={t('sales.onTrial')} count={data?.counts.trial ?? 0} selected={bucket === 'trial'} onPress={() => setBucket('trial')} />
              <FilterChip label={t('sales.active')} count={data?.counts.active ?? 0} selected={bucket === 'active'} onPress={() => setBucket('active')} />
              <FilterChip label={t('sales.dueSoon')} count={data?.counts.dueSoon ?? 0} selected={bucket === 'due_soon'} onPress={() => setBucket('due_soon')} />
              <FilterChip label={t('sales.expired')} count={data?.counts.expired ?? 0} selected={bucket === 'expired'} onPress={() => setBucket('expired')} />
            </ScrollView>
            <SearchField value={query} onChangeText={setQuery} placeholder={t('sales.search')} style={{ marginBottom: 12 }} />
            {data?.gyms.length === 0 ? (
              <EmptyState icon="business-outline" title={t('sales.noGyms')} body={t('sales.noGymsBody')} actionLabel={t('sales.registerGym')} onAction={() => router.push('/(sales)/register' as Href)} />
            ) : gyms.length === 0 ? (
              <EmptyState
                icon={query.trim() ? 'search-outline' : 'business-outline'}
                tone="quiet"
                title={query.trim() ? t('sales.noMatch') : t('sales.noGroup')}
              />
            ) : (
              gyms.map((gym) => <SalesGymCard key={gym.id} gym={gym} mode="home" onPress={() => openGym(gym)} />)
            )}
          </ResponsiveContent>
        </ScrollView>
      )}
    </TabScreenFrame>
  );
}
