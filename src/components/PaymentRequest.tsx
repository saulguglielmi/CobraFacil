import {supabase} from '../services/supabase';
import {usePalette} from '../theme/usePalette';
import {colors as day,darkColors as night,type Palette} from '../theme/colors';
import {Pressable} from 'react-native';
import {usePresentation,Success} from './Experience';
import {touch} from '../services/feedback';
import {useEffect,useMemo,useState} from 'react';
import {ActivityIndicator,Image,StyleSheet,Text,View} from 'react-native';
import Svg,{Path} from 'react-native-svg';
import qrcode from 'qrcode-generator';
import {Action,Header,Notice} from './Controls';

import {displayAmount} from '../services/amount';
import {visibleQr,type Ticket} from '../services/individual';
import type {useIndividual} from '../services/useIndividual';
import type {Profile} from '../services/profile';

export type Delivery = {imagen?:string; enlace?:string};

// Only the isolated practice view encodes a local string. Real QRs are Pey PNGs.
function PracticeQr({value}:{value:string}) {
  const {size,path}=useMemo(()=>{
    const qr=qrcode(0,'M');
    qr.addData(value);
    qr.make();
    const size=qr.getModuleCount();
    let path='';
    for(let y=0;y<size;y++) for(let x=0;x<size;x++){
      if(qr.isDark(y,x)) path+='M'+x+' '+y+'h1v1h-1Z';
    }
    return {size,path};
  },[value]);
  return <Svg width="100%" height="100%" viewBox={'0 0 '+size+' '+size} accessibilityLabel="QR de simulación sin valor bancario">
    <Path d={path} fill="#000000"/>
  </Svg>;
}

