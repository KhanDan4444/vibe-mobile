import { Redirect, type Href } from 'expo-router';
import { useAuth } from '@/src/auth/AuthContext';
import { hasGymPortalAccess, isSales } from '@/src/utils/roles';

export default function Index() {
  const { user } = useAuth();

  if (!user) {
    return <Redirect href="/login" />;
  }

  if (isSales(user.role)) {
    return <Redirect href={'/(sales)' as Href} />;
  }

  if (!hasGymPortalAccess(user.role)) {
    return <Redirect href="/login" />;
  }

  return <Redirect href="/(tabs)" />;
}
