import type {Ticket} from '../services/individual';
import {SafeAreaView} from 'react-native-safe-area-context';
import { useEffect, useState, type ReactNode } from 'react';
import {
  AppState,
  Pressable,
  RefreshControl,
  ScrollView,
  Share,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { supabase } from '../services/supabase';
import { colors } from '../theme/colors';
import type { Profile } from '../services/profile';
import {
  type DayReport,
  type HistoryBill,
  type HistoryView,
  moveDay,
  pesos,
  reportText,
  shortDate,
  states,
} from '../services/history';
import SplitBill from './SplitBill';

const filters = {
  todos: 'Todos',
  efectivo: 'Efectivo',
  codi: 'CoDi',
  pendiente: 'Pendiente',
  pago_parcial: 'Pago parcial',
  liquidada: 'Liquidada',
  en_revision: 'En revisión',
  cancelada: 'Cancelada',
  expirada: 'Expirada',
};
const views: Record<HistoryView, string> = { dia: 'Del día', abiertas: 'Abiertas', todas: 'Todas' };

function Action({ title, onPress, selected, disabled }: {
  title: string;
  onPress: () => void;
  selected?: boolean;
  disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole='button'
      accessibilityState={{ selected, disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [s.action, selected && s.selected, (disabled || pressed) && s.dim]}
    >
      <Text style={[s.actionText, selected && {color:colors.background}]}>{title}</Text>
    </Pressable>
  );
}

function BillRow({ bill, daily, expanded, toggle, resume, onIndividual }: {
  bill: HistoryBill;
  daily: boolean;
  expanded: boolean;
  toggle: () => void;
  resume: () => void;
  onIndividual: (ticket:Ticket)=>void;
}) {
  const methods = [
    ...new Set(bill.pagos.filter((p) => p.valido).map((p) => p.metodo === 'codi' ? 'CoDi' : 'Efectivo')),
  ];
  return (
    <View style={s.bill}>
      <Pressable
        accessibilityRole='button'
        accessibilityState={{ expanded }}
        onPress={toggle}
        style={s.stack}
      >
        <View style={s.row}>
          <Text style={s.heading}>{bill.concepto}</Text>
          <Text style={s.heading}>{pesos(bill.total)}</Text>
        </View>
        <Text style={s.body}>{bill.actividad} · #{bill.id.slice(0, 8)}</Text>
        <Text style={[s.status, {color:bill.estado==='liquidada'?colors.confirmed:bill.estado==='en_revision'?colors.error:colors.pending}]}>
          {bill.estado==='liquidada'?'✓ ':bill.estado==='en_revision'?'! ':'◷ '}{states[bill.estado]}{methods.length ? ' · ' + methods.join(' + ') : ''}</Text>
        <Text style={s.body}>Recibido {pesos(bill.recibido)} · Pendiente {pesos(bill.pendiente)}</Text>
        {daily && bill.del_dia !== bill.recibido && (
          <Text style={s.body}>Recibido ese día {pesos(bill.del_dia)}</Text>
        )}
        <Text style={s.actionText}>{expanded ? 'Ocultar detalles ↑' : 'Ver detalles ↓'}</Text>
      </Pressable>
      {expanded && (
        <View style={s.stack}>
          <Text style={s.body}>Apertura · {bill.apertura}</Text>
          <Text selectable style={s.reference}>Cuenta · {bill.id}</Text>
          <Text style={s.heading}>Pagos de la cuenta</Text>
          {!bill.pagos.length && <Text style={s.body}>Sin pagos registrados.</Text>}
          {bill.pagos.map((payment) => (
            <View key={payment.id} style={s.detail}>
              <Text style={s.status}>
                {payment.metodo === 'codi' ? 'CoDi' : 'Efectivo'} · {pesos(payment.importe)}
              </Text>
              <Text style={s.body}>
                {payment.fecha} · {payment.valido ? 'Registrado' : 'En revisión · excluido del corte'}
              </Text>
              <Text selectable style={s.reference}>Pago · {payment.id}</Text>
              {payment.referencia && <Text selectable style={s.reference}>Pey · {payment.referencia}</Text>}
              {payment.solicitud && (
                <Text style={s.reference}>Solicitud · #{payment.solicitud.slice(0, 8)}</Text>
              )}
            </View>
          ))}
          {!!bill.solicitudes.length && <Text style={s.heading}>Solicitudes digitales</Text>}
          {bill.solicitudes.map((item) => (
            <View key={item.id} style={s.detail}>
              <Text style={s.body}>{states[item.estado]} · {pesos(item.importe)}</Text>
              <Text selectable style={s.reference}>Solicitud · {item.id}</Text>
              {item.referencia && <Text selectable style={s.reference}>Pey · {item.referencia}</Text>}
            </View>
          ))}
          {!bill.retomable && bill.solicitudes.filter(item=>['pendiente','en_revision'].includes(item.estado)).map(item=>
            <Action key={item.id} title="Consultar solicitud" onPress={()=>onIndividual({
              id:item.id,concepto:bill.concepto,centavos:item.importe,estado:'incierta',
              referencia:item.referencia,demo:false,
            })}/>)}
          {bill.retomable && <Action title='Retomar cuenta' selected onPress={resume} />}
        </View>
      )}
    </View>
  );
}

export default function SalesHistory({ shop, onBack, pending=false, navigation, onIndividual }: { onIndividual:(ticket:Ticket)=>void; pending?:boolean; navigation?:ReactNode; shop: Profile; onBack: () => void }) {
  const [date, setDate] = useState<string | null>(null);
  const [view, setView] = useState<HistoryView>(pending?'abiertas':'dia');
  const [filter, setFilter] = useState('todos');
  const [search, setSearch] = useState('');
  const [term, setTerm] = useState('');
  const [page, setPage] = useState(0);
  const [expanded, setExpanded] = useState('');
  const [report, setReport] = useState<DayReport>();
  const queryKey = JSON.stringify([shop.id, date, view, filter, term, page]);
  const [loadedKey, setLoadedKey] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refresh, setRefresh] = useState(0);
  const [resume, setResume] = useState('');
  const reload = () => setRefresh((n) => n + 1);
  function resetList() {
    setPage(0);
    setExpanded('');
  }
  function chooseDate(day: string | null) {
    setDate(day);
    setView('dia');
    setTerm('');
    setSearch('');
    setFilter('todos');
    resetList();
  }

  useEffect(() => {
    if (!supabase || resume) return;
    let active = true;
    setLoading(true);
    setError('');
    const controller = new AbortController();
    const timer = setTimeout(() => {
      active = false;
      controller.abort();
      setLoading(false);
      setError('La consulta está tardando. Revisa tu conexión e intenta de nuevo.');
    }, 18000);
    supabase.rpc('historial_comercial', {
      negocio: shop.id,
      fecha: date,
      vista: view,
      filtro: filter,
      buscar: term,
      pagina: page,
    }).abortSignal(controller.signal)
      .then(({ data, error }) => {
        if (!active) return;
        clearTimeout(timer);
        setLoading(false);
        if (error || !data || data.demo !== shop.es_demo) {
          setReport(undefined);
          setError('No se pudo consultar el historial. Comprueba tu conexión y vuelve a intentar.');
          return;
        }
        if (page > 0 && page * 20 >= data.cantidad) {
          setPage(0);
          return;
        }
        setLoadedKey(queryKey);
        setReport(data as DayReport);
      });
    return () => {
      active = false;
      clearTimeout(timer);
      controller.abort();
    };
  }, [date, view, filter, term, page, shop.id, shop.es_demo, refresh, resume, queryKey]);

  useEffect(() => {
    if (!supabase || resume) return;
    let timer: ReturnType<typeof setTimeout>;
    const update = () => {
      clearTimeout(timer);
      timer = setTimeout(() => setRefresh((n) => n + 1), 350);
    };
    const channel = supabase.channel('historial-' + shop.id)
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'cuentas',
        filter: 'comercio_id=eq.' + shop.id,
      }, update)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'solicitudes' }, update)
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') update();
      });
    const app = AppState.addEventListener('change', (state) => {
      if (state === 'active') update();
    });
    const clock = setInterval(() => {
      if (AppState.currentState === 'active') update();
    }, 60000);
    return () => {
      clearTimeout(timer);
      clearInterval(clock);
      app.remove();
      void supabase?.removeChannel(channel);
    };
  }, [shop.id, resume]);

  if (resume) {
    return (
      <SplitBill
        shop={shop}
        initial=''
        concept=''
        resumeId={resume}
        onExit={fresh => {setResume(''); if(fresh) onBack();}}
      />
    );
  }
  return (
    <SafeAreaView style={s.page}>
      <ScrollView
        keyboardShouldPersistTaps='handled'
        contentContainerStyle={s.container}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={reload} tintColor={colors.primary} />}
      >
        <View style={s.row}>
          <Text style={s.heading}>{shop.nombre}</Text>
          <Action title='Volver a cobrar' onPress={onBack} />
        </View>
        <Text accessibilityRole='header' style={s.title}>{pending?'Pendientes':'Movimientos'}</Text>
        {shop.es_demo && (
          <Text style={s.status}>
            Demo de Pey · Separada de tus ventas. Las simulaciones locales no se guardan.
          </Text>
        )}
        {!!error && (
          <>
            <Text accessibilityRole='alert' style={s.body}>{error}</Text>
            <Action title='Reintentar' onPress={reload} />
          </>
        )}
        {report && !pending && (
          <>
            <View style={s.row}>
              <Action
                title='‹ Anterior'
                disabled={loading}
                onPress={() => chooseDate(moveDay(report.fecha, -1))}
              />
              <Text style={s.heading}>{shortDate(report.fecha)}</Text>
              <Action
                title='Siguiente ›'
                disabled={loading || report.fecha === report.hoy}
                onPress={() => {
                  const next = moveDay(report.fecha, 1);
                  chooseDate(next === report.hoy ? null : next);
                }}
              />
            </View>
            <View style={s.panel}>
              <Text style={s.light}>
                {report.fecha === report.hoy ? 'Recibido hoy' : 'Recibido el ' + shortDate(report.fecha)}{' '}
                · MXN
              </Text>
              <Text style={s.amount} adjustsFontSizeToFit numberOfLines={1}>
                {pesos(report.efectivo + report.codi)}
              </Text>
              <View style={s.row}>
                <Text style={s.light}>Efectivo {pesos(report.efectivo)}</Text>
                <Text style={s.light}>CoDi {pesos(report.codi)}</Text>
              </View>
              <Text style={s.light}>{report.pagos} pagos · {report.liquidadas} cuentas liquidadas</Text>
            </View>
            <Text style={s.body}>
              Hora de Ciudad de México · {report.fecha === report.hoy ? 'Día en curso' : 'Día anterior'}
            </Text>
            <View style={s.row}>
              {date && <Action title='Hoy' onPress={() => chooseDate(null)} />}
              <Action title='Actualizar' onPress={reload} disabled={loading} />
              <Action
                title='Compartir corte'
                disabled={loading}
                onPress={() =>
                  Share.share({ message: reportText(shop.nombre, report) }).catch(() =>
                    setError('No se pudo compartir el corte.')
                  )}
              />
            </View>
            <Pressable
              accessibilityRole='button'
              style={s.bill}
              onPress={() => {
                setView('abiertas');
                setSearch('');
                setTerm('');
                setFilter('todos');
                resetList();
              }}
            >
              <Text style={s.heading}>Por cobrar ahora · {pesos(report.por_cobrar)}</Text>
              <Text style={s.body}>{report.abiertas} abiertas · {report.revision} en revisión</Text>
              <Text style={s.actionText}>Ver pendientes de todas las fechas →</Text>
            </Pressable>
          </>
        )}
        {pending && report && <Text style={s.heading}>Por cobrar ahora · {pesos(report.por_cobrar)}</Text>}
        {!pending && <>
        <Text accessibilityRole='header' style={s.heading}>Historial de ventas</Text>
        <View style={s.row}>
          {(Object.keys(views) as HistoryView[]).map((v) => (
            <Action
              key={v}
              title={views[v]}
              selected={view === v}
              onPress={() => {
                setView(v);
                setFilter('todos');
                resetList();
              }}
            />
          ))}
        </View>
        </>}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.chips}>
          {Object.entries(filters).filter(([key]) =>
            view !== 'abiertas' || !['liquidada', 'cancelada', 'expirada'].includes(key)
          ).map(([key, label]) => (
            <Action
              key={key}
              title={label}
              selected={filter === key}
              onPress={() => {
                setFilter(key);
                resetList();
              }}
            />
          ))}
        </ScrollView>
        <View style={s.row}>
          <TextInput
            style={s.input}
            accessibilityLabel='Buscar concepto o referencia'
            placeholder='Concepto o referencia'
            placeholderTextColor={colors.primary}
            value={search}
            maxLength={100}
            returnKeyType='search'
            onChangeText={setSearch}
            onSubmitEditing={() => {
              setTerm(search.trim());
              resetList();
            }}
          />
          <Action
            title='Buscar'
            onPress={() => {
              setTerm(search.trim());
              resetList();
            }}
          />
        </View>
        {!!term && (
          <Action
            title={'Quitar búsqueda · ' + term}
            onPress={() => {
              setTerm('');
              setSearch('');
              resetList();
            }}
          />
        )}
        {loading && loadedKey !== queryKey && (
          <Text accessibilityLiveRegion='polite' style={s.body}>Actualizando…</Text>
        )}
        {report && loadedKey === queryKey && (
          <>
            <Text style={s.body}>
              {report.cantidad
                ? report.cantidad + ' cuentas · Los filtros solo cambian la lista.'
                : 'No hay cuentas para esta consulta.'}
            </Text>
            {report.cuentas.map((bill) => (
              <BillRow
                key={bill.id}
                bill={bill}
                daily={view === 'dia'}
                expanded={expanded === bill.id}
                toggle={() => setExpanded(expanded === bill.id ? '' : bill.id)}
                onIndividual={onIndividual}
                resume={() => setResume(bill.id)}
              />
            ))}
            {report.cantidad > 20 && (
              <View style={s.row}>
                <Action title='Anterior' disabled={!page} onPress={() => setPage(page - 1)} />
                <Text style={s.body}>{page + 1} / {Math.ceil(report.cantidad / 20)}</Text>
                <Action
                  title='Siguiente'
                  disabled={(page + 1) * 20 >= report.cantidad}
                  onPress={() => setPage(page + 1)}
                />
              </View>
            )}
          </>
        )}
      </ScrollView>
      {navigation}
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.background },
  container: { width: '100%', maxWidth: 540, alignSelf: 'center', padding: 20, paddingBottom: 24, gap: 16 },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  chips: { gap: 8 },
  stack: { gap: 10 },
  title: { fontSize: 26, color: colors.secondary, fontWeight: '700' },
  heading: { fontSize: 17, color: colors.text, fontWeight: '700', flexShrink: 1 },
  body: { fontSize: 16, color: colors.text, lineHeight: 22 },
  reference: { fontSize: 14, color: colors.secondary, lineHeight: 20 },
  status: { fontSize: 16, fontWeight: '700', color: colors.primary },
  action: {
    borderRadius: 12,
    borderColor: colors.outline,
    borderWidth: 1,
    padding: 10,
    minHeight: 48,
    flexGrow: 1,
    justifyContent: 'center',
  },
  selected: { backgroundColor: colors.primary },
  dim: { opacity: 0.5 },
  actionText: { fontSize: 16, fontWeight: '700', textAlign: 'center', color: colors.primary },
  panel: { backgroundColor: colors.surface, borderRadius: 12, padding: 18, gap: 14 },
  light: { color: colors.text, fontSize: 16, fontWeight: '600' },
  amount: { color: colors.text, fontSize: 40, fontWeight: '700' },
  bill: { borderBottomWidth: 1, borderColor: colors.divider, paddingVertical: 16, gap: 10 },
  detail: { borderTopWidth: 1, borderColor: colors.divider, paddingTop: 10, gap: 6 },
  input: {
    minHeight: 50,
    borderColor: colors.outline,
    borderWidth: 1,
    borderRadius: 12,
    flex: 1,
    paddingHorizontal: 12,
    color: colors.text,
    fontSize: 16,
  },
});
