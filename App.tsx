import { useEffect, useState } from 'react';
import { ActivityIndicator, AppState, Text, View } from 'react-native';
import { supabase } from './src/services/supabase';
import { Account, Login } from './src/screens/Account';
import QuickCharge from './src/screens/QuickCharge';
import { colors } from './src/theme/colors';

export default function App() {
  const [userId, setUserId] = useState<string | null>();
  useEffect(() => {
    const client = supabase;
    if (!client) return;
    const { data } = client.auth.onAuthStateChange((_event, session) => {
      setUserId(session?.user.id ?? null);
    });
    function refresh(state: string) {
      if (state === 'active') void client!.auth.startAutoRefresh();
      else void client!.auth.stopAutoRefresh();
    }
    refresh(AppState.currentState);
    const listener = AppState.addEventListener('change', refresh);
    return () => {
      data.subscription.unsubscribe();
      listener.remove();
      void client.auth.stopAutoRefresh();
    };
  }, []);

  if (!supabase) return <QuickCharge />;
  if (userId === undefined) return (
    <View style={{flex: 1, justifyContent: 'center', backgroundColor: colors.background}}>
      <ActivityIndicator color={colors.primary} />
      <Text style={{textAlign: 'center', color: colors.text}}>Recuperando sesión…</Text>
    </View>
  );
  return userId ? <Account key={userId} userId={userId} client={supabase} /> : <Login client={supabase} />;
}
