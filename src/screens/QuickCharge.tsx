import {useEffect, useState} from 'react';
import {
  BackHandler, Keyboard, KeyboardAvoidingView, Platform, Pressable, ScrollView,
  StatusBar, StyleSheet, Text, View, useWindowDimensions,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {displayAmount, enterKey, toCents} from '../services/amount';
import type {Profile} from '../services/profile';
import {colors as c, layout as l} from '../theme/colors';
import {Action, Field, Header, Icon, Notice} from '../components/Controls';
import {useIndividual} from '../services/useIndividual';
import {MenuRow} from '../components/Controls';
import PaymentRequest from '../components/PaymentRequest';
import SalesHistory from './SalesHistory';
import SplitBill, {type PracticeBill} from './SplitBill';

const tabs = ['Cobrar','Pendientes','Movimientos'] as const;
type Tab = typeof tabs[number];
const keys = [['1','2','3'],['4','5','6'],['7','8','9'],['.','0','Borrar']];

function Navigation({tab, select}:{tab:Tab; select:(tab:Tab)=>void}) {
  const {width, fontScale} = useWindowDimensions();
  const stack = width / fontScale < 344;
  return <View style={[s.navigation, stack && {flexDirection:'column'}]}>
    {tabs.map(name=>{
      const current = tab === name;
      const color = current ? c.primary : c.secondary;
      return <Pressable key={name} accessibilityRole="tab" accessibilityLabel={name}
        accessibilityState={{selected:current}} onPress={()=>select(name)} style={[s.tab,stack && s.tabRow]}>
        <Icon name={name} color={color}/>
        <Text style={{fontSize:14,textAlign:'center',flexShrink:1,color,fontWeight:current?'600':'400'}}>{name}</Text>
      </Pressable>;
    })}
  </View>;
}

export default function QuickCharge({onProfile,shop,exitPractice}: {onProfile?:()=>void; shop?:Profile; exitPractice?:()=>void}) {
  const flow=useIndividual(shop);
  const [bills,setBills]=useState<PracticeBill[]>([]);
  const [resume,setResume]=useState<PracticeBill>();

  const [practice, setPractice] = useState(false);
  const [tab, setTab] = useState<Tab>('Cobrar');
  const localBills=bills.filter(b=>b.parts.every(p=>p.paid)===(tab==='Movimientos'));
  const [step, setStep] = useState<'input'|'concept'|'split'|'preview'>('input');
  const demo = !!shop?.es_demo;
  const [input, setInput] = useState(demo ? '0.01' : '');
  const [concept, setConcept] = useState('');
  const [draft, setDraft] = useState('');
  const {height, fontScale} = useWindowDimensions();
  const compact = height < 720 || fontScale > 1.1;
  const needsSetup = !!shop && (!shop.clabe || flow.blocked);
  const amount = displayAmount(input, !input.includes('.'));
  const back = () => setStep('input');
  function reset() {
    flow.close();
    setTab('Cobrar');
    setInput(demo ? '0.01' : '');
    setConcept('');
    back();
  }
  useEffect(()=>{
    if (practice || step==='split') return;
    const listener = BackHandler.addEventListener('hardwareBackPress',()=>{
      if (flow.active) { if (flow.active.estado!=='generando') reset(); return true; }
      if (step !== 'input') { back(); return true; }
      if (tab !== 'Cobrar') { setTab('Cobrar'); return true; }
      if (exitPractice) { exitPractice(); return true; }
      return false;
    });
    return ()=>listener.remove();
  },[step,tab,demo,practice,exitPractice,flow.active]);


  if (practice) return <QuickCharge exitPractice={()=>setPractice(false)}/>;
  if (step === 'split') return <SplitBill shop={shop} initial={input} concept={concept} practiceBill={resume}
    onPractice={bill=>setBills(list=>[bill,...list.filter(b=>b.id!==bill.id)])}
    onExit={saved=>{setResume(undefined); if(saved) reset(); else back();}}/>;
  const nav = <Navigation tab={tab} select={setTab}/>;
  if (flow.active) return <SafeAreaView style={s.page}>
    <ScrollView contentContainerStyle={s.body}>
      <PaymentRequest key={flow.active.id} shop={shop} ticket={flow.active} flow={flow}
        onNew={reset} onBack={()=>{if(tab==='Cobrar') reset(); else flow.close();}}/>
    </ScrollView>
  </SafeAreaView>;
  if (tab !== 'Cobrar' && shop) return <SalesHistory key={tab} shop={shop}
    onIndividual={flow.open} pending={tab==='Pendientes'} onBack={()=>setTab('Cobrar')} navigation={nav}/>;

  return <SafeAreaView style={s.page}>
    <StatusBar barStyle="dark-content" backgroundColor={c.background}/>
    <KeyboardAvoidingView style={s.flex} behavior={Platform.OS==='ios'?'padding':undefined}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={s.body}>
        {tab!=='Cobrar' ? <>
          <Header title={tab} onBack={()=>setTab('Cobrar')}/>
          <Notice kind="pending" message="Práctica local · Las operaciones se descartan al salir."/>
          {localBills.map(b=><MenuRow key={b.id} title={displayAmount((b.total/100).toFixed(2),true)+' · '+b.name}
            badge={b.parts.filter(p=>p.paid).length+'/'+b.parts.length}
            onPress={()=>{setResume(b);setStep('split');}}/>)}
          {flow.tickets.filter(t=>(t.estado==='confirmada')===(tab==='Movimientos')).map(t=>
            <MenuRow key={t.id} title={displayAmount((t.centavos/100).toFixed(2),true)+' · '+(t.concepto || t.referencia)}
              onPress={()=>flow.open(t)}/>)}
          {!localBills.length && !flow.tickets.some(t=>(t.estado==='confirmada')===(tab==='Movimientos')) &&
            <Text style={s.meta}>No hay operaciones en esta vista.</Text>}
        </> : step==='concept' ? <>
          <Header title="Concepto" onBack={back}/>
          <Field label="Concepto opcional" value={draft} onChangeText={setDraft} autoFocus
            maxLength={40} returnKeyType="done" onSubmitEditing={()=>{setConcept(draft.trim());back();}}/>
          <Action title="Guardar concepto" onPress={()=>{Keyboard.dismiss();setConcept(draft.trim());back();}}/>
        </> : step==='preview' ? <>
          <Header title={demo?'Demo de Pey':'Vista de prueba'} onBack={demo?undefined:back}/>
          <Text style={s.meta}>{shop?.nombre || 'Práctica local'}</Text>
          <Text style={s.amount} numberOfLines={1} adjustsFontSizeToFit>{displayAmount(input,true)}</Text>
          {!!concept && <Text style={s.meta}>{concept}</Text>}
          <Notice kind="pending" message="Prueba de $0.01 MXN. El dinero va a la cuenta de prueba de Pey y no se devuelve. No la uses para ventas."/>
          <Action title="Confirmar y generar QR CoDi" onPress={()=>{back();void flow.start(1,concept);}}/>
          <Action secondary title="Editar cobro" onPress={back}/>
        </> : <>
          <View style={s.header}>
            <Text accessibilityRole="header" style={s.brand}>cobrafácil</Text>
            {shop ? <Pressable style={s.shop} accessibilityRole="button" onPress={onProfile}
              accessibilityLabel={'Mi negocio, '+shop.nombre}>
              <Icon name="shop" size={18}/>
              <Text numberOfLines={1} style={s.name}>{demo?'Demo':shop.nombre}</Text>
            </Pressable> : exitPractice ?
              <Pressable accessibilityRole="button" onPress={exitPractice} style={s.clear}>
                <Text style={{fontSize:16,color:c.primary}}>Salir de práctica</Text>
              </Pressable> : <Text style={s.meta}>Práctica local</Text>}
          </View>
          {needsSetup ? <>
            <Notice kind="pending" message="Tu negocio aún no puede recibir pagos con CoDi."/>
            {onProfile && <Action secondary title="Revisar configuración" onPress={onProfile}/>}
          </> : demo ? <Notice kind="pending" message="Demo de Pey · Dinero real. Importe fijo de un centavo."/> :
            !shop && <Text style={s.mode}>Simulación · Sin cobros reales</Text>}
          {!!flow.warning && <Notice message={flow.warning}/>}
          <View style={s.amountBlock}>
            <Text style={s.meta}>MXN</Text>
            <Text accessibilityLiveRegion="polite" numberOfLines={1} adjustsFontSizeToFit style={s.amount}>{amount}</Text>
            <Action secondary icon={concept?undefined:'plus'} title={concept || 'Agregar concepto'}
              onPress={()=>{setDraft(concept);setStep('concept');}}/>
          </View>
          {!demo && <View style={s.pad}>
            {keys.map(row=><View key={row[0]} style={s.keyRow}>
              {row.map(key=><Pressable key={key} accessibilityRole="button"
                accessibilityLabel={key==='Borrar'?'Borrar último dígito':key==='.'?'Punto decimal':key}
                onPress={()=>setInput(value=>enterKey(value,key))}
                style={({pressed})=>[s.key,!compact && s.largeKey,pressed && s.pressed]}>
                {key==='Borrar'?<Icon name="erase" size={26} color={c.text}/>:<Text style={s.digit}>{key}</Text>}
              </Pressable>)}
            </View>)}
            <Pressable accessibilityRole="button" disabled={!input} onPress={()=>setInput('')} style={s.clear}>
              <Text style={[s.meta,!!input && {color:c.primary}]}>Limpiar importe</Text>
            </Pressable>
          </View>}
          <View style={s.actions}>
            <Action icon="Cobrar" title="Cobrar con CoDi" disabled={toCents(input)<=0 || needsSetup}
              onPress={()=>demo?setStep('preview'):void flow.start(toCents(input),concept)}/>
            {demo ? <Text style={s.meta}>La demo de un centavo no admite división.</Text> :
              <Action secondary icon="people" title="Dividir cuenta" onPress={()=>setStep('split')}/>}
            {shop && <Action secondary title="Practicar sin dinero" onPress={()=>setPractice(true)}/>}
          </View>
        </>}
        {step==='input' && nav}
      </ScrollView>
    </KeyboardAvoidingView>
  </SafeAreaView>;
}

const s=StyleSheet.create({
  page:{flex:1,backgroundColor:c.background},
  flex:{flex:1},
  body:{flexGrow:1,alignSelf:'center',width:'100%',maxWidth:520,paddingHorizontal:l.margin,paddingTop:8,gap:8,paddingBottom:8},
  header:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:8,minHeight:l.target,flexWrap:'wrap'},
  brand:{fontSize:24,fontWeight:'700',letterSpacing:-0.8,color:c.primary},
  shop:{flexDirection:'row',alignItems:'center',justifyContent:'flex-end',gap:8,minHeight:l.target,flex:1,minWidth:96},
  name:{flexShrink:1,fontSize:16,color:c.text},
  mode:{textAlign:'center',color:c.pending,fontSize:14},
  amountBlock:{justifyContent:'center',paddingVertical:8},
  amount:{fontSize:52,fontWeight:'700',color:c.text,textAlign:'center',fontVariant:['tabular-nums'],letterSpacing:-1.2},
  meta:{fontSize:14,color:c.secondary,textAlign:'center'},
  pad:{justifyContent:'center',flexGrow:1},
  keyRow:{flexDirection:'row',gap:8},
  key:{flex:1,minHeight:l.target,borderRadius:l.radius,alignItems:'center',justifyContent:'center'},
  largeKey:{minHeight:56},
  digit:{fontSize:28,color:c.text,fontWeight:'500'},
  pressed:{backgroundColor:c.surface},
  clear:{minHeight:l.target,alignSelf:'center',justifyContent:'center',paddingHorizontal:16},
  actions:{gap:8},
  navigation:{flexDirection:'row',borderTopWidth:1,borderColor:c.divider,paddingTop:8},
  tab:{flex:1,minHeight:52,alignItems:'center',justifyContent:'center',gap:4},
  tabRow:{flex:0,flexDirection:'row',gap:8,justifyContent:'flex-start',paddingHorizontal:16,paddingVertical:8},
});
