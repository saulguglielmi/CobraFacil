export function phrase(cents:number, mode:'practice'|'demo'|'real', amount:boolean) {
  const intro=mode==='practice'?'Pago simulado':mode==='demo'?'Pago de demostración':'Pago recibido';
  if(!amount)return intro+'.';
  const pesos=Math.floor(cents/100), rest=cents%100;
  const parts=[];
  if(pesos)parts.push(pesos===1?'un peso':pesos+' pesos');
  if(rest)parts.push(rest===1?'un centavo':rest+' centavos');
  return intro+' de '+parts.join(' con ')+'.';
}

export function freshPayment(id:string, timestamp:string, seen:string[], now:number) {
  const age=now-Date.parse(timestamp);
  return !!id && !seen.includes(id) && age>=-5000 && age<30000;
}
