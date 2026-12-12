import { useEffect, useState, type ReactNode } from 'react';
import {
  KeyboardAvoidingView, Platform, Pressable, SafeAreaView, ScrollView, StatusBar,
  StyleSheet, Text, TextInput, type TextInputProps, View,
} from 'react-native';
import type { SupabaseClient } from '@supabase/supabase-js';
import { validateProfile, type Profile } from '../services/profile';
import { colors } from '../theme/colors';
import { ConfirmedPayments, usePaymentAlerts } from '../services/paymentAlerts';
import { PaymentConfirmation } from '../components/PaymentConfirmation';
import QuickCharge from './QuickCharge';

function Page({ title, children }: { title: string; children: ReactNode }) {
  return (
    <SafeAreaView style={s.page}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.background} />
      <KeyboardAvoidingView style={{flex: 1}} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={s.body}>
          <Text style={s.brand}>CobraFácil</Text>
          <Text accessibilityRole="header" style={s.title}>{title}</Text>
          {children}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function Field({ label, ...props }: TextInputProps & { label: string }) {
  return <View>
    <Text style={s.label}>{label}</Text>
    <TextInput style={s.input} accessibilityLabel={label} {...props} />
  </View>;
}

type ActionProps = { title: string; onPress: () => void; disabled?: boolean; secondary?: boolean };

function Action({ title, onPress, disabled, secondary }: ActionProps) {
  return <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress}
    style={({ pressed }) => [s.button, secondary && s.outline, (pressed || disabled) && s.active]}>
    <Text style={[s.buttonText, secondary && s.secondary]}>{title}</Text>
  </Pressable>;
}

function Notice({ message }: {message: string}) {
  return message ? <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={s.notice}>{message}</Text> : null;
}

export function Login({client}: {client: SupabaseClient}) {
  const [signup, setSignup] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  async function submit() {
    const credentials = { email: email.trim(), password };
    if (!credentials.email || !password) return setMessage('Escribe tu correo y contraseña.');
    setBusy(true);
    setMessage('');
    try {
      const {data, error} = signup
        ? await client.auth.signUp(credentials)
        : await client.auth.signInWithPassword(credentials);
      if (error) {
        if (error.code === 'email_not_confirmed') return setMessage('Confirma tu correo antes de iniciar sesión.');
        if (error.code === 'weak_password') return setMessage('Elige una contraseña más larga y combina letras, números y símbolos.');
        return setMessage(signup ? 'No se pudo crear la cuenta. Revisa tus datos o intenta iniciar sesión.'
          : 'No se pudo iniciar sesión. Revisa tu correo, contraseña y conexión.');
      }
      if (signup && !data.session) {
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

  return <Page title={signup ? 'Crea tu cuenta' : 'Inicia sesión'}>
    <Field label="Correo electrónico" value={email} onChangeText={setEmail} editable={!busy}
      keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email" />
    <Field label="Contraseña" value={password} onChangeText={setPassword} editable={!busy}
      secureTextEntry autoComplete={signup ? 'new-password' : 'current-password'} />
    <Notice message={message} />
    <Action title={busy ? 'Espera…' : signup ? 'Crear cuenta' : 'Entrar'} disabled={busy} onPress={submit} />
    <Action secondary title={signup ? 'Ya tengo cuenta' : 'Crear una cuenta'} disabled={busy}
      onPress={() => { setSignup(!signup); setPassword(''); setMessage(''); }} />
  </Page>;
}

const columns = 'id,nombre,giro,clabe,es_demo';

export function Account({client, userId}: {client: SupabaseClient; userId: string}) {
  const {confirmed, receipt, dismiss} = usePaymentAlerts(client, userId);
  return (
    <ConfirmedPayments.Provider value={confirmed}>
      <BusinessScreens client={client} userId={userId} />
      {receipt && dismiss && <PaymentConfirmation receipt={receipt} dismiss={dismiss} />}
    </ConfirmedPayments.Provider>
  );
}

function BusinessScreens({client, userId}: {client: SupabaseClient; userId: string}) {
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [current, setCurrent] = useState<Profile>();
  const [screen, setScreen] = useState<'loading' | 'failed' | 'choose' | 'edit' | 'charge'>('loading');
  const [attempt, setAttempt] = useState(0);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const {data, error} = await client.from('comercios').select(columns)
          .eq('propietario_id', userId).order('creado_en');
        if (!active) return;
        if (error) throw error;
        setProfiles(data);
        setCurrent(data[0]);
        setScreen(data.length > 1 ? 'choose' : data.length ? 'charge' : 'edit');
      } catch {
        if (active) setScreen('failed');
      }
    }
    void load();
    return () => { active = false; };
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
    <QuickCharge key={current.id} shop={current} onProfile={() => setScreen('edit')} />
  );
  return <Page title={screen === 'choose' ? 'Elige tu negocio' : 'Mi negocio'}>
    {screen === 'loading' && <Text style={s.label}>Cargando perfil…</Text>}
    {screen === 'failed' && <>
      <Notice message="No se pudo consultar tu negocio. Revisa la conexión e inténtalo otra vez." />
      <Action title="Reintentar" disabled={busy} onPress={() => { setScreen('loading'); setAttempt(attempt + 1); }} />
    </>}
    {screen === 'choose' && profiles.map(profile =>
      <Action key={profile.id} title={profile.nombre} disabled={busy}
        onPress={() => { setCurrent(profile); setScreen('charge'); }} />)}
    {screen === 'edit' && current?.es_demo && <>
      <Text style={s.notice}>CobraFácil Demo · Cuenta de prueba de Pey. Los pagos son reales y no se devuelven.</Text>
      <Action title="Volver a la demo" onPress={() => setScreen('charge')} />
    </>}
    {screen === 'edit' && !current?.es_demo && <ProfileForm client={client} userId={userId} profile={current}
      busy={busy} setBusy={setBusy} onDone={profile => {
        setCurrent(profile);
        setProfiles(list => list.map(item => item.id === profile.id ? profile : item));
        setScreen('charge');
      }} />}
    {profiles.length > 1 && screen === 'edit' &&
      <Action secondary title="Cambiar de negocio" disabled={busy} onPress={() => setScreen('choose')} />}
    <Notice message={message} />
    <Action secondary title="Cerrar sesión" disabled={busy} onPress={logout} />
  </Page>;
}

