import {usePalette} from '../theme/usePalette';
import {colors as day,darkColors as night,type Palette} from '../theme/colors';
import {Preferences} from '../components/Experience';
import { useEffect, useState, type ReactNode } from 'react';
import {
  Alert, BackHandler, KeyboardAvoidingView, Platform, ScrollView, StatusBar,
  StyleSheet, Text, View,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {Action, Field, Header, MenuRow, Notice} from '../components/Controls';
import type { SupabaseClient } from '@supabase/supabase-js';
import { validateProfile, type Profile } from '../services/profile';

import { ConfirmedPayments, usePaymentAlerts } from '../services/paymentAlerts';
import { PaymentConfirmation } from '../components/PaymentConfirmation';
import QuickCharge from './QuickCharge';
import { shopScreen } from '../services/access';
import { emailRedirectTo } from '../services/supabase';

function Page({ title, children }: { title?: string; children: ReactNode }) {
  const colors=usePalette();
  const s=colors.dark?nightStyles:dayStyles;
  return (
    <SafeAreaView style={s.page}>
      <StatusBar barStyle={colors.dark?"light-content":"dark-content"} backgroundColor={colors.background} />
      <KeyboardAvoidingView style={{flex: 1}} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={s.body}>
          <Text style={s.brand}>Cobrafácil</Text>
          {title && <Header title={title}/>}
          {children}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export function Login({client}: {client: SupabaseClient}) {
  const colors=usePalette();
  const s=colors.dark?nightStyles:dayStyles;
  const [practice, setPractice] = useState(false);
  const [confirmEmail, setConfirmEmail] = useState('');
  const [signup, setSignup] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  async function resend() {
    setBusy(true);
    try {
      const {error} = await client.auth.resend({type: 'signup', email: confirmEmail, options: {emailRedirectTo}});
      if (error) throw error;
      setMessage('Revisa tu correo y abre el enlace más reciente. Después vuelve aquí para entrar.');
    } catch {
      setMessage('No pudimos reenviar el correo. Revisa tu conexión y espera un minuto antes de reintentar.');
    } finally {
      setBusy(false);
    }
  }

  async function submit() {
    const credentials = { email: email.trim(), password };
    if (!credentials.email || !password) return setMessage('Escribe tu correo y contraseña.');
    setBusy(true);
    setMessage('');
    try {
      const {data, error} = signup
        ? await client.auth.signUp({...credentials, options: {emailRedirectTo}})
        : await client.auth.signInWithPassword(credentials);
      if (error) {
        if (error.code === 'email_not_confirmed') {
          setConfirmEmail(credentials.email);
          return setMessage('Confirma tu correo antes de iniciar sesión.');
        }
        if (error.status === 429) return setMessage('Demasiados intentos. Espera un minuto y vuelve a probar.');
        if (!error.status || error.status >= 500) return setMessage('No pudimos conectar. Revisa tu red e intenta de nuevo.');
        if (error.code === 'weak_password') return setMessage('Elige una contraseña más larga y combina letras, números y símbolos.');
        return setMessage(signup ? 'No se pudo crear la cuenta. Revisa tus datos o intenta iniciar sesión.'
          : 'No se pudo iniciar sesión. Revisa tu correo, contraseña y conexión.');
      }
      if (signup && !data.session) {
        setConfirmEmail(credentials.email);
        setSignup(false);
        setPassword('');
        setMessage('Revisa tu correo. Abre el enlace de confirmación y vuelve aquí para iniciar sesión.');
      }
    } catch {
      setMessage('No se pudo conectar con Supabase. Inténtalo de nuevo.');
    } finally {
      setBusy(false);
    }
  }

  if (practice) return <QuickCharge exitPractice={() => setPractice(false)} />;
  return <Page title={signup ? 'Crea tu cuenta' : 'Inicia sesión'}>
    <Text style={s.notice}>{signup?'Usa un correo que puedas confirmar.':'Entra para cobrar o practica sin mover dinero.'}</Text>
    <Field label="Correo electrónico" value={email} onChangeText={setEmail} editable={!busy}
      keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email" />
    <Field label="Contraseña" value={password} onChangeText={setPassword} editable={!busy}
      secret autoComplete={signup ? 'new-password' : 'current-password'} />
    <Notice message={message} kind={message.startsWith("Revisa tu correo") ? "pending" : "error"} />
    {!signup && !!confirmEmail && confirmEmail === email.trim() &&
      <Action secondary title="Reenviar confirmación" disabled={busy} onPress={resend} />}
    <Action title={busy ? 'Espera…' : signup ? 'Crear cuenta' : 'Entrar'} disabled={busy} onPress={submit} />
    <Action secondary title={signup ? 'Ya tengo cuenta' : 'Crear cuenta'} disabled={busy}
      onPress={() => { setSignup(!signup); setPassword(''); setMessage(''); }} />
    {!signup && <Action secondary title="Practicar sin dinero" disabled={busy}
      onPress={() => { setPassword(''); setPractice(true); }} />}
  </Page>;
}

const columns = 'id,nombre,giro,clabe,es_demo';

type AccountProps = {client: SupabaseClient; userId: string};

function ActiveShop({client, userId, shop, onProfile}: AccountProps & {shop: Profile; onProfile: () => void}) {
  const colors=usePalette();
  const s=colors.dark?nightStyles:dayStyles;
  const {confirmed, receipt, dismiss} = usePaymentAlerts(client, userId, shop.id);
  return (
    <ConfirmedPayments.Provider value={confirmed}>
      <QuickCharge shop={shop} onProfile={onProfile} />
      {receipt && dismiss && <PaymentConfirmation key={receipt.id} receipt={receipt} dismiss={dismiss} />}
    </ConfirmedPayments.Provider>
  );
}

export function Account({client, userId}: AccountProps) {
  const colors=usePalette();
  const s=colors.dark?nightStyles:dayStyles;
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [current, setCurrent] = useState<Profile>();
  const [screen, setScreen] = useState<'loading' | 'failed' | 'choose' | 'edit' | 'charge'>('loading');
  const [attempt, setAttempt] = useState(0);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      active = false;
      controller.abort();
      setScreen('failed');
    }, 18000);
    async function load() {
      try {
        const {data, error} = await client.from('comercios').select(columns)
          .eq('propietario_id', userId).order('creado_en').abortSignal(controller.signal);
        if (!active) return;
        if (error) throw error;
        setProfiles(data);
        const next = shopScreen(data);
        setCurrent(next === 'charge' ? data[0] : undefined);
        setScreen(next);
      } catch {
        if (active) setScreen('failed');
      } finally {
        clearTimeout(timer);
      }
    }
    void load();
    return () => { active = false; clearTimeout(timer); controller.abort(); };
  }, [attempt, client, userId]);

  async function logout() {
    setBusy(true);
    try {
      const {error} = await client.auth.signOut({scope: 'local'});
      if (error) throw error;
    } catch {
      setMessage('No se pudo cerrar la sesión. Vuelve a intentarlo.');
    } finally {
      setBusy(false);
    }
  }

  if (screen === 'charge' && current) return (
    <ActiveShop key={current.id} client={client} userId={userId} shop={current} onProfile={() => setScreen('edit')} />
  );
  const switchShop = profiles.length > 1 ? () => { setCurrent(undefined); setMessage(''); setScreen('choose'); } : undefined;
  return <Page title={screen === 'choose' ? 'Elige tu negocio' : screen === 'edit' ? undefined : 'Mi negocio'}>
    {screen === 'loading' && <Text style={s.label}>Cargando perfil…</Text>}
    {screen === 'failed' && <>
      <Notice message="No se pudo consultar tu negocio. Revisa la conexión e inténtalo otra vez." />
      <Action title="Reintentar" disabled={busy} onPress={() => { setScreen('loading'); setAttempt(attempt + 1); }} />
    </>}
    {screen === 'choose' && profiles.slice().sort((a,b)=>Number(a.es_demo)-Number(b.es_demo)).map(profile =>
      <MenuRow key={profile.id} title={profile.es_demo ? 'Cobrafácil · Demo' : profile.nombre} badge={profile.es_demo?'Prueba':undefined} disabled={busy}
        onPress={() => { setCurrent(profile); setScreen('charge'); }} />)}
    {screen === 'edit' && current && <Preferences/>}
    {screen === 'edit' && current?.es_demo && <>
      <Header title="Mi negocio" onBack={()=>setScreen('charge')}/>
      <Text style={s.title}>{current.nombre}</Text>
      <Notice kind="pending" message="Demo de Pey · Los pagos son reales y no se devuelven."/>
      <Action title="Volver a la demo" onPress={() => setScreen('charge')} />
    </>}
    {screen === 'edit' && !current && <Text style={s.notice}>Aún no tienes un negocio. Registra el tuyo para comenzar. Puedes agregar la cuenta bancaria después.</Text>}
    {screen === 'edit' && !current?.es_demo && <ProfileForm logout={logout} switchShop={switchShop} client={client} userId={userId} profile={current}
      busy={busy} setBusy={setBusy} onReload={() => { setScreen('loading'); setAttempt(n => n + 1); }} onDone={profile => {
        setCurrent(profile);
        setProfiles(list => list.some(item => item.id === profile.id)
          ? list.map(item => item.id === profile.id ? profile : item) : [...list, profile]);
        setScreen('charge');
      }} />}
    {switchShop && screen === 'edit' && current?.es_demo &&
      <MenuRow title="Cambiar de negocio" disabled={busy} onPress={switchShop} />}
    <Notice message={message} />
    {screen !== 'loading' && (screen !== 'edit' || current?.es_demo) && <MenuRow title="Cerrar sesión" disabled={busy} onPress={logout} />}
  </Page>;
}

