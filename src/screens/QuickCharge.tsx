import SalesHistory from './SalesHistory';
import SplitBill from './SplitBill';
import { useState } from 'react';
import {
  Keyboard, KeyboardAvoidingView, Platform, Pressable, SafeAreaView,
  ScrollView, StatusBar, StyleSheet, Text, TextInput, View,
} from 'react-native';
import { addPesos, displayAmount, enterKey, toCents } from '../services/amount';
import PaymentRequest from '../components/PaymentRequest';
import type { Profile } from '../services/profile';
import { colors } from '../theme/colors';

const methods = ['QR CoDi', 'Enlace', 'Efectivo'] as const;
const rows = [['1','2','3'], ['4','5','6'], ['7','8','9'], ['.','0','Borrar']];

export default function QuickCharge({ onProfile, shop }: { onProfile?: () => void; shop?: Profile }) {
  const [history, setHistory] = useState(false);
  const [split, setSplit] = useState<'split'|'single'>();
  const demo = shop?.es_demo;
  const [input, setInput] = useState(demo ? '0.01' : '');
  const [concept, setConcept] = useState('');
  const [method, setMethod] = useState<typeof methods[number]>(methods[0]);
  const [review, setReview] = useState(false);
  const empty = toCents(input) === 0;

  function reset() {
    setInput(demo ? '0.01' : '');
    setConcept('');
    setMethod(methods[0]);
    setReview(false);
  }

  if (history && shop) return <SalesHistory shop={shop} onBack={() => setHistory(false)} />;

  if (split) return <SplitBill single={split === 'single'} shop={shop} initial={input} concept={concept}
    onExit={saved => { if (saved) reset(); setSplit(undefined); }} />;

  return (
    <SafeAreaView style={s.page}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.background} />
      <KeyboardAvoidingView style={s.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={s.body}>
          <View style={s.row}>
            <Text style={[s.brand, s.flex]}>CobraFácil</Text>
            <Text style={s.badge}>{demo ? 'Demo Pey' : shop ? 'MXN' : 'Modo de prueba'}</Text>
          </View>
          {shop && <Pressable accessibilityRole="button" style={s.button} onPress={() => setHistory(true)}>
            <Text style={s.label}>Historial y corte del día</Text>
          </Pressable>}
          {onProfile && (
            <Pressable accessibilityRole="button" style={s.button} onPress={onProfile}>
              <Text style={s.label}>Mi negocio · {shop?.nombre}</Text>
            </Pressable>
          )}
          {demo && <Text style={s.notice}>Prueba de $0.01 MXN. El dinero va a la cuenta de prueba de Pey y no se devuelve. No uses esta cuenta para ventas.</Text>}
          <View style={s.panel}>
            <Text style={s.caption}>{review ? 'Revisa tu cobro' : 'Importe a cobrar'} · MXN</Text>
            <Text accessibilityLiveRegion="polite" adjustsFontSizeToFit numberOfLines={1}
              style={s.amount}>{displayAmount(input, review)}</Text>
            {review ? (
              <Text style={s.summary}>{method} · {concept.trim() || 'Sin concepto'}</Text>
            ) : (
              <TextInput accessibilityLabel="Concepto opcional" placeholder="Concepto (opcional)"
                placeholderTextColor={colors.primary} value={concept} onChangeText={setConcept}
                maxLength={40} returnKeyType="done" style={s.field} />
            )}
          </View>
          {review && shop && method !== 'Efectivo' ? (
            <PaymentRequest comercio={shop.id} centavos={toCents(input)} concepto={concept.trim()}
              tipo={method === 'QR CoDi' ? 'qr' : 'enlace'} onEdit={() => setReview(false)} onReset={reset} />
          ) : review ? (
            <>
              <Text style={s.notice}>Esta vista es de prueba. No se ha enviado ninguna solicitud ni registrado ningún pago.</Text>
              <Pressable accessibilityRole="button" style={s.primary} onPress={() => setReview(false)}>
                <Text style={s.action}>Editar cobro</Text>
              </Pressable>
              <Pressable accessibilityRole="button" style={s.button} onPress={reset}>
                <Text style={s.label}>Nuevo cobro</Text>
              </Pressable>
            </>
          ) : (
            <>
              {!demo && <>
                <View style={[s.row, { flexWrap: 'wrap' }]}>
                  {[20, 50, 100, 200].map(pesos => (
                    <Pressable key={pesos} accessibilityRole="button"
                      accessibilityLabel={`Sumar ${pesos} pesos`}
                      disabled={addPesos(input, pesos) === input}
                      style={({pressed}) => [s.button, s.quick, addPesos(input, pesos) === input && s.disabled, pressed && s.pressed]}
                      onPress={() => { Keyboard.dismiss(); setInput(value => addPesos(value, pesos)); }}>
                      <Text style={s.label}>+${pesos}</Text>
                    </Pressable>
                  ))}
                </View>
                {rows.map(row => (
                  <View key={row[0]} style={s.row}>
                    {row.map(key => (
                      <Pressable key={key} accessibilityRole="button"
                        accessibilityLabel={key === '.' ? 'Punto decimal' : key}
                        style={({pressed}) => [s.button, s.flex, pressed && s.pressed]}
                        onPress={() => { Keyboard.dismiss(); setInput(value => enterKey(value, key)); }}>
                        <Text style={key === 'Borrar' ? s.label : s.digit}>{key}</Text>
                      </Pressable>
                    ))}
                  </View>
                ))}
              </>}
              <Text style={s.heading}>¿Cómo quieres cobrar?</Text>
              <View style={s.row}>
                {methods.filter(item => !demo || item !== 'Efectivo').map(item => (
                  <Pressable key={item} accessibilityRole="radio" accessibilityState={{checked: method === item}}
                    style={[s.button, s.flex, method === item && s.selected]}
                    onPress={() => { Keyboard.dismiss(); setMethod(item); }}>
                    <Text style={s.label}>{method === item ? '✓ ' : ''}{item}</Text>
                  </Pressable>
                ))}
              </View>
              <Pressable accessibilityRole="button" disabled={empty} accessibilityState={{disabled: empty}}
                style={({pressed}) => [s.primary, empty && s.disabled, pressed && s.pressed]}
                onPress={() => { Keyboard.dismiss(); if (method === 'Efectivo') setSplit('single'); else setReview(true); }}>
                <Text style={[s.action, empty && s.label]}>{method === 'Efectivo' ? 'Registrar efectivo' : 'Revisar cobro'}</Text>
              </Pressable>
              <Pressable accessibilityRole="button" style={s.button} onPress={() => setSplit('single')}>
                <Text style={s.label}>{demo ? 'Abonos y pagos mixtos · Simular' : 'Abonos y pagos mixtos'}</Text>
              </Pressable>
              <Pressable accessibilityRole="button" style={s.button} onPress={() => setSplit('split')}>
                <Text style={s.label}>{demo ? 'Dividir cuenta · Simular' : 'Dividir cuenta'}</Text>
              </Pressable>
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  flex: { flex: 1 },
  page: { flex: 1, backgroundColor: colors.background, paddingTop: StatusBar.currentHeight },
  body: { padding: 18, paddingBottom: 48, gap: 10, width: '100%', maxWidth: 500, alignSelf: 'center' },
  row: { flexDirection: 'row', gap: 8, alignItems: 'stretch' },
  brand: { fontSize: 24, fontWeight: '900', color: colors.secondary },
  badge: { alignSelf: 'center', fontSize: 13, fontWeight: '700', color: colors.primary },
  panel: { backgroundColor: colors.secondary, borderRadius: 24, padding: 18, marginVertical: 6 },
  caption: { color: colors.background, fontSize: 16, textAlign: 'center' },
  amount: { color: colors.background, fontSize: 54, fontWeight: '800', textAlign: 'center', marginVertical: 8 },
  summary: { color: colors.background, fontSize: 18, textAlign: 'center' },
  field: { backgroundColor: colors.background, borderRadius: 12, paddingHorizontal: 14, minHeight: 48, fontSize: 16, color: colors.text },
  button: { borderWidth: 1, borderColor: colors.primary, minHeight: 56, backgroundColor: colors.background, justifyContent: 'center', borderRadius: 16, padding: 5 },
  label: { textAlign: 'center', color: colors.secondary, fontSize: 16, fontWeight: '700' },
  digit: { textAlign: 'center', color: colors.text, fontSize: 26, fontWeight: '600' },
  quick: { minWidth: 60, flexGrow: 1, minHeight: 48, borderWidth: 2, borderColor: colors.accent },
  pressed: { borderWidth: 3, borderColor: colors.accent },
  heading: { color: colors.text, fontWeight: '700', fontSize: 17, marginTop: 6 },
  selected: { borderColor: colors.primary, borderWidth: 2 },
  primary: { backgroundColor: colors.primary, borderRadius: 18, padding: 17, marginTop: 6 },
  disabled: { backgroundColor: colors.background, borderWidth: 1, borderColor: colors.primary },
  action: { color: colors.background, fontSize: 19, fontWeight: '700', textAlign: 'center' },
  notice: { color: colors.text, fontSize: 17, lineHeight: 25, padding: 8 },
});
