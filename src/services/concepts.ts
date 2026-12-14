export function suggestions(sector?:string|null) {
  const text=(sector||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  if(/caf|panad/.test(text))return ['Café','Pan','Desayuno','Bebidas'];
  if(/comida|restaur|taco|taquer|cocina|alimento/.test(text))return ['Alimentos','Bebidas','Para llevar','Menú del día'];
  if(/tienda|abarrot|mini.?super|mercado/.test(text))return ['Abarrotes','Bebidas','Fruta','Limpieza'];
  if(/belleza|barber|estetica/.test(text))return ['Corte','Peinado','Manicure','Servicio'];
  if(/taller|repar|servicio/.test(text))return ['Servicio','Reparación','Material','Mano de obra'];
  return ['Alimentos','Abarrotes','Servicio','Pedido'];
}
