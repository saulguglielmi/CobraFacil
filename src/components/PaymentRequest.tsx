import { useContext, useRef, useState } from 'react';
import { Image, Pressable, Share, StyleSheet, Text, View } from 'react-native';
import { randomUUID } from 'expo-crypto';
import { supabase } from '../services/supabase';
import { ConfirmedPayments } from '../services/paymentAlerts';
import { colors } from '../theme/colors';

export type Delivery = { imagen?: string; enlace?: string };
type Props = {
  parte?: string; existing?: {id: string; entrega: Delivery};
  comercio: string; centavos: number; concepto: string; tipo: 'qr' | 'enlace';
  onEdit: () => void; onReset: () => void;
};

export default function PaymentRequest({ parte, existing, comercio, centavos, concepto, tipo, onEdit, onReset }: Props) {
  const attempt = useRef<string | null>(existing?.id ?? null);
  const confirmed = useContext(ConfirmedPayments);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Delivery | undefined>(existing?.entrega);
  const [message, setMessage] = useState('');
  const [uncertain, setUncertain] = useState(false);

  async function generate() {
    if (!supabase || busy || result || uncertain) return;
    setBusy(true);
    setMessage('');
    try {
      attempt.current ??= randomUUID();
      const {data, error} = await supabase.functions.invoke('crear-cobro', {
        body: { parte, intento: attempt.current, comercio, centavos, concepto, tipo },
      });
      if (error) {
        const code = (await error.context?.json?.())?.error;
        if (code === 'codi_inactivo') {
          attempt.current = null;
          return setMessage('Pey rechazó la solicitud. Vincula una cuenta CoDi activa a tu API key antes de volver a intentar.');
        }
        if (code === 'pendiente') return setMessage('Falta activar Pey para este negocio. Revisa la CLABE y la configuración de la cuenta receptora.');
        if (code === 'sesion' || code === 'comercio') return setMessage('Revisa tu sesión y el negocio seleccionado.');
        if (code === 'parte') return setMessage('Esta parte ya no está disponible. Vuelve a la cuenta para ver su estado.');
        if (code === 'datos') return setMessage('Revisa el importe y el concepto.');
        throw error;
      }
      if (!(tipo === 'qr' ? data?.imagen : data?.enlace)) throw Error();
      setResult(data);
    } catch {
      setUncertain(true);
      setMessage('No se pudo confirmar la solicitud. Revisa Pey antes de repetir este cobro. Referencia ' + attempt.current);
    } finally {
      setBusy(false);
    }
  }

  if (attempt.current && confirmed.has(attempt.current)) return (
    <View style={s.container}>
      <Text accessibilityRole="alert" style={s.text}>¡Pago Recibido! · CoDi confirmado</Text>
      <Pressable accessibilityRole="button" style={s.button} onPress={onReset}>
        <Text style={s.action}>{parte ? 'Volver a la cuenta' : 'Nuevo cobro'}</Text>
      </Pressable>
    </View>
  );

  return <View style={s.container}>
    {result?.imagen && <Image accessibilityLabel="QR CoDi para escanear con la app bancaria"
      resizeMode="contain" style={s.qr} source={{uri: 'data:image/png;base64,' + result.imagen}} />}
    {result?.enlace && <>
      <Text selectable style={s.text}>{result.enlace}</Text>
      <Pressable accessibilityRole="button" style={s.button} onPress={() =>
        Share.share({message: result.enlace!}).catch(() => setMessage('Selecciona el enlace para copiarlo.'))}>
        <Text style={s.action}>Compartir enlace</Text>
      </Pressable>
    </>}
    {!!message && <Text accessibilityRole="alert" style={s.text}>{message}</Text>}
    {result ? <Text style={s.text}>Solicitud generada. Pago sin confirmar.</Text> :
      !uncertain && <>
        <Text style={s.text}>Al continuar generarás una solicitud real en Pey. Verifica el importe antes de enviarla.</Text>
        <Pressable accessibilityRole="button" style={s.button} disabled={busy} onPress={generate}>
          <Text style={s.action}>{busy ? 'Generando…' : tipo === 'qr' ? 'Generar QR CoDi' : 'Crear enlace de pago'}</Text>
        </Pressable>
        <Pressable accessibilityRole="button" style={s.alt} disabled={busy} onPress={onEdit}>
          <Text style={s.text}>{parte ? 'Volver a la cuenta' : 'Editar cobro'}</Text>
        </Pressable>
      </>}
    {!busy && (!parte || result || uncertain) && <Pressable accessibilityRole="button" style={s.alt} onPress={onReset}>
      <Text style={s.text}>{parte ? 'Volver a la cuenta' : 'Nuevo cobro'}</Text>
    </Pressable>}
  </View>;
}

const s = StyleSheet.create({
  container: {gap: 14, alignItems: 'stretch'},
  qr: {width: '100%', maxWidth: 350, alignSelf: 'center', aspectRatio: 1},
  button: {padding: 17, borderRadius: 18, backgroundColor: colors.primary},
  action: {fontSize: 18, fontWeight: '700', textAlign: 'center', color: colors.background},
  alt: {borderWidth: 1, borderColor: colors.primary, borderRadius: 18, padding: 15},
  text: {fontSize: 17, textAlign: 'center', color: colors.text},
});
