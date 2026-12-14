import {usePalette} from '../theme/usePalette';
import {colors as day,darkColors as night,type Palette} from '../theme/colors';
import {useState} from 'react';
import {prefs} from '../services/feedback';
import {SafeAreaView} from 'react-native-safe-area-context';
import { Modal, ScrollView, Pressable, StyleSheet, Text, View } from 'react-native';
import { displayAmount } from '../services/amount';
import type { Receipt } from '../services/paymentInbox';


export function PaymentConfirmation({ receipt, dismiss }: {receipt: Receipt; dismiss: () => void}) {
  const colors=usePalette();
  const s=colors.dark?nightStyles:dayStyles;
  const [expanded,show]=useState(false);
  const amount = displayAmount((receipt.importe_centavos / 100).toFixed(2), true);
  const when = new Date(receipt.registrado_en).toLocaleString('es-MX');
  if(!expanded)return <SafeAreaView edges={['top']} pointerEvents="box-none" style={{position:'absolute',left:8,right:8,top:0}}>
    <View style={{flexDirection:'row',alignItems:'center',padding:12,borderRadius:16,backgroundColor:colors.successSoft}}>
      <Pressable accessibilityRole="button" style={{flex:1,minHeight:48,justifyContent:'center'}} onPress={()=>show(true)}>
        <Text accessibilityLiveRegion="polite" style={{fontSize:17,color:colors.confirmed,fontWeight:'700'}}>{receipt.cuentas.es_demo?'Pago demo':'Pago recibido'}{prefs.show?' · '+amount:''}</Text>
        <Text numberOfLines={1} style={{color:colors.text}}>{receipt.cuentas.concepto||'CoDi'} · Ver detalle</Text>
      </Pressable>
      <Pressable accessibilityRole="button" onPress={dismiss} style={{minWidth:60,minHeight:48,justifyContent:'center'}}><Text style={{color:colors.confirmed}}>Cerrar</Text></Pressable>
    </View>
  </SafeAreaView>;
  return (
    <Modal transparent visible animationType="fade" onRequestClose={dismiss}>
      <View style={s.overlay}>
        <ScrollView style={{maxHeight:'90%',flexGrow:0}} contentContainerStyle={s.card}>
          <Text accessibilityRole="alert" style={s.title}>✓ Pago recibido</Text>
          <Text style={s.body}>{receipt.cuentas.comercios.nombre}</Text>
          <Text adjustsFontSizeToFit numberOfLines={1} style={s.amount}>{amount} MXN</Text>
          <Text style={s.body}>{receipt.cuentas.concepto}</Text>
          <Text style={s.body}>CoDi · {when}</Text>
          <Text style={s.body}>Solicitud · {receipt.solicitud_id.slice(0, 8)}</Text>
          {receipt.cuentas.es_demo && <Text style={s.demo}>Pago de demostración a la cuenta de Pey. No cuenta como venta de tu negocio.</Text>}
          <Pressable accessibilityRole="button" style={s.button} onPress={dismiss}>
            <Text style={s.action}>Entendido</Text>
          </Pressable>
        </ScrollView>
      </View>
    </Modal>
  );
}

const makeStyles=(colors:Palette)=>StyleSheet.create({
  overlay: {flex: 1, alignItems: 'center', justifyContent: 'center', padding: 20, backgroundColor: colors.secondary + 'CC'},
  card: {width: '100%', maxWidth: 420, padding: 22, backgroundColor: colors.background, borderRadius: 12, gap: 12},
  title: {textAlign: 'center', fontSize: 26, fontWeight: '800', color: colors.confirmed},
  amount: {textAlign: 'center', fontSize: 36, fontWeight: '800', color: colors.primary},
  body: {textAlign: 'center', fontSize: 17, color: colors.text},
  demo: {textAlign: 'center', fontSize: 16, lineHeight: 22, color: colors.primary},
  button: {borderRadius: 12, padding: 16, backgroundColor: colors.primary},
  action: {textAlign: 'center', fontSize: 18, fontWeight: '700', color: colors.background},
});

const dayStyles=makeStyles(day);
const nightStyles=makeStyles(night);
