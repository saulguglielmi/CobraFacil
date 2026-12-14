import {Receipt,Sections} from './Receipt';
import {usePalette} from '../theme/usePalette';
import {colors as day,darkColors as night,type Palette} from '../theme/colors';
import {useEffect,useState} from 'react';
import {StyleSheet,Text,View} from 'react-native';
import type {PracticeBill} from '../screens/SplitBill';
import type {Ticket} from '../services/individual';
import {pesos} from '../services/history';

import {Action,Notice} from './Controls';

type Props={
  canceled:string[];cancel:(id:string)=>void;
  pending:boolean; bills:PracticeBill[]; tickets:Ticket[]; closed:string[];
  resume:(bill:PracticeBill)=>void; open:(ticket:Ticket)=>void; close:(id:string)=>void;
};

export function PracticeHistory({canceled,cancel,pending,bills,tickets,closed,resume,open,close}:Props) {
  const c=usePalette();
  const s=c.dark?nightStyles:dayStyles;
  const [now,setNow]=useState(Date.now);
  const [section,choose]=useState('Con pagos');
  const archive=section==='Cerradas';
  const [confirm,setConfirm]=useState('');
  useEffect(()=>{
    const timer=setInterval(()=>setNow(Date.now()),5000);
    return ()=>clearInterval(timer);
  },[]);
  const rows=[
    ...bills.map(b=>({id:b.id,name:b.name,total:b.total,received:b.received,
      parts:b.parts,details:()=>resume(b)})),
    ...tickets.map(t=>({id:t.id,name:t.concepto||'Cobro',total:t.centavos,
      received:t.estado==='confirmada'?t.centavos:0,
      parts:[{label:'Pago',ticket:t,paid:t.estado==='confirmada',amount:t.centavos}],
      details:()=>open(t)})),
  ];
  const list=rows.filter(r=>pending ? !canceled.includes(r.id)&&!closed.includes(r.id)&&r.total>r.received :
    archive?closed.includes(r.id):section==='Canceladas'?canceled.includes(r.id):r.received>0);
  return <>
    <Notice kind="pending" message="Simulación · Los movimientos se descartan al salir de la práctica."/>
    {!pending&&<Sections items={['Con pagos','Cerradas','Canceladas']} selected={section} change={choose}/>}
    {!!list.length&&<View style={{padding:16,borderRadius:16,backgroundColor:c.subtle}}>
      <Text style={s.body}>{pending?'Por cobrar':section==='Canceladas'?'Total cancelado':'Recibido en práctica'} · {list.length} {list.length===1?'cuenta':'cuentas'}</Text>
      <Text style={{color:c.primary,fontWeight:'700',fontSize:32}}>{pesos(list.reduce((n,r)=>n+(pending?r.total-r.received:section==='Canceladas'?r.total:r.received),0))}</Text>
    </View>}
    {!list.length && <Text style={s.body}>{pending?'¡Estás al día! No tienes cobros pendientes.':archive?'Aquí verás cuentas con pagos que cerraste antes de cobrar el total.':section==='Canceladas'?'Aquí verás los cobros cancelados sin pagos.':'Aún no has recibido pagos.'}</Text>}
    {list.map(r=>{
      const outstanding=r.total-r.received;
      const archived=closed.includes(r.id)||canceled.includes(r.id);
      const active=r.parts.some(p=>p.ticket && !p.paid && (p.ticket.deadline??Infinity)>now);
      const status=canceled.includes(r.id)?'Cancelada':archived?(r.received?'Cerrada con saldo':'Abandonada'):
        !outstanding?'Liquidada':r.received?'Pago parcial':active?'Esperando pago':'Pendiente';
      return <View style={s.bill} key={r.id}>
        <Text style={s.title}>{pesos(r.total)} · {r.name}</Text>
        <Text style={s.body}>{status}</Text>
        <Receipt total={r.total} received={r.received} closed={archived}/>
        {r.parts.filter(p=>p.paid).map(p=><Text key={p.label} style={s.paid}>
          ✓ {p.label} · {pesos(p.amount)} · {p.ticket?.referencia}
        </Text>)}
        {!archived && <Action title={outstanding?'Retomar cuenta':'Ver detalle'} onPress={r.details}/>}
        {pending && active && <Text style={s.body}>El QR sigue vigente. La cuenta se conserva en Pendientes.</Text>}
        {pending && (confirm===r.id ? <>
          <Notice kind="pending" message={'Se conservará lo recibido y quedarán '+pesos(outstanding)+' sin cobrar.'}/>
          <Action title={r.received?"Confirmar cierre":"Confirmar cancelación"} onPress={()=>{if(r.received)close(r.id);else cancel(r.id);setConfirm('');}}/>
          <Action secondary title="Volver" onPress={()=>setConfirm('')}/>
        </> : <Action secondary title={r.received?'Cerrar seguimiento':'Cancelar cobro'} onPress={()=>setConfirm(r.id)}/>)}
      </View>;
    })}
  </>;
}
const makeStyles=(c:Palette)=>StyleSheet.create({
  row:{flexDirection:'row',justifyContent:'center',gap:8,flexWrap:'wrap'},
  bill:{gap:8,paddingVertical:16,borderBottomWidth:1,borderColor:c.divider},
  title:{fontSize:18,fontWeight:'600',color:c.text},
  body:{fontSize:16,color:c.secondary},
  paid:{fontSize:15,color:c.confirmed},
});

const dayStyles=makeStyles(day);
const nightStyles=makeStyles(night);