type FormProps = {
  client: SupabaseClient; userId: string; profile?: Profile; busy: boolean;
  setBusy: (value: boolean) => void; onDone: (profile: Profile) => void;
};

function ProfileForm({client, userId, profile, busy, setBusy, onDone}: FormProps) {
  const [name, setName] = useState(profile?.nombre ?? '');
  const [sector, setSector] = useState(profile?.giro ?? '');
  const [clabe, setClabe] = useState(profile?.clabe ?? '');
  const [message, setMessage] = useState('');
  const [visible, setVisible] = useState(false);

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
      if (error) throw error;
      onDone(data);
    } catch {
      setMessage('No se pudo guardar el perfil. Revisa tu conexión e inténtalo de nuevo.');
    } finally {
      setBusy(false);
    }
  }

  return <>
    <Field label="Nombre del negocio" value={name} onChangeText={setName} editable={!busy} />
    <Field label="Giro comercial" value={sector} onChangeText={setSector} editable={!busy} />
    <Field label="CLABE para Pey (opcional)" keyboardType="number-pad" secureTextEntry={!visible}
      value={clabe} onChangeText={setClabe} editable={!busy} autoComplete="off" />
    <Action secondary title={visible ? 'Ocultar CLABE' : 'Mostrar CLABE'} onPress={() => setVisible(!visible)} />
    <Text style={s.notice}>{clabe ? 'Guardar la CLABE no activa los cobros con Pey.' :
      'Configuración bancaria pendiente. Puedes guardar el negocio y agregar los 18 dígitos después.'} La cuenta receptora debe estar configurada en Pey.</Text>
    <Notice message={message} />
    <Action title={busy ? 'Espera…' : 'Guardar negocio'} disabled={busy} onPress={save} />
    {profile && <Action secondary title="Volver sin guardar" disabled={busy} onPress={() => onDone(profile)} />}
  </>;
}

const s = StyleSheet.create({
  page: {flex: 1, backgroundColor: colors.background, paddingTop: StatusBar.currentHeight},
  body: {width: '100%', maxWidth: 500, alignSelf: 'center', padding: 22, gap: 16, flexGrow: 1, justifyContent: 'center'},
  brand: {fontSize: 22, fontWeight: '900', color: colors.primary},
  title: {fontSize: 32, fontWeight: '800', color: colors.secondary},
  label: {fontSize: 17, fontWeight: '600', color: colors.text},
  input: {marginTop: 6, minHeight: 54, borderWidth: 1, borderColor: colors.primary, borderRadius: 14,
    paddingHorizontal: 14, fontSize: 18, color: colors.text},
  button: {minHeight: 54, borderWidth: 2, borderRadius: 16, borderColor: colors.primary,
    backgroundColor: colors.primary, justifyContent: 'center', padding: 10},
  outline: {backgroundColor: colors.background},
  active: {borderColor: colors.accent},
  buttonText: {fontSize: 18, fontWeight: '700', color: colors.background, textAlign: 'center'},
  secondary: {color: colors.secondary},
  notice: {fontSize: 16, lineHeight: 23, color: colors.text},
});
