import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AppState,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { randomUUID } from 'expo-crypto';
import PaymentRequest, { type Delivery } from '../components/PaymentRequest';
import { displayAmount } from '../services/amount';
import PartCollection from '../components/PartCollection';
import { balance, type Charge, partBalance, type Payment } from '../services/balance';
import { difference, equalShares, parseShare } from '../services/split';
import { supabase } from '../services/supabase';
import type { Profile } from '../services/profile';
import { colors } from '../theme/colors';

type Part = { id: string; posicion: number; etiqueta: string; importe_centavos: number };
type Request = Charge & { entrega: Delivery | null };
type Bill = {
  id: string;
  concepto: string;
  total_centavos: number;
  estado: string;
  partes: Part[];
  solicitudes: Request[];
  pagos: Payment[];
};
type Props = {
  resumeId?: string;
  single?: boolean;
  shop?: Profile;
  initial: string;
  concept: string;
  onExit: (saved: boolean) => void;
};

const money = (n: number) => displayAmount((n / 100).toFixed(2), true);

function Button({ title, onPress, primary, disabled }: {
  title: string;
  onPress: () => void;
  primary?: boolean;
  disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole='button'
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [s.button, primary && s.fill, (pressed || disabled) && s.dim]}
    >
      <Text style={[s.label, primary && s.light]}>{title}</Text>
    </Pressable>
  );
}

