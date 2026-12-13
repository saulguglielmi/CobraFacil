export type Ticket = {
  id: string;
  centavos: number;
  concepto: string;
  estado: 'generando' | 'pendiente' | 'confirmada' | 'cancelada' | 'expirada' | 'en_revision' | 'incierta';
  demo: boolean;
  liquidada?: boolean;
  saldo?: number;
  parte?: string;
  imagen?: string | null;
  referencia?: string | null;
  vence?: string;
  ahora?: string;
  deadline?: number;
  actividad?: boolean;
};

export function parseTicket(data: Ticket | null, id: string, demo: boolean, started: number): Ticket {
  if (!data || data.id !== id || data.demo !== demo || !Number.isSafeInteger(data.centavos)
    || data.centavos <= 0 || !data.vence || !data.ahora ||
    !['pendiente','confirmada','cancelada','expirada','en_revision'].includes(data.estado)) {
    throw Error('Solicitud no verificable');
  }
  const deadline = started + Date.parse(data.vence) - Date.parse(data.ahora);
  if (!Number.isFinite(deadline)) throw Error('Vigencia no verificable');
  return {...data, deadline};
}

export function visibleQr(request: Ticket, now: number) {
  return request.estado === 'pendiente' && !request.actividad &&
    !!request.deadline && request.deadline > now && !!request.imagen;
}

export function mergeTicket(previous: Ticket, next: Ticket): Ticket {
  if (previous.id !== next.id || previous.estado === 'confirmada') return previous;
  if (next.estado === 'confirmada') return {...next, imagen:null};
  return {...next, actividad: previous.actividad || next.actividad};
}

export function simulated(id: string, centavos: number, concepto: string, now: number): Ticket {
  return {id,centavos,concepto,estado:'pendiente',demo:false,referencia:'PRUEBA-'+id.slice(0,8),
    imagen:'SIMULACION SIN VALOR BANCARIO '+id,deadline:now+600000};
}
