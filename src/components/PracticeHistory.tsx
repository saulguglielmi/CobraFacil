import {useEffect,useState} from 'react';
import {StyleSheet,Text,View} from 'react-native';
import type {PracticeBill} from '../screens/SplitBill';
import type {Ticket} from '../services/individual';
import {pesos} from '../services/history';
import {colors as c} from '../theme/colors';
import {Action,Notice} from './Controls';

type Props={
  pending:boolean; bills:PracticeBill[]; tickets:Ticket[]; closed:string[];
  resume:(bill:PracticeBill)=>void; open:(ticket:Ticket)=>void; close:(id:string)=>void;
};

export function PracticeHistory({pending,bills,tickets,closed,resume,open,close}:Props) {
  const [now,setNow]=useState(Date.now);
  const [archive,setArchive]=useState(false);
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
  const list=rows.filter(r=>pending ? !closed.includes(r.id)&&r.total>r.received :
    archive?closed.includes(r.id):r.received>0);
  return <>
    <Notice kind="pending" message="Simulación · Los movimientos se descartan al salir de la práctica."/>
    {!pending && <View style={s.row}>
      <Action title="Con pagos" secondary={archive} onPress={()=>setArchive(false)}/>
      <Action title="Cerradas" secondary={!archive} onPress={()=>setArchive(true)}/>
    </View>}
    {!!list.length&&<View style={{padding:16,borderRadius:16,backgroundColor:c.subtle}}>
      <Text style={s.body}>{pending?'Por cobrar':'Recibido en práctica'} · {list.length} {list.length===1?'cuenta':'cuentas'}</Text>
      <Text style={{color:c.primary,fontWeight:'700',fontSize:32}}>{pesos(list.reduce((n,r)=>n+(pending?r.total-r.received:r.received),0))}</Text>
    </View>}
    {!list.length && <Text style={s.body}>{pending?'¡Estás al día! No tienes cobros pendientes.':'Todavía no hay operaciones en esta vista.'}</Text>}
    {list.map(r=>{
      const outstanding=r.total-r.received;
      const archived=closed.includes(r.id);
      const active=r.parts.some(p=>p.ticket && !p.paid && (p.ticket.deadline??Infinity)>now);
      const status=archived?(r.received?'Cerrada con saldo':'Abandonada'):
        !outstanding?'Liquidada':r.received?'Pago parcial':active?'Esperando pago':'Pendiente';
      return <View style={s.bill} key={r.id}>
        <Text style={s.title}>{pesos(r.total)} · {r.name}</Text>
        <Text style={s.body}>#{r.id.slice(0,8)} · {status}</Text>
        <Text style={s.body}>Recibido {pesos(r.received)} · {archived?'Sin cobrar':'Faltan'} {pesos(outstanding)}</Text>
        {r.parts.filter(p=>p.paid).map(p=><Text key={p.label} style={s.paid}>
          ✓ {p.label} · {pesos(p.amount)} · {p.ticket?.referencia}
        </Text>)}
        {!archived && <Action title={outstanding?'Retomar cuenta':'Ver detalle'} onPress={r.details}/>}
        {pending && active && <Text style={s.body}>El QR sigue vigente. La cuenta se conserva en Pendientes.</Text>}
        {pending && !active && (confirm===r.id ? <>
          <Notice kind="pending" message={'Se conservará lo recibido y quedarán '+pesos(outstanding)+' sin cobrar.'}/>
          <Action title="Confirmar cierre" onPress={()=>{close(r.id);setConfirm('');}}/>
          <Action secondary title="Volver" onPress={()=>setConfirm('')}/>
        </> : <Action secondary title={r.received?'Cerrar seguimiento':'Marcar abandonada'} onPress={()=>setConfirm(r.id)}/>)}
      </View>;
    })}
  </>;
}
const s=StyleSheet.create({
  row:{flexDirection:'row',justifyContent:'center',gap:8,flexWrap:'wrap'},
  bill:{gap:8,paddingVertical:16,borderBottomWidth:1,borderColor:c.divider},
  title:{fontSize:18,fontWeight:'600',color:c.text},
  body:{fontSize:16,color:c.secondary},
  paid:{fontSize:15,color:c.confirmed},
});
