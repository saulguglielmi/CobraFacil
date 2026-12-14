import {Settings} from '../components/Settings';
import {suggestions} from '../services/concepts';
import {usePalette} from '../theme/usePalette';
import {colors as day,darkColors as night,type Palette} from '../theme/colors';
import {supabase} from '../services/supabase';
import {useMotion} from '../components/Experience';
import {touch} from '../services/feedback';
import {Modal} from 'react-native';
import {useNetInfo} from '@react-native-community/netinfo';
import {useEffect, useState} from 'react';
import {
  BackHandler, Keyboard, KeyboardAvoidingView, Platform, Pressable, ScrollView,
  StatusBar, StyleSheet, Text, View, useWindowDimensions,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {displayAmount, enterKey, toCents} from '../services/amount';
import type {Profile} from '../services/profile';
import {layout as l} from '../theme/colors';
import {Action, Field, Header, Icon, Notice} from '../components/Controls';
import {useIndividual} from '../services/useIndividual';
import {PracticeHistory} from '../components/PracticeHistory';
import PaymentRequest from '../components/PaymentRequest';
import SalesHistory from './SalesHistory';
import SplitBill, {type PracticeBill} from './SplitBill';

const tabs = ['Cobrar','Pendientes','Movimientos'] as const;
type Tab = typeof tabs[number];
const keys = [['1','2','3'],['4','5','6'],['7','8','9'],['.','0','Borrar']];

function Navigation({tab, select,count}:{count:number;tab:Tab; select:(tab:Tab)=>void}) {
  const c=usePalette();
  const s=c.dark?nightStyles:dayStyles;
  const {width, fontScale} = useWindowDimensions();
  const stack = width / fontScale < 310;
  return <View style={[s.navigation, stack && {flexDirection:'column'}]}>
    {tabs.map(name=>{
      const current = tab === name;
      const color = current ? c.primary : c.secondary;
      return <Pressable key={name} accessibilityRole="tab" accessibilityLabel={name}
        accessibilityState={{selected:current}} onPress={()=>select(name)} style={[s.tab,stack && s.tabRow]}>
        <View style={{paddingHorizontal:16,paddingVertical:3,borderRadius:20,backgroundColor:current?c.soft:c.background}}>
          <Icon name={name} color={color}/>
          {name==='Pendientes' && count>0 && <Text style={{position:'absolute',right:-8,top:0,backgroundColor:c.warningSoft,color:c.pending,fontWeight:'700',paddingHorizontal:5,borderRadius:12}}>{count}</Text>}
        </View>
        <Text style={{fontSize:13,textAlign:'center',flexShrink:1,color,fontWeight:current?'600':'400'}}>{name}</Text>
      </Pressable>;
    })}
  </View>;
}

export default function QuickCharge({onProfile,shop,exitPractice}: {onProfile?:()=>void; shop?:Profile; exitPractice?:()=>void}) {
  const c=usePalette();
  const s=c.dark?nightStyles:dayStyles;
  const flow=useIndividual(shop);
  const motion=useMotion();
  const net=useNetInfo();
  const offline=!!shop && (net.isConnected===false||net.isInternetReachable===false);
  const [bills,setBills]=useState<PracticeBill[]>([]);
  const [resume,setResume]=useState<PracticeBill>();

  const [memory]=useState(()=>({Pendientes:{},Movimientos:{}}));
  const [practice, setPractice] = useState(false);
  const [tab, setTab] = useState<Tab>('Cobrar');
  const [canceled,setCanceled]=useState<string[]>([]);
  const [closed,setClosed]=useState<string[]>([]);
  const [step, setStep] = useState<'input'|'concept'|'split'|'preview'>('input');
  const demo = !!shop?.es_demo;
  const [input, setInput] = useState('');
  const [concept, setConcept] = useState('');
  const [limit,setLimit]=useState(false);
  const [draft, setDraft] = useState('');
  const {height, fontScale} = useWindowDimensions();
  const compact = height < 720 || fontScale > 1.1;
  const needsSetup = !!shop && (!shop.clabe || flow.blocked);
  const amount = displayAmount(input, !input.includes('.'));
  const back = () => setStep('input');
  const [pendingCount,setPendingCount]=useState(0);
  useEffect(()=>{
    const client=supabase;
    if(!shop||!client||offline||flow.active||step!=='input')return;
    let alive=true;
    const refresh=async()=>{
      const {count,error}=await client.from('cuentas').select('id',{count:'exact',head:true})
        .eq('comercio_id',shop.id).in('estado',['pendiente','pago_parcial','en_revision']);
      if(alive&&!error)setPendingCount(count??0);
    };
    void refresh();
    const channel=client.channel('contador-'+shop.id)
      .on('postgres_changes',{event:'*',schema:'public',table:'cuentas',filter:'comercio_id=eq.'+shop.id},()=>void refresh())
      .subscribe(status=>{if(status==='SUBSCRIBED')void refresh();});
    return ()=>{alive=false;void client.removeChannel(channel);};
  },[shop?.id,tab,offline,flow.active?.id,step]);
  function reset() {
    flow.close();
    setLimit(false);
    setTab('Cobrar');
    setInput('');
    setConcept('');
    back();
  }
  useEffect(()=>{
    if (practice || step==='split') return;
    const listener = BackHandler.addEventListener('hardwareBackPress',()=>{
      if (flow.active) { if (flow.active.estado!=='generando') {if(tab==='Cobrar')reset();else flow.close();} return true; }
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
  const count=shop?pendingCount:bills.filter(b=>b.received<b.total&&!closed.includes(b.id)&&!canceled.includes(b.id)).length+
    flow.tickets.filter(t=>t.estado==='pendiente'&&!closed.includes(t.id)&&!canceled.includes(t.id)).length;
  const nav = <Navigation tab={tab} count={count} select={setTab}/>;
  if (flow.active) return <SafeAreaView style={s.page}>
    <ScrollView contentContainerStyle={s.body}>
      <PaymentRequest key={flow.active.id} shop={shop} ticket={flow.active} flow={flow}
        onCanceled={()=>{if(!shop)setCanceled(old=>[...old,flow.active!.id]);if(tab==='Cobrar')reset();else flow.close();}}
        onNew={reset} onBack={()=>{if(tab==='Cobrar') reset(); else flow.close();}}/>
    </ScrollView>
  </SafeAreaView>;
  if (tab !== 'Cobrar' && shop) return <SalesHistory memory={memory[tab]} key={tab} shop={shop}
    onIndividual={flow.open} pending={tab==='Pendientes'} onBack={()=>setTab('Cobrar')} navigation={nav}/>;

  return <SafeAreaView style={s.page}>
    <StatusBar barStyle={c.dark?"light-content":"dark-content"} backgroundColor={c.background}/>
    <KeyboardAvoidingView style={s.flex} behavior={Platform.OS==='ios'?'padding':undefined}>
      <ScrollView key={tab} keyboardShouldPersistTaps="handled" contentContainerStyle={[s.body,compact&&{gap:4,paddingTop:0}]}>
        {tab!=='Cobrar' ? <>
          <View style={s.header}><View style={{flex:1}}><Header title={tab} onBack={()=>setTab('Cobrar')}/></View><Settings/></View>
          <PracticeHistory key={tab} pending={tab==='Pendientes'} bills={bills} tickets={flow.tickets}
            open={flow.open} canceled={canceled} cancel={id=>setCanceled(old=>[...old,id])} closed={closed} close={id=>setClosed(ids=>[...ids,id])}
            resume={bill=>{setResume(bill);setStep('split');}}/>
        </> : step==='preview' ? <>

          <Header title={demo?'Demo de Pey':'Vista de prueba'} onBack={back}/>
          <Text style={s.meta}>{shop?.nombre || 'Práctica local'}</Text>
          <Text style={s.amount} numberOfLines={1} adjustsFontSizeToFit>{displayAmount(input,true)}</Text>
          {!!concept && <Text style={s.meta}>{concept}</Text>}
          <Notice kind="pending" message="Dinero real. El pago va a la cuenta de Pey y no se devuelve. Usa importes pequeños."/>
          <Action title="Confirmar y generar QR CoDi" onPress={()=>{back();void flow.start(toCents(input),concept);}}/>
          <Action secondary title="Editar cobro" onPress={back}/>
        </> : <>
          <View style={s.header}>
            <Text accessibilityRole="header" style={s.brand}>Cobrafácil</Text>
            {shop ? <Pressable style={s.shop} accessibilityRole="button" onPress={onProfile}
              accessibilityLabel={'Mi negocio, '+shop.nombre}>
              <Icon name="shop" size={18}/>
              <Text numberOfLines={1} style={s.name}>{demo?'Pey':shop.nombre}</Text>
            </Pressable> : exitPractice ?
              <Pressable accessibilityRole="button" onPress={exitPractice} accessibilityLabel="Salir de práctica" style={s.clear}>
                <Text style={{fontSize:16,color:c.primary}}>Salir</Text>
              </Pressable> : null}
            <Settings/>
          </View>
          {offline&&<Notice kind="pending" message="Sin conexión. Conservamos tu borrador. Vuelve a intentar cuando tengas red."/>}
          {needsSetup ? <>
            <Notice kind="pending" message={!shop?.clabe
              ? 'Agrega la CLABE de tu negocio para configurar CoDi.'
              : 'CoDi aún no está habilitado. Revisa la CLABE y la activación con Pey. Puedes practicar sin dinero.'}/>
            {onProfile && <Action secondary title="Revisar configuración" onPress={onProfile}/>}
          </> : demo ? <Text style={s.mode}>Destino Pey · Dinero real sin devolución</Text> :
            !shop && <Text style={s.mode}>Simulación · Sin cobros reales</Text>}
          {!!flow.warning && <Notice message={flow.warning}/>}
          <View style={[s.amountBlock,compact&&{paddingVertical:0}]}>
            <Text style={s.meta}>MXN</Text>
            <Text accessibilityLiveRegion="polite" numberOfLines={1} adjustsFontSizeToFit style={[s.amount,compact&&{fontSize:44}]}>{amount}</Text>
            <ScrollView horizontal keyboardShouldPersistTaps="handled" showsHorizontalScrollIndicator={false}
              style={{flexGrow:0}} contentContainerStyle={{alignItems:'center',gap:8}}>
              <Pressable accessibilityRole="button" accessibilityLabel={concept?'Editar concepto '+concept:'Agregar concepto'}
                style={[s.chip,{maxWidth:160}]} onPress={()=>{setDraft(concept);setStep('concept');}}>
                {!concept&&<Icon name="plus" size={18}/>}
                <Text numberOfLines={1} style={s.chipText}>{concept||'Concepto'}</Text>
              </Pressable>
              {suggestions(shop?.giro).map(label=><Pressable key={label} accessibilityRole="button" accessibilityState={{selected:concept===label}}
                onPress={()=>setConcept(concept===label?'':label)} style={[s.chip,{backgroundColor:concept===label?c.soft:c.subtle}]}>
                <Text style={s.chipText}>{label}</Text>
              </Pressable>)}
            </ScrollView>
            {limit&&<Text accessibilityRole="alert" style={s.mode}>Máximo $99,999.00. Corrige el importe para continuar.</Text>}
          </View>
          <View style={[s.pad,compact&&{gap:2}]}>
            {keys.map(row=><View key={row[0]} style={s.keyRow}>
              {row.map(key=><Pressable key={key} accessibilityRole="button"
                accessibilityLabel={key==='Borrar'?'Borrar último dígito':key==='.'?'Punto decimal':key}
                onPress={()=>{
                  touch('key');
                  if(key==='Borrar')setLimit(false);
                  else if(/^\d$/.test(key)&&(!input.includes('.')||input.split('.')[1].length<2)&&toCents(input+key)>9999900)setLimit(true);
                  setInput(value=>enterKey(value,key));
                }}
                style={({pressed})=>[s.key,!compact && s.largeKey,pressed && s.pressed,pressed&&motion&&{transform:[{scale:0.97}]}]}>
                {key==='Borrar'?<Icon name="erase" size={26} color={c.text}/>:<Text style={s.digit}>{key}</Text>}
              </Pressable>)}
            </View>)}
            <Pressable accessibilityRole="button" disabled={!input} onPress={()=>{setLimit(false);setInput('');}} style={s.clear}>
              <Text style={[s.meta,!!input && {color:c.primary}]}>Limpiar importe</Text>
            </Pressable>
          </View>
          <View style={s.actions}>
            <Action icon="Cobrar" title="Cobrar con CoDi" disabled={limit || toCents(input)<=0 || needsSetup || offline}
              onPress={()=>demo?setStep('preview'):void flow.start(toCents(input),concept)}/>
              <Action secondary icon="people" title="Dividir cuenta" disabled={limit||needsSetup||offline} onPress={()=>setStep('split')}/>
            {shop && <Action secondary title="Practicar sin dinero" onPress={()=>setPractice(true)}/>}
          </View>
        </>}

        {step==='input' && tab==='Cobrar' && (!!concept || !!input) &&
          <Action secondary title="Descartar borrador" onPress={reset}/>}

      </ScrollView>
      {step!=='preview' && nav}
      <Modal visible={step==='concept'} transparent animationType={motion?'slide':'none'} onRequestClose={back}>
        <KeyboardAvoidingView style={{flex:1,backgroundColor:'#19172488',justifyContent:'flex-start'}} behavior={Platform.OS==='ios'?'padding':'height'}>
          <Pressable accessibilityRole="button" accessibilityLabel="Cerrar sin guardar" style={{height:48}} onPress={back}/>
          <ScrollView style={{flexGrow:0,backgroundColor:c.background,borderRadius:20,marginHorizontal:8}} keyboardShouldPersistTaps="handled"
            contentContainerStyle={{padding:20,gap:16,paddingBottom:36}}>
            <Header title="Concepto" onBack={back}/>
            <Field label="Concepto opcional" placeholder="Mesa 4, pedido 23…" value={draft} onChangeText={setDraft} autoFocus
              maxLength={40} returnKeyType="done" onSubmitEditing={()=>{setConcept(draft.trim());back();}}/>
            <Action title="Guardar concepto" onPress={()=>{Keyboard.dismiss();setConcept(draft.trim());back();}}/>
          </ScrollView>
        </KeyboardAvoidingView>
      </Modal>
    </KeyboardAvoidingView>
  </SafeAreaView>;
}

const makeStyles=(c:Palette)=>StyleSheet.create({
  page:{flex:1,backgroundColor:c.background},
  flex:{flex:1},
  body:{flexGrow:1,alignSelf:'center',width:'100%',maxWidth:520,paddingHorizontal:l.margin,paddingTop:8,gap:8,paddingBottom:8},
  header:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:8,minHeight:l.target,flexWrap:'wrap'},
  brand:{fontSize:25,fontWeight:'800',letterSpacing:-0.8,color:c.primary},
  shop:{flexDirection:'row',alignItems:'center',justifyContent:'flex-end',gap:8,minHeight:l.target,flex:1,minWidth:96},
  name:{flexShrink:1,fontSize:16,color:c.text},
  mode:{alignSelf:'center',backgroundColor:c.warningSoft,paddingVertical:4,paddingHorizontal:12,borderRadius:16,textAlign:'center',color:c.pending,fontSize:14},
  amountBlock:{justifyContent:'center',paddingVertical:0},
  amount:{fontSize:52,fontWeight:'700',color:c.text,textAlign:'center',fontVariant:['tabular-nums'],letterSpacing:-1.2},
  meta:{fontSize:14,color:c.secondary,textAlign:'center'},
  pad:{gap:4,justifyContent:'center',flexGrow:1},
  chip:{flexDirection:'row',alignItems:'center',minHeight:48,gap:4,paddingHorizontal:12,borderRadius:16},
  chipText:{fontSize:16,fontWeight:'600',color:c.primary,flexShrink:1},
  keyRow:{flexDirection:'row',gap:8},
  key:{flex:1,backgroundColor:c.surface,minHeight:l.target,borderRadius:l.radius,alignItems:'center',justifyContent:'center'},
  largeKey:{minHeight:52},
  digit:{fontSize:30,color:c.text,fontWeight:'500'},
  pressed:{backgroundColor:c.soft},
  clear:{minHeight:l.target,alignSelf:'center',justifyContent:'center',paddingHorizontal:16},
  actions:{gap:4},
  navigation:{paddingBottom:6,paddingHorizontal:8,flexDirection:'row',borderTopWidth:1,borderColor:c.divider,paddingTop:8},
  tab:{flex:1,minHeight:52,alignItems:'center',justifyContent:'center',gap:4},
  tabRow:{flex:0,flexDirection:'row',gap:8,justifyContent:'flex-start',paddingHorizontal:16,paddingVertical:8},
});

const dayStyles=makeStyles(day);
const nightStyles=makeStyles(night);
