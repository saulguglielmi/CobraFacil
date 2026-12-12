export type Payment = {
  id: string;
  metodo: 'efectivo' | 'codi';
  importe_centavos: number;
  parte_efectivo_id: string | null;
  solicitud_id: string | null;
  incidencia: string | null;
};

export type Charge = {
  id: string;
  parte_id: string;
  estado: string;
  importe_centavos: number;
};

export function balance(total: number, payments: Payment[]) {
  let cash = 0;
  let digital = 0;
  for (const payment of payments) {
    if (payment.incidencia !== null) continue;
    if (payment.metodo === 'efectivo') cash += payment.importe_centavos;
    else digital += payment.importe_centavos;
  }
  const collected = cash + digital;
  return { cash, digital, collected, remaining: total - collected };
}

export function partBalance<T extends Charge>(
  part: { id: string; importe_centavos: number },
  payments: Payment[],
  charges: T[],
) {
  const requests = charges.filter((row) => row.parte_id === part.id);
  const ids = new Set(requests.map((row) => row.id));
  const relevant = payments.filter((row) =>
    row.metodo === 'efectivo'
      ? row.parte_efectivo_id === part.id
      : !!row.solicitud_id && ids.has(row.solicitud_id)
  );
  const amounts = balance(part.importe_centavos, relevant);
  const pending = requests.find((row) => row.estado === 'pendiente' || row.estado === 'en_revision');
  const available = amounts.remaining - (pending?.importe_centavos ?? 0);
  return { ...amounts, pending, available };
}

export function canCollect(amount: number, available: number) {
  return Number.isSafeInteger(amount) && amount > 0 && amount <= available;
}
