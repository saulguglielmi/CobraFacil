import {usePalette} from '../theme/usePalette';
import {colors as day,darkColors as night,type Palette} from '../theme/colors';
import {Progress,Success} from '../components/Experience';
import {feedback,touch} from '../services/feedback';
import {useCallback,useEffect,useRef,useState} from 'react';
import {Alert,AppState,BackHandler,KeyboardAvoidingView,Platform,ScrollView,StyleSheet,Text,View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {randomUUID} from 'expo-crypto';
import {Action,Header,Notice} from '../components/Controls';
import SplitDraft,{money,type Allocation} from '../components/SplitDraft';
import PaymentRequest from '../components/PaymentRequest';

import {partBalance,balance,type Payment,type Charge} from '../services/balance';
import {percent} from '../services/split';
import {supabase} from '../services/supabase';
import {useIndividual} from '../services/useIndividual';
import {simulated,type Ticket} from '../services/individual';
import type {Profile} from '../services/profile';

type Part={id:string;label:string;amount:number;points?:number;paid:boolean;ticket?:Ticket;locked?:boolean};
export type PracticeBill={id:string;name:string;total:number;parts:Part[];received:number;review?:boolean};
type Props={shop?:Profile;initial:string;concept:string;resumeId?:string;practiceBill?:PracticeBill;
  onPractice?:(bill:PracticeBill)=>void;onExit:(fresh:boolean)=>void};
type StoredPart={id:string;posicion:number;etiqueta:string;importe_centavos:number;puntos_base?:number};
type RecordBill={es_demo:boolean;id:string;total_centavos:number;concepto:string;estado:string;modo_division?:string;
  partes:StoredPart[];pagos:Payment[];solicitudes:Charge[]};

function fromRecord(data:RecordBill):PracticeBill {
  const parts=data.partes.sort((a,b)=>a.posicion-b.posicion).map(p=>{
    const info=partBalance(p,data.pagos,data.solicitudes);
    const req=info.pending;
    const label=p.etiqueta || 'Persona '+p.posicion;
    const ticket:Ticket|undefined=req && data.modo_division?{
      id:req.id,centavos:req.importe_centavos,concepto:label,estado:'incierta',demo:data.es_demo,parte:p.id,
    }:undefined;
    return {id:p.id,label,amount:p.importe_centavos,points:p.puntos_base,paid:!info.remaining,ticket,
      locked:!data.modo_division || data.solicitudes.some(r=>r.parte_id===p.id && ['expirada','cancelada'].includes(r.estado))};
  });
  return {id:data.id,name:data.concepto,total:data.total_centavos,parts,
    received:balance(data.total_centavos,data.pagos).collected,review:data.estado==='en_revision'};
}

export default function SplitBill({shop,initial,concept,resumeId,practiceBill,onPractice,onExit}:Props) {
  const c=usePalette();
  const s=c.dark?nightStyles:dayStyles;
  const practice=!shop;
  const flow=useIndividual(shop);
  const [bill,setBill]=useState(practiceBill);
  const [savedId,setSavedId]=useState(resumeId);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const version=useRef(0);
  const saving=useRef(false);
  const attempt=useRef({signature:'',id:''});
  const load=useCallback(async(id:string)=>{
    if(!shop||!supabase)return;
    const n=++version.current;
    const controller=new AbortController();
    const timer=setTimeout(()=>controller.abort(),15000);
    try {
      const {data,error}=await supabase.from('cuentas')
        .select('*,partes(*),solicitudes(id,parte_id,estado,importe_centavos),pagos(id,metodo,importe_centavos,parte_efectivo_id,solicitud_id,incidencia)')
        .eq('id',id).eq('comercio_id',shop.id).abortSignal(controller.signal).single<RecordBill>();
      if(n!==version.current)return;
      if(error||!data)throw Error();
      setBill(fromRecord(data));setError('');
    } catch {if(n===version.current)setError('No pudimos actualizar los pagos. Revisa tu conexión.');}
    finally {clearTimeout(timer);}
  },[shop]);

  useEffect(()=>{
    if(!savedId||practice||!supabase)return;
    const refresh=()=>{if(AppState.currentState==='active')void load(savedId);};
    void load(savedId);
    const listener=AppState.addEventListener('change',refresh);
    const channel=supabase.channel('division-'+savedId)
      .on('postgres_changes',{event:'*',schema:'public',table:'solicitudes',filter:'cuenta_id=eq.'+savedId},refresh)
      .on('postgres_changes',{event:'INSERT',schema:'public',table:'pagos',filter:'cuenta_id=eq.'+savedId},refresh)
      .subscribe(status=>{if(status==='SUBSCRIBED')refresh();});
    return ()=>{version.current++;listener.remove();void supabase?.removeChannel(channel);};
  },[savedId,practice,load]);

  function remember(next:PracticeBill) {
    setBill(next);onPractice?.(next);
  }
  async function save(allocation:Allocation) {
    if(saving.current||bill||savedId)return;
    const {total,points,shares}=allocation;
    const name=concept.trim()||'Cuenta dividida';
    if(practice){
      remember({id:randomUUID(),name,total,received:0,parts:shares.map((amount,i)=>({
        id:randomUUID(),label:'Persona '+(i+1),amount,paid:false,points:points?.[i],
      }))});
      return;
    }
    if(!supabase||!shop)return;
    const signature=JSON.stringify(allocation);
    if(attempt.current.signature!==signature)attempt.current={signature,id:randomUUID()};
    saving.current=true;setBusy(true);setError('');
    const controller=new AbortController();
    const timer=setTimeout(()=>controller.abort(),15000);
    try {
      const {data,error}=await supabase.rpc('dividir_codi',{
        intento:attempt.current.id,comercio:shop.id,detalle:name,total,personas:shares.length,puntos:points,
      }).abortSignal(controller.signal);
      if(error?.code==='PGRST202')return setError('División conectada pendiente de actualización. Usa Practicar sin dinero.');
      if(error||data!==attempt.current.id) throw Error();
      setSavedId(data);
    } catch {setError('No se confirmó el guardado. Revisa Pendientes antes de cambiar el reparto.');}
    finally {clearTimeout(timer);setBusy(false);saving.current=false;}
  }
  function collect(part:Part) {
    if(!bill||part.paid||part.locked||flow.active)return;
    if(part.ticket){flow.open(part.ticket);return;}
    if(!practice){
      const start=()=>void flow.start(part.amount,part.label,part.id);
      if(shop?.es_demo)Alert.alert('Cobrar '+money(part.amount)+' con CoDi',
        'Dinero real. El pago va a la cuenta de Pey y no se devuelve.',
        [{text:'Cancelar',style:'cancel'},{text:'Generar QR',onPress:start}]);
      else start();
      return;
    }
    touch('qr');
    const ticket={...simulated(part.id,part.amount,part.label,Date.now()),parte:part.id};
    remember({...bill,parts:bill.parts.map(p=>p.id===part.id?{...p,ticket}:p)});
    flow.open(ticket);
  }
  function simulatePart() {
    const t=flow.active;
    if(!practice||!bill||!t||t.estado!=='pendiente'||Date.now()>=(t.deadline??0))return;
    const part=bill.parts.find(p=>p.id===t.id);
    if(!part||part.paid)return;
    const received=bill.received+part.amount;
    const paid:Ticket={...t,estado:'confirmada',liquidada:received===bill.total,saldo:bill.total-received,imagen:null};
    remember({...bill,received,parts:bill.parts.map(p=>p.id===part.id?{...p,paid:true,ticket:paid}:p)});
    void feedback(t.id,t.centavos,'practice',received===bill.total,new Date().toISOString());
    flow.open(paid);
  }
  function back(){
    if(busy||flow.active?.estado==='generando')return;
    if(flow.active){flow.close();if(savedId)void load(savedId);return;}
    onExit(!!bill && !resumeId && !practiceBill);
  }
  useEffect(()=>{
    const sub=BackHandler.addEventListener('hardwareBackPress',()=>{back();return true;});
    return ()=>sub.remove();
  });
  const remaining=bill?bill.total-bill.received:0;
  return <SafeAreaView style={s.page}>
    <KeyboardAvoidingView style={s.page} behavior={Platform.OS==='ios'?'padding':undefined}>
      <ScrollView key={flow.active?.id || bill?.id || 'draft'} keyboardShouldPersistTaps="handled" contentContainerStyle={s.body}>
        {flow.active?<PaymentRequest key={flow.active.id} divided ticket={flow.active} shop={shop}
          flow={{...flow,simulate:simulatePart}} onBack={back} onNew={()=>onExit(true)}/> : <>
          <Header title={bill?'Cuenta dividida':'Dividir cuenta'} onBack={back}/>
          {practice && <Text style={s.practice}>Simulación · Sin dinero real</Text>}
          {!!error && <Notice message={error}/>}
          {!!flow.warning && <Notice message={flow.warning}/>}
          {flow.blocked && <Notice message="Este negocio todavía no puede recibir pagos con CoDi."/>}
          {shop?.es_demo && <Text style={s.practice}>Destino Pey · Dinero real sin devolución</Text>}
          {bill ? <>
            {bill.name!=='Cuenta dividida' && <Text style={s.text}>{bill.name}</Text>}
            {!remaining&&<Success/>}
            <Text style={s.text}>{money(bill.received)} de {money(bill.total)} cobrados</Text>
            <Progress value={bill.received/bill.total}/>
            <Text style={s.text}>{bill.parts.filter(p=>p.paid).length} de {bill.parts.length} personas pagaron</Text>
            <Text accessibilityLiveRegion="polite" style={[s.balance,!remaining&&{color:c.confirmed}]}>
              {remaining?'Faltan '+money(remaining):'✓ Cuenta liquidada'}
            </Text>
            {bill.review && <Notice kind="pending" message="Cuenta en revisión. Consulta los movimientos antes de continuar."/>}
            {bill.parts.map(p=><View key={p.id} style={s.row}>
              <View style={s.person}>
                <Text style={s.text}>{p.label}{p.points?' · '+percent(p.points)+' %':''}</Text>
                <Text style={s.value}>{money(p.amount)}</Text>
              </View>
              {p.paid?<Text style={s.paid}>✓ Pagado</Text>:
                p.locked||bill.review?<Text style={s.practice}>En revisión</Text>:
                <Action secondary title={p.ticket?'Ver QR':'Cobrar'} disabled={flow.blocked} onPress={()=>collect(p)}/>}
            </View>)}
            <Action title="Nuevo cobro" onPress={()=>onExit(true)}/>
          </> : savedId ? (!error && <Text style={s.text}>Abriendo cuenta…</Text>) : <>
            <SplitDraft initial={initial} busy={busy} save={save}/>

          </>}
          {!!savedId && <Action secondary title="Actualizar pagos" onPress={()=>void load(savedId)}/>}
        </>}
      </ScrollView>
    </KeyboardAvoidingView>
  </SafeAreaView>;
}
const makeStyles=(c:Palette)=>StyleSheet.create({
  page:{flex:1,backgroundColor:c.background},
  body:{width:'100%',maxWidth:520,alignSelf:'center',padding:20,gap:12},
  text:{fontSize:16,color:c.text},
  practice:{fontSize:14,color:c.pending},
  balance:{fontSize:26,color:c.text,fontWeight:'700'},
  row:{flexDirection:'row',flexWrap:'wrap',alignItems:'center',justifyContent:'space-between',gap:8,
    paddingVertical:12,borderBottomWidth:1,borderColor:c.divider},
  person:{flexGrow:1,gap:4},
  value:{fontSize:18,fontWeight:'600',color:c.text},
  paid:{padding:8,backgroundColor:c.successSoft,borderRadius:12,color:c.confirmed,fontSize:16,fontWeight:'600'},
});

const dayStyles=makeStyles(day);
const nightStyles=makeStyles(night);
