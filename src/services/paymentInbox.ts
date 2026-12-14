export type Receipt = {
  id: string;
  solicitud_id: string;
  importe_centavos: number;
  registrado_en: string;
  cuentas: { concepto?:string; estado?:string; es_demo: boolean; comercios: { nombre: string } };
};

// 32 UUID caben incluso en dispositivos que limitan SecureStore a 2 KB por valor.
export const receiptLimit = 32;

export function createInbox(stored: string | null) {
  const acknowledged = new Set((stored || '').split(',').filter(Boolean));
  const pending = new Map<string, Receipt>();
  const confirmed = new Set<string>();

  function snapshot() {
    return { confirmed: new Set(confirmed), receipt: pending.values().next().value };
  }

  function receive(rows: Receipt[]) {
    for (const row of rows) {
      if (!row.solicitud_id || confirmed.has(row.solicitud_id)) continue;
      confirmed.add(row.solicitud_id);
      if (!acknowledged.has(row.id)) pending.set(row.id, row);
    }
    return snapshot();
  }

  function dismiss(id: string) {
    if (pending.delete(id)) acknowledged.add(id);
    return { ...snapshot(), stored: Array.from(acknowledged).slice(-receiptLimit).join(',') };
  }

  return { receive, dismiss };
}