export default function SplitBill({ resumeId, single, shop, initial, concept, onExit }: Props) {
  const simulate = !shop || shop.es_demo;
  const [input, setInput] = useState(shop?.es_demo ? '800' : initial);
  const [people, setPeople] = useState('3');
  const [custom, setCustom] = useState(false);
  const [values, setValues] = useState<string[]>([]);
  const [open, setOpen] = useState<Pick<Bill, 'id' | 'concepto' | 'total_centavos'>[]>([]);
  const [bill, setBill] = useState<Bill>();
  const [selected, setSelected] = useState<
    { part: Part; amount: number; type: 'qr' | 'enlace'; existing?: { id: string; entrega: Delivery } }
  >();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const attempt = useRef({ signature: '', id: '' });
  const requestVersion = useRef(0);
  const total = parseShare(input);
  const count = Number(people);
  const equal = equalShares(total, count);
  const shares = single ? [total] : custom ? equal.map((_, i) => parseShare(values[i] || '')) : equal;
  const delta = difference(total, shares);
  const valid = shares.length >= (single ? 1 : 2) && !shares.includes(0) && delta === 0;

  useEffect(() => {
    if (!supabase || !shop || simulate || bill || resumeId) return;
    let active = true;
    supabase.from('cuentas').select('id,concepto,total_centavos,partes!inner(id)')
      .eq('comercio_id', shop.id).in('estado', ['pendiente', 'pago_parcial', 'en_revision'])
      .order('creada_en', { ascending: false }).then(({ data, error }) => {
        if (!active) return;
        if (error) setError('No se pudieron consultar las cuentas abiertas.');
        else setOpen(data);
      });
    return () => {
      active = false;
    };
  }, [shop, simulate, bill, resumeId]);

  const load = useCallback(async (id: string) => {
    if (!supabase || !shop || simulate) return;
    const version = ++requestVersion.current;
    const { data, error } = await supabase.from('cuentas')
      .select(
        'id,concepto,total_centavos,estado,partes(id,posicion,etiqueta,importe_centavos),solicitudes(id,parte_id,estado,importe_centavos,entrega),pagos(id,metodo,importe_centavos,parte_efectivo_id,solicitud_id,incidencia)',
      )
      .eq('comercio_id', shop.id).eq('id', id).single<Bill>();
    if (version !== requestVersion.current) return;
    if (error || !data) return setError('No se pudo actualizar la cuenta. Comprueba tu conexión.');
    setError('');
    setBill({ ...data, partes: data.partes.sort((a, b) => a.posicion - b.posicion) });
  }, [shop, simulate]);

  useEffect(() => {
    if (resumeId) void load(resumeId);
  }, [resumeId, load]);

  const billId = bill?.id;
  useEffect(() => {
    if (!billId || simulate) return;
    const refresh = () => void load(billId);
    const listener = AppState.addEventListener('change', (state) => {
      if (state === 'active') refresh();
    });
    const channel = supabase?.channel('division-' + billId)
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'solicitudes',
        filter: 'cuenta_id=eq.' + billId,
      }, refresh)
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'pagos',
        filter: 'cuenta_id=eq.' + billId,
      }, refresh)
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') refresh();
      });
    return () => {
      listener.remove();
      if (channel) void supabase?.removeChannel(channel);
    };
  }, [billId, simulate, load]);

  async function save() {
    if (!valid || busy) return;
    const detalle = concept.trim() || (single ? 'Cuenta abierta' : 'Cuenta dividida');
    if (simulate) {
      setBill({
        id: 'local',
        concepto: detalle,
        total_centavos: total,
        estado: 'pendiente',
        solicitudes: [],
        pagos: [],
        partes: shares.map((importe_centavos, i) => ({
          id: String(i),
          posicion: i + 1,
          etiqueta: single ? 'Cuenta' : 'Persona ' + (i + 1),
          importe_centavos,
        })),
      });
      return;
    }
    if (!supabase || !shop) return;
    setBusy(true);
    try {
      const signature = JSON.stringify(shares);
      if (attempt.current.signature !== signature) attempt.current = { signature, id: randomUUID() };
      const { data, error } = await supabase.rpc('dividir_cuenta', {
        intento: attempt.current.id,
        comercio: shop.id,
        detalle,
        total,
        importes: shares,
      });
      if (error || !data) throw Error();
      await load(data);
    } catch {
      setError('No se pudo guardar la división. Revisa la conexión y vuelve a intentar.');
    } finally {
      setBusy(false);
    }
  }

  const { cash, digital, collected, remaining } = balance(bill?.total_centavos ?? 0, bill?.pagos ?? []);
  function simulatePayment(part: Part, amount: number, method: 'efectivo' | 'codi') {
    if (!simulate || !bill) return;
    const id = randomUUID();
    const payment: Payment = {
      id,
      metodo: method,
      importe_centavos: amount,
      incidencia: null,
      parte_efectivo_id: method === 'efectivo' ? part.id : null,
      solicitud_id: method === 'codi' ? id : null,
    };
    const request: Request = {
      id,
      parte_id: part.id,
      estado: 'confirmada',
      importe_centavos: amount,
      entrega: null,
    };
    setBill({
      ...bill,
      estado: amount === remaining ? 'liquidada' : 'pago_parcial',
      pagos: [...bill.pagos, payment],
      solicitudes: method === 'codi' ? [...bill.solicitudes, request] : bill.solicitudes,
    });
  }

  function back() {
    setSelected(undefined);
    if (bill) void load(bill.id);
  }

  if (resumeId && !bill) {
    return (
      <SafeAreaView style={s.page}>
        <View style={s.body}>
          <Text style={s.note}>{error || 'Abriendo cuenta…'}</Text>
          {error && <Button title='Reintentar' onPress={() => load(resumeId)} />}
          <Button title='Volver al historial' onPress={() => onExit(false)} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={s.page}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          key={selected?.part.id ?? billId ?? 'edit'}
          keyboardShouldPersistTaps='handled'
          contentContainerStyle={s.body}
        >
          <Text style={s.label}>{shop?.nombre || 'CobraFácil'} · MXN</Text>
          <Text accessibilityRole='header' style={s.title}>
            {selected?.part.etiqueta ?? bill?.concepto ??
              (single ? 'Abonos y pagos mixtos' : 'Dividir cuenta')}
          </Text>
          {simulate && (
            <Text style={s.note}>Simulación local · Sin cobros reales. Al salir se borra la práctica.</Text>
          )}
          {!!error && <Text accessibilityRole='alert' style={s.note}>{error}</Text>}
          {selected && shop && bill
            ? (
              <>
                <Text style={s.title}>{money(selected.amount)}</Text>
                <PaymentRequest
                  comercio={shop.id}
                  concepto={bill.concepto}
                  tipo={selected.type}
                  centavos={selected.amount}
                  parte={selected.part.id}
                  existing={selected.existing}
                  onEdit={back}
                  onReset={back}
                />
              </>
            )
            : bill
            ? (
              <>
                <View style={s.panel}>
                  <Text style={s.light}>
                    {simulate ? 'Simulado' : 'Cobrado'} · {money(collected)} de {money(bill.total_centavos)}
                  </Text>
                  <Text style={[s.title, s.light]}>
                    {collected === bill.total_centavos
                      ? 'Cuenta liquidada'
                      : 'Faltan ' + money(bill.total_centavos - collected)}
                  </Text>
                  <Text style={s.light}>Efectivo {money(cash)} · CoDi {money(digital)}</Text>
                  <Text style={s.light}>
                    {bill.estado === 'en_revision'
                      ? 'En revisión'
                      : remaining === 0
                      ? 'Liquidada'
                      : collected
                      ? 'Pago parcial'
                      : 'Pendiente'}
                  </Text>
                </View>
                {bill.estado === 'en_revision' && (
                  <Text style={s.note}>
                    Hay una diferencia de pago. Verifica la cuenta en Pey antes de continuar.
                  </Text>
                )}
                {bill.partes.map((part) => {
                  const info = partBalance(part, bill.pagos, bill.solicitudes);
                  const row = info.pending;
                  return (
                    <View key={part.id} style={s.card}>
                      <Text style={s.heading}>{part.etiqueta} · {money(part.importe_centavos)}</Text>
                      {!!info.collected && (
                        <Text style={s.note}>Efectivo {money(info.cash)} · CoDi {money(info.digital)}</Text>
                      )}
                      {info.remaining === 0
                        ? <Text style={s.label}>✓ {simulate ? 'Pago simulado' : 'Pagada'}</Text>
                        : bill.estado === 'en_revision' || row?.estado === 'en_revision'
                        ? <Text style={s.note}>En revisión</Text>
                        : (
                          <>
                            <Text style={s.label}>Pendiente · {money(info.remaining)}</Text>
                            {row && (row.entrega
                              ? (
                                <Button
                                  title={(row.entrega.imagen ? 'Ver QR' : 'Ver enlace') + ' · ' +
                                    money(row.importe_centavos)}
                                  onPress={() =>
                                    setSelected({
                                      part,
                                      amount: row.importe_centavos,
                                      type: row.entrega?.imagen ? 'qr' : 'enlace',
                                      existing: { id: row.id, entrega: row.entrega! },
                                    })}
                                />
                              )
                              : (
                                <Text style={s.note}>
                                  Solicitud iniciada. Actualiza la cuenta antes de repetir el cobro.
                                </Text>
                              ))}
                            {row && (
                              <Text style={s.note}>
                                Hay {money(row.importe_centavos)}{' '}
                                reservados en una solicitud digital sin confirmar.
                              </Text>
                            )}
                            {info.available > 0 && (
                              <PartCollection
                                key={info.remaining + '-' + info.available}
                                partId={part.id}
                                remaining={info.remaining}
                                available={info.available}
                                simulate={simulate}
                                hasPending={!!row}
                                onRefresh={() => load(bill.id)}
                                onSimulation={(amount, method) => simulatePayment(part, amount, method)}
                                onDigital={(amount, type) => setSelected({ part, amount, type })}
                              />
                            )}
                          </>
                        )}
                    </View>
                  );
                })}
                {!simulate && <Button title='Actualizar pagos' onPress={() => load(bill.id)} />}
                <Button
                  primary
                  title={resumeId ? 'Volver al historial' : 'Volver a cobrar'}
                  onPress={() => onExit(true)}
                />
              </>
            )
            : (
              <>
                <Text style={s.heading}>Total de la cuenta</Text>
                <TextInput
                  style={s.input}
                  accessibilityLabel='Total de la cuenta'
                  keyboardType='decimal-pad'
                  value={input}
                  editable={!busy}
                  onChangeText={setInput}
                  placeholder='0.00'
                />
                {single
                  ? (
                    <Text style={s.note}>
                      Registra uno o varios abonos en efectivo o con CoDi. Solo se acredita dinero recibido.
                    </Text>
                  )
                  : (
                    <>
                      <View style={s.row}>
                        <Button
                          primary={!custom}
                          disabled={busy}
                          title='Equitativa'
                          onPress={() => setCustom(false)}
                        />
                        <Button
                          primary={custom}
                          disabled={busy}
                          title='Personalizada'
                          onPress={() => setCustom(true)}
                        />
                      </View>
                      <Text style={s.heading}>Personas · 2 a 100</Text>
                      <View style={s.row}>
                        <Button
                          title='−'
                          disabled={busy || count <= 2}
                          onPress={() => setPeople(String(count - 1))}
                        />
                        <TextInput
                          style={s.input}
                          accessibilityLabel='Número de personas'
                          value={people}
                          maxLength={3}
                          keyboardType='number-pad'
                          editable={!busy}
                          onChangeText={(v) => setPeople(v.replace(/\D/g, ''))}
                        />
                        <Button
                          title='+'
                          disabled={busy || count >= 100}
                          onPress={() => setPeople(String(Math.max(2, count + 1)))}
                        />
                      </View>
                      {equal.length === 0
                        ? (
                          <Text style={s.note}>
                            Indica un total con hasta dos decimales y al menos un centavo por persona.
                          </Text>
                        )
                        : (
                          <>
                            <Text accessibilityLiveRegion='polite' style={s.note}>
                              {!delta
                                ? 'Total asignado · ' + money(total)
                                : (delta > 0 ? 'Falta asignar ' : 'Exceso de ') + money(Math.abs(delta))}
                            </Text>
                            {shares.map((amount, i) => (
                              <View key={i} style={s.row}>
                                <Text style={s.heading}>Persona {i + 1}</Text>
                                {custom
                                  ? (
                                    <TextInput
                                      style={s.input}
                                      accessibilityLabel={'Importe persona ' + (i + 1)}
                                      value={values[i] ?? ''}
                                      keyboardType='decimal-pad'
                                      placeholder='0.00'
                                      editable={!busy}
                                      onChangeText={(value) =>
                                        setValues((old) => {
                                          const next = [...old];
                                          next[i] = value;
                                          return next;
                                        })}
                                    />
                                  )
                                  : <Text style={s.heading}>{money(amount)}</Text>}
                              </View>
                            ))}
                            {custom && shares.includes(0) && (
                              <Text style={s.note}>
                                Cada importe debe ser positivo y tener hasta dos decimales.
                              </Text>
                            )}
                          </>
                        )}
                    </>
                  )}
                <Button
                  title={busy
                    ? 'Guardando…'
                    : simulate
                    ? single ? 'Practicar abonos' : 'Practicar división'
                    : single
                    ? 'Abrir cuenta'
                    : 'Guardar y cobrar por persona'}
                  primary
                  disabled={!valid || busy}
                  onPress={save}
                />
                <Button title='Volver sin guardar' disabled={busy} onPress={() => onExit(false)} />
                {!!open.length && <Text style={s.heading}>Retomar cuenta</Text>}
                {open.map((item) => (
                  <Button
                    key={item.id}
                    disabled={busy}
                    title={item.concepto + ' · ' + money(item.total_centavos) + ' · ' + item.id.slice(0, 6)}
                    onPress={() => load(item.id)}
                  />
                ))}
              </>
            )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.background, paddingTop: StatusBar.currentHeight },
  body: { width: '100%', maxWidth: 520, alignSelf: 'center', padding: 18, gap: 14, paddingBottom: 56 },
  heading: { color: colors.text, fontSize: 17, fontWeight: '600', flexShrink: 1 },
  title: { fontSize: 28, color: colors.secondary, fontWeight: '900' },
  note: { color: colors.secondary, fontSize: 16, lineHeight: 23 },
  input: {
    flexGrow: 1,
    minWidth: 76,
    textAlign: 'center',
    color: colors.text,
    fontSize: 20,
    borderRadius: 14,
    minHeight: 52,
    borderColor: colors.primary,
    borderWidth: 1,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    flexWrap: 'wrap',
  },
  card: { padding: 16, gap: 10, borderWidth: 1, borderColor: colors.primary, borderRadius: 18 },
  button: {
    padding: 13,
    borderRadius: 14,
    borderColor: colors.primary,
    borderWidth: 1,
    minHeight: 50,
    flexGrow: 1,
    justifyContent: 'center',
  },
  dim: { opacity: 0.5 },
  label: { color: colors.secondary, fontSize: 16, fontWeight: '700', textAlign: 'center' },
  panel: { padding: 18, borderRadius: 18, backgroundColor: colors.secondary, gap: 8 },
  fill: { backgroundColor: colors.primary },
  light: { color: colors.background, fontWeight: '700', fontSize: 18 },
});
