import {usePalette} from '../theme/usePalette';
import {colors as day,darkColors as night,type Palette} from '../theme/colors';
import {Progress} from './Experience';
import {useState} from 'react';
import {Alert,Keyboard,Pressable,StyleSheet,Text,TextInput,View} from 'react-native';
import {Action,Field,Notice} from './Controls';

import {redistribute,maxPeople,basisPoints,defaultPercentages,equalShares,parseShare,percent,percentageShares} from '../services/split';
import {maxCents,displayAmount} from '../services/amount';

export type Allocation={total:number;shares:number[];points:number[]|null};
export const money=(n:number)=>displayAmount((n/100).toFixed(2),true);

export default function SplitDraft({initial,busy,save}:{initial:string;busy:boolean;save:(value:Allocation)=>void}) {
  const c=usePalette();
  const s=c.dark?nightStyles:dayStyles;
  const [input,setInput]=useState(initial);
  const [editing,setEditing]=useState(!parseShare(initial));
  const [count,setCount]=useState(2);
  const [digits,setDigits]=useState('2');
  const [custom,setCustom]=useState(false);
  const [last,setLast]=useState(0);
  const [dirty,setDirty]=useState(false);
  const [values,setValues]=useState(()=>defaultPercentages(2));
  const tooHigh=parseShare(input)>maxCents;
  const total=tooHigh?0:parseShare(input);
  const [automatic,setAutomatic]=useState(true);
  const points=values.map(basisPoints);
  const sum=points.reduce((a,b)=>a+b,0);
  const invalid=points.some(n=>n<=0);
  const shares=custom?percentageShares(total,points):equalShares(total,count);
  const ready=shares.length===count && Number(digits)===count;
  const summary='Asignado '+percent(sum)+' %'+(sum===10000?'':sum<10000?' · Falta '+percent(10000-sum)+' %':' · Sobran '+percent(sum-10000)+' %');
  function resize(n:number) {
    if (!Number.isInteger(n)||n<2||n>maxPeople) {setDigits(String(count));return;}
    const apply=()=>{
      setCount(n);setDigits(String(n));
      setValues(old=>{
        if(!dirty)return defaultPercentages(n);
        const next=Array.from({length:n},(_,i)=>old[i]??'');
        return automatic?(last<n?redistribute(next,last,next[last]):defaultPercentages(n)):next;
      });
    };
    if (dirty && n<count && values.slice(n).some(Boolean)){
      setDigits(String(count));
      Alert.alert('¿Quitar personas?','Se perderán los porcentajes de las últimas filas.',[
        {text:'Cancelar',style:'cancel'},{text:'Quitar',style:'destructive',onPress:apply},
      ]);
    } else apply();
  }
  return <>
    {editing ? <Field label="Importe total" autoFocus keyboardType="decimal-pad" value={input} editable={!busy}
      onChangeText={setInput} onSubmitEditing={()=>{if(total)setEditing(false);}}/> :
      <Text style={s.amount} numberOfLines={1} adjustsFontSizeToFit>{money(total)}</Text>}
    <Action secondary title={editing?'Listo':'Editar importe'} disabled={busy || (editing && !total)}
      onPress={()=>{Keyboard.dismiss();setEditing(!editing);}}/>
    <View style={s.segments}>
      {['Equitativo','Porcentaje'].map((name,i)=>{
        const selected=custom===(i===1);
        return <Pressable key={name} accessibilityRole="radio" disabled={busy} accessibilityState={{selected,checked:selected}}
          onPress={()=>setCustom(i===1)} style={[s.segment,selected && s.selected]}>
          <Text style={[s.text,selected&&s.accent]}>{name}</Text>
        </Pressable>;
      })}
    </View>
    <View style={s.row}>
      <Text style={s.person}>Personas (2–15)</Text>
      <Pressable style={s.adjust} accessibilityRole="button" accessibilityLabel="Quitar persona" disabled={busy||count<=2}
        onPress={()=>resize(count-1)}><Text style={s.symbol}>−</Text></Pressable>
      <TextInput accessibilityLabel="Número de personas" keyboardType="number-pad" selectTextOnFocus
        style={s.number} value={digits} editable={!busy} maxLength={2}
        onChangeText={v=>setDigits(v.replace(/\D/g,''))} onBlur={()=>{if(Number(digits)!==count)resize(Number(digits));}}/>
      <Pressable style={s.adjust} accessibilityRole="button" accessibilityLabel="Agregar persona" disabled={busy||count>=maxPeople}
        onPress={()=>resize(count+1)}><Text style={s.symbol}>+</Text></Pressable>
    </View>
    {!custom && ready && <Text style={[s.text,{color:c.primary,backgroundColor:c.subtle,padding:12,borderRadius:12}]}>{shares[0]===shares[count-1]?'Cada persona paga '+money(shares[0]):'Reparto exacto · '+money(shares[count-1])+' a '+money(shares[0])}</Text>}
    {custom && <Action secondary title={automatic?'Reparto automático · Cambiar a manual':'Reparto manual · Cambiar a automático'} onPress={()=>setAutomatic(!automatic)}/>}
    {custom && <Progress value={sum/10000}/>}
    {custom && <Text accessibilityLiveRegion="polite" style={[s.text,{color:ready?c.confirmed:c.pending}]}>{summary}</Text>}
    {!ready && <Notice kind="pending" message={tooHigh?'El máximo por cuenta es $99,999.00.':!total?'Ingresa el total para calcular el reparto.':
      Number(digits)!==count?'Indica entre 2 y 15 personas y termina la edición.':
      custom && invalid?'Cada porcentaje debe ser positivo, con hasta dos decimales.':
      custom && sum!==10000?'Los porcentajes deben sumar exactamente 100 %.':'Alguna parte queda en cero. Reduce las personas o ajusta el reparto.'}/>}
    {Array.from({length:count},(_,i)=><View key={i} style={s.row}>
      <Text style={s.person}>Persona {i+1}</Text>
      {custom && <>
        <TextInput accessibilityLabel={'Porcentaje persona '+(i+1)} style={s.number}
          editable={!busy} keyboardType="decimal-pad" selectTextOnFocus value={values[i]}
          onChangeText={v=>{setLast(i);setDirty(true);setValues(old=>automatic?redistribute(old,i,v):old.map((x,j)=>j===i?v:x));}}/>
        <Text style={s.text}>%</Text>
      </>}
      <Text style={s.money}>{ready?money(shares[i]):'—'}</Text>
    </View>)}
    {custom && <Action secondary title="Restablecer reparto" disabled={busy}
      onPress={()=>{setDirty(false);setValues(defaultPercentages(count));}}/>}
    {custom && count>5 && <Text style={s.text}>{summary}</Text>}
    <Action title={busy?'Guardando…':'Crear cuenta dividida'} disabled={!ready||busy}
      onPress={()=>{Keyboard.dismiss();save({total,shares,points:custom?points:null});}}/>
  </>;
}

