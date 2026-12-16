import { useQuery } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, type Href } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useTranslation } from 'react-i18next';
import { fetchSalesSummary, type SalesGym } from '@/src/api/sales';
import { useAuth } from '@/src/auth/AuthContext';
import { AppText as Text } from '@/src/components/AppText';
import { EmptyState } from '@/src/components/EmptyState';
import { LoadError } from '@/src/components/LoadError';
import { MetricStatCard } from '@/src/components/MetricStatCard';
import { PageSkeleton } from '@/src/components/Skeleton';
import { ResponsiveContent } from '@/src/components/ResponsiveContent';
import { SearchField } from '@/src/components/SearchField';
import { TabScreenFrame } from '@/src/components/TabScreenFrame';
import { SoftSurface } from '@/src/components/ui/SoftSurface';
import { usePreferences, useTheme } from '@/src/context/PreferencesContext';
import { useResponsiveLayout } from '@/src/hooks/useResponsiveLayout';
import { pullRefreshing, useQueryScreenLoading } from '@/src/query/useQueryScreenLoading';
import { space } from '@/src/theme/tokens';
import { timings } from '@/src/theme/motion';
import { metricDisplayStyle } from '@/src/theme/typography';
import { formatFriendlyDate } from '@/src/utils/date';
import { formatEtb } from '@/src/utils/formatMoney';

type Bucket = 'all' | 'trial' | 'active' | 'due_soon' | 'expired';

function licenseColor(gym: SalesGym, colors: ReturnType<typeof useTheme>['colors']) {
  if (gym.subscription_status === 'suspended' || gym.license_bucket === 'expired') return colors.statusExpired;
  if (gym.license_bucket === 'due_soon') return colors.statusDueSoon;
  if (gym.license_bucket === 'trial') return colors.accentText;
  if (gym.license_bucket === 'active') return colors.statusActive;
  return colors.statusExpired;
}

