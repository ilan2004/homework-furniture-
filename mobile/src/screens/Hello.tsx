import { useRouter } from 'expo-router';
import { useSession } from '../store.tsx';
import { Initial, Press } from '../ui/base.tsx';

/** The person's own circle, top right of their home page. */
export function MeButton() {
  const { user } = useSession();
  const router = useRouter();
  return <Press accessibilityLabel="Your account" onPress={() => router.navigate('/me')}><Initial name={user.name} /></Press>;
}
