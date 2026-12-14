import {feedback,touch} from './feedback';
import {useContext, useEffect, useRef, useState} from 'react';
import {AppState} from 'react-native';
import {randomUUID} from 'expo-crypto';
import {supabase} from './supabase';
import {ConfirmedPayments} from './paymentAlerts';
import {mergeTicket,parseTicket,simulated,type Ticket} from './individual';
import type {Profile} from './profile';

async function readTicket(negocio:string,intento:string) {
  if (!supabase) throw Error();
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),12000);
  try { return await supabase.rpc('estado_codi',{negocio,intento}).abortSignal(controller.signal); }
  finally {clearTimeout(timer);}
}

export function useIndividual(shop?:Profile) {
  const confirmed = useContext(ConfirmedPayments);
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [current, setCurrent] = useState('');
  const selected = useRef('');
  const [checking,setChecking] = useState(false);
  const [offline,setOffline] = useState(false);
  const [warning,setWarning] = useState('');
  const [blocked,setBlocked] = useState(false);
  const lock = useRef(false);
  const polling = useRef(false);
  const active = tickets.find(t=>t.id===current);

  function update(ticket:Ticket) {
    setTickets(rows=>rows.map(t=>t.id===ticket.id?mergeTicket(t,ticket):t));
  }
  function close() {
    selected.current='';
    setCurrent('');
    setWarning('');
    setOffline(false);
  }
  function open(ticket:Ticket) {
    setWarning('');
    setTickets(rows=>[ticket,...rows.filter(t=>t.id!==ticket.id)]);
    setOffline(false);
    selected.current=ticket.id;
    setCurrent(ticket.id);
  }
  async function start(centavos:number, concepto:string, parte?:string) {
    if (lock.current || current || blocked || centavos<1 || centavos>9999900 || !Number.isSafeInteger(centavos)) return;
    lock.current=true;
    const id=parte ?? randomUUID();
    const start=Date.now();
    let sent=false;
    const attempt:Ticket={id,centavos,concepto,parte,estado:'generando',demo:!!shop?.es_demo};
    setWarning('');
    open(attempt);
    try {
      if (!shop) {
        await new Promise(resolve=>setTimeout(resolve,250));
        touch('qr');
        update(simulated(id,centavos,concepto,Date.now()));
        return;
      }
      if (!supabase) throw Error();
      // Read-only protocol check. Never send a creation request to a legacy backend.
      const ready=await readTicket(shop.id,id);
      if (ready.error) {
        setCurrent('');
        setTickets(rows=>rows.filter(t=>t.id!==id));
        setWarning(ready.error.code==='PGRST202'?'El servidor aún no tiene habilitada la nueva versión de CoDi. Usa la práctica sin dinero.':'No pudimos verificar el servicio. Revisa tu conexión.');
        return;
      }
      sent=true;
      const {data,error}=await supabase.functions.invoke('crear-cobro',{
        body:{accion:parte?'parte':'crear',comercio:shop.id,intento:id,centavos,concepto},timeout:55000,
      });
      if(error) {
        const code=(await error.context?.json?.())?.error;
        if(['pendiente','codi_inactivo','datos','comercio','sesion','limite_demo'].includes(code)){
          setCurrent('');
          setTickets(rows=>rows.filter(t=>t.id!==id));
          if(code==='pendiente'||code==='codi_inactivo') setBlocked(true);
          else setWarning('No se pudo iniciar el cobro. Revisa tu sesión y el importe.');
          return;
        }
        throw error;
      }
      update(parseTicket(data,id,attempt.demo,start));
      touch('qr');
    } catch {
      touch('error');
      if (!sent) {
        close();
        setTickets(rows=>rows.filter(t=>t.id!==id));
        setWarning('No pudimos conectar. No se envió la solicitud.');
        return;
      }
      update({...attempt,estado:'incierta'});
      setOffline(true);
    } finally { lock.current=false; }
  }

  async function check(ticket:Ticket, provider=false) {
    if(!shop || !supabase || polling.current || ticket.estado==='generando') return;
    polling.current=true;
    if(provider) setChecking(true);
    const started=Date.now();
    try {
      const {data,error}=provider ? await supabase.functions.invoke('crear-cobro',{
        body:{accion:'consultar',comercio:shop.id,intento:ticket.id},timeout:30000,
      }) : await readTicket(shop.id,ticket.id);
      if (selected.current!==ticket.id) return;
      if(error) throw error;
      if (!data) {
        if(ticket.estado==='incierta') setWarning('Sin registro verificable. Conserva la referencia y consulta antes de repetir el cobro.');
        return;
      }
      update(parseTicket(data,ticket.id,shop.es_demo,started));
      setOffline(false);
      setWarning('');
    } catch {if(selected.current===ticket.id) setOffline(true);}
    finally {polling.current=false;setChecking(false);}
  }

  const paid = !!active && confirmed.has(active.id);
  useEffect(()=>{
    if (!shop || !active || !['pendiente','incierta','en_revision'].includes(active.estado)) return;
    const ticket=active;
    let stopped=false;
    let delay=5000;
    let timer:ReturnType<typeof setTimeout>;
    async function poll() {
      if(stopped) return;
      if(AppState.currentState==='active') await check(ticket);
      if(!stopped) {
        timer=setTimeout(poll,delay);
        delay=Math.min(30000,delay*2);
      }
    }
    const listener=AppState.addEventListener('change',state=>{
      if(state==='active') void check(ticket);
    });
    // Realtime can arrive during another request. Retry until the receipt is loaded.
    void poll();
    return ()=>{stopped=true;clearTimeout(timer);listener.remove();};
  },[shop?.id,active?.id,active?.estado,paid]);

  return {active, tickets, checking, warning, offline, blocked, start, close, open,
    consult:()=>active && check(active,true),
    simulate:()=>{
      if(!shop && active?.estado==='pendiente' && Date.now()<(active.deadline??0)){
        void feedback(active.id,active.centavos,'practice',true,new Date().toISOString());
        update({...active,estado:'confirmada',liquidada:true,imagen:null});
      }
    },
    paid,
  };
}