function GymRow({ gym, onPress, first }: { gym: SalesGym; onPress: () => void; first?: boolean }) {
  const { t } = useTranslation();
  const { language } = usePreferences();
  const { colors: c } = useTheme();
  const place = [gym.owner_name, gym.city].filter(Boolean).join(' · ');
  const end = gym.end_date ? t('sales.endsOn', { date: formatFriendlyDate(gym.end_date, language) }) : null;
  const label = gym.subscription_status === 'suspended'
    ? t('sales.suspended')
    : gym.license_bucket === 'trial'
      ? t('sales.onTrial')
      : gym.license_bucket === 'due_soon'
        ? t('dashboard.dueSoon')
        : gym.license_bucket === 'active'
          ? t('sales.active')
          : t('sales.expired');
  const color = licenseColor(gym, c);

  return (
    <Pressable
      style={[styles.gymRow, { borderColor: c.border }, first ? { borderTopWidth: 0 } : null]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={[gym.name, gym.phone, place, end, label].filter(Boolean).join('. ')}
    >
      <View style={styles.gymBody}>
        <Text listRow style={[styles.gymNameRow, { color: c.text }]} numberOfLines={1}>{gym.name}</Text>
        {gym.phone ? (
          <Text latin style={[styles.gymMeta, { color: c.dim }]} numberOfLines={1}>{gym.phone}</Text>
        ) : null}
        {place ? (
          <Text style={[styles.gymMeta, { color: c.dim }]} numberOfLines={1}>{place}</Text>
        ) : null}
        {end ? (
          <Text style={[styles.gymMeta, { color: c.dim }]} numberOfLines={1}>{end}</Text>
        ) : null}
      </View>
      <View style={[styles.mark, { backgroundColor: `${color}18`, borderColor: `${color}33` }]}>
        <View style={[styles.markDot, { backgroundColor: color }]} />
        <Text style={[styles.markLabel, { color }]}>{label}</Text>
      </View>
    </Pressable>
  );
}

export default function SalesDashboard() {
  const { t } = useTranslation();
  const router = useRouter();
  const { token, user } = useAuth();
  const { language } = usePreferences();
  const { colors: c } = useTheme();
  const { statCardLayoutStyle, isTablet, pagePadding, width } = useResponsiveLayout();
  const heroMetricSm = width >= 640;
  const [query, setQuery] = useState('');
  const [bucket, setBucket] = useState<Bucket>('all');

  const summaryQuery = useQuery({
    queryKey: ['sales-summary', 'home'],
    queryFn: () => fetchSalesSummary(token!),
    enabled: Boolean(token),
  });
  const data = summaryQuery.data;
  const loading = useQueryScreenLoading(summaryQuery.isLoading, Boolean(data), summaryQuery.isPending);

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
  const displayName = user?.name?.trim() || user?.username || '';
  const subtitle =
    data?.commissionPercent == null || data?.monthlyCommissionPercent == null
      ? t('sales.homeSubtitleUnset')
      : t('sales.homeSubtitle', {
          signup: Number(data.commissionPercent),
          renewal: Number(data.monthlyCommissionPercent),
        });
  const monthCut = Number(data?.commissionThisMonth || 0);
  const monthSignup = Number(data?.firstCommissionThisMonth || 0);
  const monthRenewal = Number(data?.monthlyCommissionThisMonth || 0);
  const monthLine = monthSignup === 0 && monthRenewal === 0
    ? null
    : t('sales.monthHint', { signup: formatEtb(monthSignup), renewal: formatEtb(monthRenewal) });
  const activeCount = data?.counts.active ?? 0;
  const gymCount = data?.gymCount ?? data?.gyms.length ?? 0;
  const activeShare = gymCount > 0 ? Math.min(100, (activeCount / gymCount) * 100) : 0;
  const sectionTitle = bucket === 'trial'
    ? t('sales.onTrial')
    : bucket === 'active'
      ? t('sales.active')
      : bucket === 'due_soon'
        ? t('sales.dueSoon')
        : bucket === 'expired'
          ? t('sales.expired')
          : t('sales.gyms');

  return (
    <TabScreenFrame>
      <ScrollView
        contentContainerStyle={{ paddingBottom: 28 }}
        refreshControl={
          <RefreshControl
            refreshing={pullRefreshing(summaryQuery.isRefetching)}
            onRefresh={() => summaryQuery.refetch()}
            tintColor={c.accentText}
          />
        }
      >
        <ResponsiveContent style={{ paddingHorizontal: pagePadding }}>
          {displayName ? (
            <Text display style={[styles.pageName, { color: c.text }, isTablet && styles.pageNameTablet]}>
              {displayName}
            </Text>
          ) : null}
          {loading ? (
            <PageSkeleton variant="dashboard" padded={false} />
          ) : summaryQuery.isError ? (
            <LoadError error={summaryQuery.error} onRetry={() => summaryQuery.refetch()} />
          ) : (
            <Animated.View entering={FadeIn.duration(timings.fadeMs)}>
              <Text style={[styles.rateLine, { color: c.muted }]}>{subtitle}</Text>
              <SoftSurface
                variant="panel"
                onPress={() => setBucket('active')}
                accessibilityRole="button"
                accessibilityLabel={`${t('sales.activeGyms')}: ${activeCount} / ${gymCount}`}
                style={[styles.hero, bucket === 'active' ? { borderColor: c.statusActive, borderWidth: 1.5 } : null]}
              >
                <View style={styles.heroHeader}>
                  <Text style={[styles.heroLabel, { color: c.muted }]}>{t('sales.activeGyms')}</Text>
                  <Ionicons name="business-outline" size={18} color={c.statusActive} accessibilityElementsHidden importantForAccessibility="no" />
                </View>
                <View style={styles.heroValueRow}>
                  <Text
                    latin
                    display
                    style={[
                      metricDisplayStyle(styles.heroValue),
                      heroMetricSm ? metricDisplayStyle(styles.heroValueLg) : null,
                      { color: c.text },
                    ]}
                  >
                    {activeCount}
                  </Text>
                  <Text
                    latin
                    display
                    style={[
                      metricDisplayStyle({ ...styles.heroSubValue, fontWeight: '500' }),
                      heroMetricSm ? metricDisplayStyle({ ...styles.heroSubValueLg, fontWeight: '500' }) : null,
                      { color: c.muted },
                    ]}
                  >
                    /{gymCount}
                  </Text>
                </View>
                <View style={[styles.track, { backgroundColor: c.border }]}>
                  <View style={[styles.fill, { backgroundColor: c.statusActive, width: `${activeShare}%` }]} />
                </View>
              </SoftSurface>
              <View style={[styles.grid, isTablet && styles.gridTablet]}>
                <MetricStatCard
                  label={t('sales.onTrial')}
                  value={data?.counts.trial ?? 0}
                  accent={c.warm}
                  tone="neutral"
                  icon="time-outline"
                  selected={bucket === 'trial'}
                  layoutStyle={statCardLayoutStyle}
                  onPress={() => setBucket('trial')}
                />
                <MetricStatCard
                  label={t('sales.dueSoon')}
                  value={data?.counts.dueSoon ?? 0}
                  accent={c.statusDueSoon}
                  tone="neutral"
                  icon="warning-outline"
                  selected={bucket === 'due_soon'}
                  layoutStyle={statCardLayoutStyle}
                  onPress={() => setBucket('due_soon')}
                />
                <MetricStatCard
                  label={t('sales.expired')}
                  value={data?.counts.expired ?? 0}
                  accent={c.statusExpired}
                  tone="attention"
                  icon="close-circle-outline"
                  selected={bucket === 'expired'}
                  layoutStyle={statCardLayoutStyle}
                  onPress={() => setBucket('expired')}
                />
                <MetricStatCard
                  label={t('sales.gyms')}
                  value={gymCount}
                  accent={c.accentText}
                  tone="neutral"
                  icon="apps-outline"
                  selected={bucket === 'all'}
                  layoutStyle={statCardLayoutStyle}
                  onPress={() => setBucket('all')}
                />
              </View>
              <SoftSurface
                variant="panel"
                onPress={() => router.navigate('/(sales)/revenue' as Href)}
                accessibilityRole="link"
                accessibilityLabel={t('sales.thisMonth')}
                style={styles.month}
              >
                <View style={styles.heroHeader}>
                  <View style={styles.monthTitleRow}>
                    <Text style={[styles.monthTitle, language === 'am' ? null : styles.monthTitleCaps, { color: c.muted }]}>
                      {t('sales.thisMonth')}
                    </Text>
                    <Text style={[styles.monthChevron, { color: c.muted }]}>›</Text>
                  </View>
                  <Ionicons name="cash-outline" size={18} color={c.muted} accessibilityElementsHidden importantForAccessibility="no" />
                </View>
                <Text
                  latin
                  display
                  style={[metricDisplayStyle(styles.monthValue), { color: monthCut === 0 ? c.dim : c.text }]}
                >
                  {formatEtb(monthCut)}
                </Text>
                {monthLine ? <Text style={[styles.monthLine, { color: c.muted }]}>{monthLine}</Text> : null}
              </SoftSurface>
              {gymCount === 0 ? (
                <EmptyState
                  icon="business-outline"
                  title={t('sales.noGyms')}
                  body={t('sales.noGymsBody')}
                  actionLabel={t('sales.registerGym')}
                  onAction={() => router.push('/(sales)/register' as Href)}
                />
              ) : (
                <>
                  <View style={styles.sectionHeader}>
                    <Text display style={[styles.sectionTitle, { color: c.text }]}>{sectionTitle}</Text>
                  </View>
                  <SearchField value={query} onChangeText={setQuery} placeholder={t('sales.search')} style={{ marginBottom: 12 }} />
                  {gyms.length === 0 ? (
                    <EmptyState
                      icon={query.trim() ? 'search-outline' : 'business-outline'}
                      tone="quiet"
                      title={query.trim() ? t('sales.noMatch') : t('sales.noGroup')}
                    />
                  ) : (
                    <SoftSurface variant="panel" style={styles.list}>
                      {gyms.map((gym, index) => (
                        <GymRow key={gym.id} gym={gym} first={index === 0} onPress={() => openGym(gym)} />
                      ))}
                    </SoftSurface>
                  )}
                </>
              )}
            </Animated.View>
          )}
        </ResponsiveContent>
      </ScrollView>
    </TabScreenFrame>
  );
}

const styles = StyleSheet.create({
  pageName: {
    fontSize: 22,
    fontWeight: '600',
    marginBottom: 4,
    letterSpacing: -0.4,
  },
  pageNameTablet: { fontSize: 28 },
  rateLine: { fontSize: 14, marginBottom: 12 },
  hero: { marginTop: space.sm, padding: space.lg },
  heroHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  heroLabel: { fontSize: 13, fontWeight: '500', letterSpacing: 0.2 },
  heroValueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 12,
  },
  heroValue: { fontSize: 35, letterSpacing: -0.9 },
  heroValueLg: { fontSize: 47, letterSpacing: -1.2 },
  heroSubValue: { fontSize: 20, letterSpacing: -0.5 },
  heroSubValueLg: { fontSize: 24, letterSpacing: -0.6 },
  track: { marginTop: 16, height: 6, borderRadius: 999, overflow: 'hidden' },
  fill: { height: 6, borderRadius: 999 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md, marginTop: space.md },
  gridTablet: { flexWrap: 'nowrap' },
  month: { marginTop: space.md, padding: space.lg },
  monthTitleRow: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 4 },
  monthTitle: { fontSize: 11, fontWeight: '600', letterSpacing: 0.4 },
  monthTitleCaps: { textTransform: 'uppercase' },
  monthChevron: { fontSize: 16, fontWeight: '600', lineHeight: 18 },
  monthValue: { marginTop: 6, fontSize: 30, letterSpacing: -0.8 },
  monthLine: { marginTop: 6, fontSize: 13, fontWeight: '600' },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: space.lg,
    marginBottom: 8,
  },
  sectionTitle: { fontSize: 16, fontWeight: '600', letterSpacing: -0.2 },
  list: { paddingHorizontal: space.lg, paddingVertical: 4 },
  gymRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    paddingVertical: 11,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  gymBody: { flex: 1, minWidth: 0, marginRight: 6 },
  gymNameRow: { fontSize: 14, fontWeight: '600' },
  gymMeta: { marginTop: 2, fontSize: 12, lineHeight: 16 },
  mark: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    marginTop: 1,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 3,
    gap: 6,
  },
  markDot: { width: 6, height: 6, borderRadius: 3 },
  markLabel: { fontSize: 12, fontWeight: '500' },
});
