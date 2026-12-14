import {SafeAreaProvider} from 'react-native-safe-area-context';
import { useEffect, useState } from 'react';
import { ActivityIndicator, AppState, Button, Text, View } from 'react-native';
import { mode, supabase } from './src/services/supabase';
import { Account, Login } from './src/screens/Account';
import QuickCharge from './src/screens/QuickCharge';
import {usePalette} from './src/theme/usePalette';

export default function App() {
  return <SafeAreaProvider><Session /></SafeAreaProvider>;
}

function Session() {
  const colors=usePalette();
  const [userId, setUserId] = useState<string | null>();
  const [retry, setRetry] = useState(0);
  const [stalled, setStalled] = useState(false);
  useEffect(() => {
    const client = supabase;
    if (!client) return;
    const timer = setTimeout(() => setStalled(true), 18000);
    const { data } = client.auth.onAuthStateChange((_event, session) => {
      clearTimeout(timer);
      setStalled(false);
      setUserId(session?.user.id ?? null);
    });
    function refresh(state: string) {
      if (state === 'active') void client!.auth.startAutoRefresh();
      else void client!.auth.stopAutoRefresh();
    }
    refresh(AppState.currentState);
    const listener = AppState.addEventListener('change', refresh);
    return () => {
      clearTimeout(timer);
      data.subscription.unsubscribe();
      listener.remove();
      void client.auth.stopAutoRefresh();
    };
  }, [retry]);

  if (mode === 'invalid') return (
    <View style={{flex: 1, justifyContent: 'center', padding: 24}}>
      <Text accessibilityRole="alert">La configuración de acceso está incompleta o no es válida. Pide al equipo que revise el servidor y vuelva a iniciar la app.</Text>
    </View>
  );
  if (!supabase) return <QuickCharge />;
  if (userId === undefined) return (
    <View style={{flex: 1, justifyContent: 'center', backgroundColor: colors.background}}>
      {stalled ? <>
        <Text accessibilityRole="alert">No pudimos recuperar tu sesión. Revisa tu conexión y vuelve a intentar.</Text>
        <Button title="Reintentar" onPress={() => { setStalled(false); setRetry(n => n + 1); }} />
      </> : <>
        <ActivityIndicator color={colors.primary} />
        <Text style={{textAlign: 'center', color: colors.text}}>Recuperando sesión…</Text>
      </>}
    </View>
  );
  return userId ? <Account key={userId} userId={userId} client={supabase} /> : <Login client={supabase} />;
}