type Props={onCanceled?:()=>void;shop?:Profile; ticket:Ticket; flow:ReturnType<typeof useIndividual>; onNew:()=>void; onBack:()=>void; divided?:boolean};
export default function PaymentRequest({onCanceled,shop,ticket,flow,onNew,onBack,divided}:Props) {
  const colors=usePalette();
  const s=colors.dark?nightStyles:dayStyles;
  const [now,setNow]=useState(Date.now);
  const [broken,setBroken]=useState(false);
  const [canceling,setCanceling]=useState(false);
  const [working,setWorking]=useState(false);
  const [failure,fail]=useState('');
  async function cancel(){
    if(!onCanceled||working)return;
    if(!shop){onCanceled();return;}
    setWorking(true);
    try{
      if(!supabase)throw Error();
      const {data,error}=await supabase.rpc('cancelar_cobro',{negocio:shop.id,cuenta:null,recibido:0,solicitud:ticket.id});
      if(error||data!=='cancelada')throw Error();
      onCanceled();
    }catch{fail('No se pudo confirmar la cancelación. Revisa Pendientes antes de cobrar otra vez.');}
    finally{setWorking(false);setCanceling(false);}
  }
  const real=!!shop;
  const paid=ticket.estado==='confirmada'||flow.paid;
  const generating=ticket.estado==='generando';
  const expired=ticket.estado==='expirada'||(ticket.estado==='pendiente' && !!ticket.deadline && now>=ticket.deadline);
  const pending=ticket.estado==='pendiente' && !expired && !paid;
  const [large,enlarge]=useState(false);
  const [slow,setSlow]=useState(false);
  const display=!canceling&&pending && visibleQr(ticket,now) && !broken && !flow.offline;
  useEffect(()=>{
    if(!pending) return;
    const timer=setInterval(()=>setNow(Date.now()),1000);
    return ()=>clearInterval(timer);
  },[pending]);
  usePresentation(display);
  useEffect(()=>{
    if(!generating)return;
    const timer=setTimeout(()=>setSlow(true),6000);
    return ()=>clearTimeout(timer);
  },[generating]);
  const seconds=Math.max(0,Math.ceil(((ticket.deadline??now)-now)/1000));
  const title=paid?(real?'¡Pago recibido!':'Pago simulado'):generating?'Generando QR…':expired?'QR vencido':
    ticket.estado==='cancelada'?'Cobro cancelado':ticket.estado==='en_revision'?'En revisión':
    pending?'Cobro CoDi':'Resultado desconocido';
  return <>
    <Header title={title} onBack={generating?undefined:onBack}/>
    {paid&&<Success/>}
    <Text style={s.center}>{shop?.nombre || 'Práctica local'}</Text>
    <Text style={[s.amount,paid&&{color:colors.confirmed}]} adjustsFontSizeToFit numberOfLines={1}>
      {displayAmount((ticket.centavos/100).toFixed(2),true)}
    </Text>
    {!!ticket.concepto && <Text style={s.center}>{ticket.concepto}</Text>}
    {!real && <Notice kind="pending" message={display
      ? 'Simulación · Sin dinero real. Este código no permite pagar.'
      : 'Simulación · Sin dinero real.'}/>}
    {shop?.es_demo && <Notice kind="pending" message="Demo · Dinero real para la cuenta de prueba de Pey. Sin devolución."/>}
    {generating && <ActivityIndicator color={colors.primary}/>}
    {slow&&generating&&<Text style={s.center}>Seguimos preparando tu cobro. No lo repitas.</Text>}
    {display && <Pressable accessibilityRole="button" accessibilityLabel={large?'Reducir QR':'Ampliar QR'} onPress={()=>enlarge(!large)} style={[s.frame,large&&{width:'100%',maxWidth:480}]}>
      <View style={s.square}>
        {real ? <Image resizeMode="contain" style={s.image} onError={()=>setBroken(true)}
          accessibilityLabel="QR CoDi para escanear" source={{uri:'data:image/png;base64,'+ticket.imagen}}/>
          : <PracticeQr value={ticket.imagen!}/>}
      </View>
    </Pressable>}
    {display&&<View style={{flexDirection:'row',alignItems:'center',justifyContent:'center',gap:8,padding:8}}>
      <ActivityIndicator size="small" color={colors.pending}/>
      <Text style={{color:colors.pending,fontWeight:'600',fontSize:16}}>Esperando pago</Text>
      {real&&<Text style={{color:colors.secondary}}>{Math.floor(seconds/60)}:{String(seconds%60).padStart(2,'0')}</Text>}
    </View>}
    {display && real && <Text style={s.center}>Escanea el QR desde tu app bancaria compatible con CoDi</Text>}
    {!generating && <Text selectable style={s.reference}>Referencia · {ticket.referencia || ticket.id}</Text>}
    {paid ? <Text style={s.success}>{ticket.liquidada?'✓ Cuenta liquidada':'✓ Pago verificado'}</Text> :
      !generating && <>
        {flow.offline ? <Notice message="Aún no pudimos confirmar el pago. Revisa tu conexión"/> :
          ticket.actividad ? <Notice kind="pending" message="Pey reportó actividad. Esperamos la confirmación verificada."/> :
          expired ? <Notice kind="pending" message="Este código ya no se muestra. Verifica el estado antes de repetir la venta."/> :
          !display && !canceling && <Notice kind="pending" message="No vuelvas a cobrar esta venta hasta revisar su estado."/>}
        {!!flow.warning && <Notice message={flow.warning}/>}
        {real && ticket.estado!=='cancelada' && <Action title={flow.checking?'Consultando…':'Consultar estado'}
          disabled={flow.checking} secondary={display} onPress={flow.consult}/>}
        {!real && display && <Action title="Simular pago de prueba" onPress={flow.simulate}/>}
      </>}
    {paid && !!ticket.saldo && <Text style={s.center}>Faltan {displayAmount((ticket.saldo/100).toFixed(2),true)}</Text>}
    {!!failure&&!paid&&<Notice message={failure}/>}
    {onCanceled&&pending&&!ticket.actividad&&!flow.offline&&(canceling?<>
      <Notice kind="pending" message={real?'Dejarás de ver este QR. Si alguien lo guardó, puede pagarlo hasta que venza. Revisa tu banco antes de recibir efectivo.':'El cobro pasará a Canceladas en Movimientos.'}/>
      <Action disabled={working} title={working?'Cancelando…':'Confirmar cancelación'} onPress={cancel}/>
      <Action disabled={working} secondary title="Seguir cobrando" onPress={()=>setCanceling(false)}/>
    </>:<Action secondary title="Cancelar cobro" onPress={()=>setCanceling(true)}/>)}
    {divided && !generating && <Action title="Volver a la cuenta" secondary={!paid} onPress={onBack}/>}
    {!generating && (!canceling||paid) && <Action title="Nuevo cobro" secondary={divided || !paid} onPress={onNew}/>}
  </>;
}

const makeStyles=(colors:Palette)=>StyleSheet.create({
  center:{color:colors.text,fontSize:16,textAlign:'center'},
  amount:{fontVariant:['tabular-nums'],color:colors.text,fontSize:44,textAlign:'center',fontWeight:'700'},
  reference:{fontSize:14,color:colors.secondary,textAlign:'center'},
  success:{color:colors.confirmed,fontSize:18,textAlign:'center',fontWeight:'600'},
  frame:{backgroundColor:'#FFFFFF',borderColor:colors.soft,borderWidth:2,borderRadius:20,alignSelf:'center',width:'88%',maxWidth:360,padding:'9%'},
  square:{aspectRatio:1,width:'100%'},
  image:{width:'100%',height:'100%'},
});

const dayStyles=makeStyles(day);
const nightStyles=makeStyles(night);
