import { useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { randomUUID } from 'expo-crypto';
import { colors } from '../theme/colors';
import { canCollect } from '../services/balance';
import { parseShare } from '../services/split';
import { displayAmount } from '../services/amount';
import { supabase } from '../services/supabase';

const money = (n: number) => displayAmount((n / 100).toFixed(2), true);

type Props = {
  partId: string;
  available: number;
  remaining: number;
  simulate: boolean;
  hasPending: boolean;
  onDigital: (amount: number, type: 'qr' | 'enlace') => void;
  onSimulation: (amount: number, method: 'efectivo' | 'codi') => void;
  onRefresh: () => Promise<void>;
};

export default function PartCollection(
  { partId, available, remaining, simulate, hasPending, onDigital, onSimulation, onRefresh }: Props,
) {
  const [input, setInput] = useState((available / 100).toFixed(2));
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const sending = useRef(false);
  const attempt = useRef<string | null>(null);
  const amount = parseShare(input);
  const valid = canCollect(amount, available);

  async function cash() {
    if (!valid || sending.current) return;
    if (simulate) return onSimulation(amount, 'efectivo');
    if (!supabase) return;
    sending.current = true;
    setBusy(true);
    try {
      attempt.current ??= randomUUID();
      const { error } = await supabase.rpc('registrar_efectivo', {
        intento: attempt.current,
        parte: partId,
        centavos: amount,
        saldo_esperado: remaining,
      });
      if (error) throw error;
      await onRefresh();
    } catch {
      setError('No se pudo comprobar el registro. Actualiza la cuenta y revisa el saldo antes de repetirlo.');
      await onRefresh();
    } finally {
      sending.current = false;
      setBusy(false);
    }
  }

  if (confirming) {
    return (
      <View style={s.box}>
        <Text accessibilityRole='alert' style={s.text}>
          {simulate ? 'Simulación de efectivo' : '¿Ya recibiste el efectivo?'} · {money(amount)}
        </Text>
        <Text style={s.text}>Después de este abono faltarán {money(remaining - amount)}.</Text>
        {!!error && <Text style={s.text}>{error}</Text>}
        <Pressable accessibilityRole='button' disabled={busy || !valid} style={s.primary} onPress={cash}>
          <Text style={s.light}>
            {busy ? 'Registrando…' : simulate ? 'Simular efectivo' : 'Sí, recibí ' + money(amount)}
          </Text>
        </Pressable>
        <Pressable
          accessibilityRole='button'
          disabled={busy}
          style={s.button}
          onPress={() => {
            setConfirming(false);
            setError('');
            attempt.current = null;
          }}
        >
          <Text style={s.text}>Cancelar</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={s.box}>
      <Text style={s.text}>Abono · hasta {money(available)}</Text>
      <TextInput
        keyboardType='decimal-pad'
        value={input}
        onChangeText={setInput}
        selectTextOnFocus
        accessibilityLabel='Importe del abono'
        style={s.input}
      />
      {!valid
        ? (
          <Text accessibilityRole='alert' style={s.text}>
            Escribe un importe positivo dentro del saldo disponible, con hasta dos decimales.
          </Text>
        )
        : (
          <View style={s.row}>
            <Pressable accessibilityRole='button' style={s.button} onPress={() => setConfirming(true)}>
              <Text style={s.text}>Efectivo</Text>
            </Pressable>
            {!hasPending && (simulate
              ? (
                <Pressable
                  accessibilityRole='button'
                  style={s.primary}
                  onPress={() => onSimulation(amount, 'codi')}
                >
                  <Text style={s.light}>Simular CoDi</Text>
                </Pressable>
              )
              : (['qr', 'enlace'] as const).map((type) => (
                <Pressable
                  key={type}
                  accessibilityRole='button'
                  style={s.button}
                  onPress={() => onDigital(amount, type)}
                >
                  <Text style={s.text}>{type === 'qr' ? 'QR CoDi' : 'Enlace'}</Text>
                </Pressable>
              )))}
          </View>
        )}
    </View>
  );
}

const s = StyleSheet.create({
  box: { gap: 10 },
  row: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  text: { fontSize: 16, fontWeight: '600', textAlign: 'center', color: colors.secondary },
  light: { fontSize: 16, fontWeight: '700', textAlign: 'center', color: colors.background },
  input: {
    minHeight: 54,
    borderRadius: 14,
    borderColor: colors.primary,
    borderWidth: 1,
    fontSize: 22,
    textAlign: 'center',
    color: colors.text,
  },
  button: {
    flexGrow: 1,
    padding: 13,
    borderRadius: 14,
    minHeight: 50,
    borderColor: colors.primary,
    borderWidth: 1,
    justifyContent: 'center',
  },
  primary: {
    flexGrow: 1,
    padding: 13,
    borderRadius: 14,
    minHeight: 50,
    backgroundColor: colors.primary,
    justifyContent: 'center',
  },
});
