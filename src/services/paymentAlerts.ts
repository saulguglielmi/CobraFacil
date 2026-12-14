import {feedback,prefs,settings} from './feedback';
import { createContext, useEffect, useState } from 'react';
import { AppState } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import type { SupabaseClient } from '@supabase/supabase-js';
import { createInbox, receiptLimit, type Receipt } from './paymentInbox';

export const ConfirmedPayments = createContext<ReadonlySet<string>>(new Set());

type State = { confirmed: Set<string>; receipt?: Receipt; dismiss?: () => void };

export function usePaymentAlerts(client: SupabaseClient, userId: string, shopId: string) {
  const [state, setState] = useState<State>(() => ({ confirmed: new Set() }));

  useEffect(() => {
    const legacyKey = 'pagos-vistos-' + userId;
    const storageKey = legacyKey + '-' + shopId;
    const ready = SecureStore.getItemAsync(storageKey)
      .then(value => value ?? SecureStore.getItemAsync(legacyKey))
      .catch(() => null).then(createInbox);
    const started=Date.now();
    let active = true;
    let foreground = AppState.currentState === 'active';
    let writing = Promise.resolve();

    async function refresh(paymentId?: string) {
      if (!active || !foreground) return;
      const inbox = await ready;
      const query = client.from('pagos')
        .select('id,solicitud_id,importe_centavos,registrado_en,cuentas!inner(concepto,estado,es_demo,comercios!inner(nombre,propietario_id))')
        .eq('cuentas.comercios.propietario_id', userId)
        .eq('cuentas.comercio_id', shopId)
        .eq('metodo', 'codi').not('webhook_validado_en', 'is', null)
        .is('incidencia', null).order('registrado_en', {ascending: false}).order('id');
      const recent = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
      const {data, error} = await (paymentId ? query.eq('id', paymentId)
        : query.gte('registrado_en', recent).limit(receiptLimit)).returns<Receipt[]>();
      if (!active || !foreground || error || !data?.length) return;

      function show(snapshot: ReturnType<typeof inbox.receive>) {
        const id = snapshot.receipt?.id;
        setState({...snapshot, dismiss: () => {
          if (!id || !active) return;
          const next = inbox.dismiss(id);
          writing = writing.then(() => SecureStore.setItemAsync(storageKey, next.stored))
            .catch(() => console.warn('No se pudo guardar el aviso leído.'));
          show(next);
        }});
      }
      await settings();
      if(!active || !foreground)return;
      for(const row of data.reverse()){
        if(row.solicitud_id && Date.parse(row.registrado_en)>=started)
          void feedback(row.id,row.importe_centavos,row.cuentas.es_demo?'demo':'real',row.cuentas.estado==='liquidada',row.registrado_en);
      }
      const snapshot=inbox.receive(data);
      show(prefs.alerts?snapshot:{...snapshot,receipt:undefined});
    }

    const channel = client.channel('pagos-' + userId + '-' + shopId)
      .on('postgres_changes', {event: 'INSERT', schema: 'public', table: 'pagos'},
        ({new: payment}) => { if (payment.id) void refresh(payment.id); })
      .subscribe(status => { if (status === 'SUBSCRIBED') void refresh(); });
    const subscription = AppState.addEventListener('change', next => {
      foreground = next === 'active';
      if (foreground) void refresh();
    });
    void refresh();
    // Recupera eventos perdidos si la red vuelve antes de que Realtime se reconecte.
    const fallback = setInterval(() => void refresh(), 60000);
    return () => {
      active = false;
      clearInterval(fallback);
      subscription.remove();
      void client.removeChannel(channel);
    };
  }, [client, userId, shopId]);

  return state;
}
