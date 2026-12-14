import {Pressable,Text,View} from 'react-native';
import {usePalette} from '../theme/usePalette';
import {pesos} from '../services/history';
import {Icon} from './Controls';
import {Progress} from './Experience';

export function Receipt({total,received,closed=false,review=false}:{total:number;received:number;closed?:boolean;review?:boolean}){
  const c=usePalette();
  const rest=Math.max(0,total-received);
  return <View style={{padding:16,borderRadius:16,gap:12,backgroundColor:c.surface}}>
    <View style={{flexDirection:'row',alignItems:'center',gap:8}}>
      <Icon name={review?'info':closed?'Movimientos':rest?'Pendientes':'ok'} color={closed?c.secondary:review||rest?c.pending:c.confirmed}/>
      <Text style={{fontWeight:'700',fontSize:17,color:c.text,flex:1}}>
        {review?'Revisa este pago':closed?(received?'Cuenta cerrada':'Sin pago'):rest?'Por cobrar':'Pago completo'}
      </Text>
    </View>
    <Progress value={total?received/total:0}/>
    <View style={{flexDirection:'row',flexWrap:'wrap',gap:12}}>
      {[[closed?'Recibido':'Ya pagaron',received,c.confirmed],[closed?'Sin cobrar':'Falta',rest,closed?c.secondary:rest?c.pending:c.secondary]].map(([label,value,color])=>
        <View key={String(label)} style={{flexGrow:1,gap:4}}>
          <Text style={{fontSize:15,color:c.secondary}}>{label}</Text>
          <Text style={{fontSize:21,fontWeight:'700',fontVariant:['tabular-nums'],color:String(color)}}>{pesos(Number(value))}</Text>
        </View>)}
    </View>
  </View>;
}

export function Sections({items,selected,change}:{items:string[];selected:string;change:(item:string)=>void}){
  const c=usePalette();
  return <View style={{flexDirection:'row',flexWrap:'wrap',gap:4}}>
    {items.map(item=><Pressable key={item} accessibilityRole="tab" accessibilityState={{selected:selected===item}}
      onPress={()=>change(item)} style={({pressed})=>({minHeight:48,flexBasis:items.length===4?'47%':undefined,flexGrow:1,justifyContent:'center',paddingHorizontal:8,
        borderRadius:12,backgroundColor:pressed||selected===item?c.soft:c.surface})}>
      <Text style={{textAlign:'center',fontWeight:'600',fontSize:15,color:selected===item?c.primary:c.secondary}}>{item}</Text>
    </Pressable>)}
  </View>;
}
