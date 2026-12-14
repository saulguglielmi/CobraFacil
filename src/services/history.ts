export type HistoryView = 'dia' | 'abiertas' | 'todas' | 'cobradas' | 'cerradas' | 'canceladas';
export const states = {
  pendiente: 'Pendiente',
  pago_parcial: 'Pago parcial',
  liquidada: 'Liquidada',
  en_revision: 'En revisión',
  cancelada: 'Cancelada',
  expirada: 'Expirada',
  cerrada: 'Cerrada con saldo',
  abandonada: 'Abandonada',
  confirmada: 'Confirmada',
} as const;
export type HistoryPayment = {
  id: string;
  importe: number;
  metodo: 'efectivo' | 'codi';
  fecha: string;
  valido: boolean;
  referencia: string | null;
  solicitud: string | null;
};
export type HistoryBill = {
  id: string;
  concepto: string;
  apertura: string;
  actividad: string;
  estado: keyof typeof states;
  total: number;
  recibido: number;
  pendiente: number;
  del_dia: number;
  retomable: boolean;
  cerrada?: boolean;
  cerrable?: boolean;
  cancelable?: boolean;
  pagos: HistoryPayment[];
  solicitudes: { id: string; estado: keyof typeof states; importe: number; referencia: string | null; recuperable?: boolean; parte?: string | null }[];
};
export type DayReport = {
  fecha: string;
  hoy: string;
  demo: boolean;
  efectivo: number;
  codi: number;
  pagos: number;
  liquidadas: number;
  abiertas: number;
  revision: number;
  por_cobrar: number;
  cantidad: number;
  cuentas: HistoryBill[];
};

export function moveDay(date: string, change: number) {
  const utc = new Date(date + 'T00:00:00Z');
  utc.setUTCDate(utc.getUTCDate() + change);
  return utc.toISOString().slice(0, 10);
}

export const shortDate = (date: string) => date.split('-').reverse().join('/');
export function pesos(cents: number) {
  const whole = Math.floor(cents / 100).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return '$' + whole + '.' + String(cents % 100).padStart(2, '0');
}

export function reportText(name: string, report: DayReport) {
  return [
    report.demo ? 'DEMOSTRACIÓN · Sin valor comercial' : 'Corte del día · Cobrafácil',
    name,
    shortDate(report.fecha) + ' · Ciudad de México',
    'Total recibido: ' + pesos(report.efectivo + report.codi) + ' MXN',
    'Pagos recibidos: ' + report.pagos,
    'Cuentas liquidadas: ' + report.liquidadas,
    report.fecha === report.hoy ? 'Jornada en curso. Totales al momento de la consulta.' : '',
  ].filter(Boolean).join('\n');
}

export function receiptText(name:string, bill:HistoryBill, payment:HistoryPayment) {
  if(!payment.valido || !bill.pagos.some(p=>p===payment) ||
      payment.metodo!=='codi' || !payment.referencia || !payment.solicitud) return null;
  return ['Cobrafácil · Comprobante CoDi',name,payment.fecha+' · Ciudad de México',
    'Cuenta '+bill.id, 'Pago '+payment.id, 'Referencia '+payment.referencia,
    'Recibido '+pesos(payment.importe)+' MXN'].join('\n');
}
