export type Profile = {
  id: string;
  es_demo: boolean;
  nombre: string;
  giro: string | null;
  clabe: string | null;
};

export function validateProfile(name: string, sector: string, clabe: string) {
  if (!name.trim()) return 'Escribe el nombre del negocio.';
  if (!sector.trim()) return 'Escribe el giro comercial.';
  if (!clabe) return '';
  if (!/^[0-9]{18}$/.test(clabe) || /^0+$/.test(clabe)) return 'La CLABE debe tener 18 dígitos válidos.';
  const sum = [...clabe.slice(0, 17)].reduce(
    (total, digit, i) => total + Number(digit) * [3, 7, 1][i % 3], 0,
  );
  return (sum + Number(clabe[17])) % 10 === 0 ? '' : 'Revisa el dígito verificador de la CLABE.';
}
