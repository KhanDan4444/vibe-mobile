import { Pressable, StyleSheet, View } from 'react-native';
import { AppText as Text } from '@/src/components/AppText';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { NotificationsSheet } from '@/src/components/NotificationsSheet';
import { useTheme } from '@/src/context/PreferencesContext';
import { useNotificationInbox } from '@/src/notifications/NotificationInboxContext';
import { initialsFrom } from '@/src/utils/userDisplay';
import { avatarTextProps, badgeTextProps } from '@/src/theme/typography';
import { useAuth } from '@/src/auth/AuthContext';
import { isSales } from '@/src/utils/roles';

/** Bell + profile avatar for the top-right header (matches web). */
export function AppHeaderRight({ leading }: { leading?: React.ReactNode }) {
  const router = useRouter();
  const { user } = useAuth();
  const salesUser = isSales(user?.role);
  const { unread } = useNotificationInbox();
  const { colors: c } = useTheme();
  const [notificationsOpen, setNotificationsOpen] = useState(false);

  return (
    <>
      <View style={styles.row}>
        {leading}
        {salesUser ? null : (
        <Pressable style={styles.bellBtn} onPress={() => setNotificationsOpen(true)}>
          <Ionicons name="notifications-outline" size={24} color={c.muted} />
          {unread > 0 ? (
            <View style={[styles.badge, { backgroundColor: c.errorSolid }]}>
              <Text {...badgeTextProps} style={styles.badgeText}>{unread > 99 ? '99+' : unread}</Text>
            </View>
          ) : null}
        </Pressable>
        )}
        <Pressable style={styles.avatarBtn} onPress={() => router.push('/account')}>
          <View style={[styles.avatar, { backgroundColor: c.accent }]}>
            <Text {...avatarTextProps} style={styles.avatarText}>
              {initialsFrom(user?.name, user?.email, user?.username)}
            </Text>
          </View>
        </Pressable>
      </View>

      <NotificationsSheet visible={notificationsOpen} onClose={() => setNotificationsOpen(false)} />
    </>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', marginRight: 8, gap: 4 },
  avatarBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: '#fff', fontSize: 13, fontWeight: '700' },
  bellBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  badge: {
    position: 'absolute',
    top: 2,
    right: 2,
    minWidth: 18,
    height: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  badgeText: { color: '#fff', fontSize: 9, fontWeight: '800' },
});