const makeStyles=(c:Palette)=>StyleSheet.create({
  amount:{fontSize:44,fontWeight:'700',color:c.text,textAlign:'center'},
  text:{fontSize:16,color:c.text,textAlign:'center'},
  segments:{flexDirection:'row',backgroundColor:c.surface,borderRadius:12,padding:4},
  segment:{flex:1,minHeight:48,justifyContent:'center',borderRadius:10,paddingVertical:8},
  selected:{backgroundColor:c.soft,borderColor:c.primary,borderWidth:1},
  accent:{color:c.primary,fontWeight:'600'},
  row:{flexDirection:'row',flexWrap:'wrap',gap:8,alignItems:'center',paddingVertical:8,borderBottomWidth:1,borderColor:c.divider},
  person:{fontSize:16,color:c.text,flexGrow:1},
  number:{fontSize:16,color:c.text,width:76,minHeight:48,borderColor:c.outline,borderWidth:1,borderRadius:12,textAlign:'center',paddingHorizontal:8},
  adjust:{backgroundColor:c.subtle,borderRadius:24,minWidth:48,minHeight:48,alignItems:'center',justifyContent:'center'},
  symbol:{fontSize:24,color:c.primary},
  money:{minWidth:66,fontSize:16,textAlign:'right',color:c.text,fontVariant:['tabular-nums']},
});

const dayStyles=makeStyles(day);
const nightStyles=makeStyles(night);