type FormProps = {
  logout: () => void; switchShop?: () => void;
  client: SupabaseClient; userId: string; profile?: Profile; busy: boolean;
  setBusy: (value: boolean) => void; onDone: (profile: Profile) => void; onReload: () => void;
};

function ProfileForm({logout, switchShop, client, userId, profile, busy, setBusy, onDone, onReload}: FormProps) {
  const colors=usePalette();
  const s=colors.dark?nightStyles:dayStyles;
  const [name, setName] = useState(profile?.nombre ?? '');
  const [sector, setSector] = useState(profile?.giro ?? '');
  const [clabe, setClabe] = useState(profile?.clabe ?? '');
  const [message, setMessage] = useState('');

  const [checkSaved, setCheckSaved] = useState(false);

  const dirty = name !== (profile?.nombre ?? '') || sector !== (profile?.giro ?? '') || clabe !== (profile?.clabe ?? '');
  function leave(next: () => void) {
    if (!dirty) return next();
    Alert.alert('¿Descartar los cambios?', 'Los datos sin guardar se perderán.', [
      {text:'Seguir editando',style:'cancel'},
      {text:'Descartar',style:'destructive',onPress:next},
    ]);
  }
  useEffect(()=>{
    const sub = BackHandler.addEventListener('hardwareBackPress',()=>{
      if (busy) return true;
      if (!profile && !dirty) return false;
      leave(()=>profile ? onDone(profile) : BackHandler.exitApp());
      return true;
    });
    return ()=>sub.remove();
  });

  async function save() {
    const problem = validateProfile(name, sector, clabe);
    if (problem) return setMessage(problem);
    setMessage('');
    setBusy(true);
    try {
      const values = {nombre: name.trim(), giro: sector.trim(), clabe: clabe || null};
      const table = client.from('comercios');
      const query = profile
        ? table.update(values).eq('id', profile.id).eq('propietario_id', userId)
        : table.insert(values);
      const {data, error} = await query.select(columns).single();
      if (error) {
        if (error.code?.startsWith('23') || error.code === '42501') {
          return setMessage('No pudimos guardar el negocio. Revisa tus datos y los permisos de tu cuenta.');
        }
        throw error;
      }
      onDone(data);
    } catch {
      setCheckSaved(true);
      setMessage('No pudimos confirmar el guardado. Consulta tus negocios antes de repetir la operación.');
    } finally {
      setBusy(false);
    }
  }

  return <>
    <Header title="Mi negocio" onBack={profile && !busy ? ()=>leave(()=>onDone(profile)) : undefined}/>
    <Text style={s.title}>Datos del negocio</Text>
    <Field label="Nombre del negocio" value={name} onChangeText={setName} editable={!busy} />
    <Field label="Giro comercial" value={sector} onChangeText={setSector} editable={!busy} />
    <View style={s.bank}>
      <Text style={s.title}>Cuenta para recibir pagos</Text>
      <Notice kind="pending" message={clabe ? 'La CLABE necesita activación de Pey' : 'Falta agregar tu CLABE'}/>
      <Field label="CLABE (opcional)" keyboardType="number-pad" secret maxLength={18}
        value={clabe} onChangeText={setClabe} editable={!busy} autoComplete="off" />
      <Text style={s.notice}>Guardar la CLABE no activa CoDi. Confirma el alta de tu cuenta receptora con quien administra Pey.</Text>
    </View>
    <Notice message={message} />
    {checkSaved ? <Action title="Consultar mis negocios" onPress={onReload} /> :
      <Action title={busy ? 'Guardando…' : 'Guardar cambios'} disabled={busy} onPress={save} />}
    <View>
      {switchShop && <MenuRow title="Cambiar de negocio" disabled={busy} onPress={()=>leave(switchShop)}/>}
      <MenuRow title="Cerrar sesión" disabled={busy} onPress={()=>leave(logout)}/>
    </View>
  </>;
}

const makeStyles=(colors:Palette)=>StyleSheet.create({
  page: {flex:1,backgroundColor:colors.background},
  body: {width:'100%',maxWidth:500,alignSelf:'center',paddingHorizontal:20,paddingVertical:24,gap:16,flexGrow:1},
  brand: {fontSize:28,fontWeight:'800',letterSpacing:-0.8,color:colors.primary},
  title: {fontSize:18,fontWeight:'600',color:colors.text},
  label: {fontSize:16,color:colors.text},
  bank: {gap:16,borderTopWidth:1,borderColor:colors.divider,paddingTop:16},
  notice: {fontSize:16,color:colors.secondary},
});

const dayStyles=makeStyles(day);
const nightStyles=makeStyles(night);
