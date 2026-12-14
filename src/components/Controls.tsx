import {useEffect, useRef, useState} from 'react';
import {
  AccessibilityInfo, findNodeHandle, Pressable, StyleSheet, Text, TextInput, View,
  type TextInputProps,
} from 'react-native';
import Svg, {Path} from 'react-native-svg';
import {colors as c, layout as l} from '../theme/colors';

const paths = {
  Cobrar: 'M3 9V4h5m8 0h5v5M3 15v5h5m8 0h5v-5M8 9h3v3H8zm7 0h1m-1 4h1v2h-3m-5 1h2',
  Pendientes: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l3 2',
  Movimientos: 'M5 3l3 2 4-2 4 2 3-2v18l-3-2-4 2-4-2-3 2zM9 9h6m-6 5h4',
  back: 'M20 12H4m7-7-7 7 7 7',
  arrow: 'm9 6 6 6-6 6',
  erase: 'M9 5h12v14H9l-7-7zM12 10l4 4m0-4-4 4',
  people: 'M9 12a4 4 0 1 0 0-8 4 4 0 1 0 0 8M2 20a7 6 0 0 1 14 0M16 5a4 4 0 0 1 0 7m2 3q4 1 4 5',
  shop: 'M4 11v10h16V11M3 10l2-7h14l2 7q-3 4-6 0-3 4-6 0-3 4-6 0M10 21v-6h4v6',
  settings:'M3 7h5m4 0h9M3 17h10m4 0h4M8 7a2 2 0 1 0 4 0 2 2 0 1 0-4 0m5 10a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
  plus: 'M12 5v14M5 12h14',
  info: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 11v5m0-9v.5',
  ok: 'M4 12l5 5L20 6',
};
type SymbolName = keyof typeof paths;
export function Icon({name, color=c.primary, size=22}: {name: SymbolName; color?: string; size?: number}) {
  return <Svg accessible={false} width={size} height={size} viewBox="0 0 24 24">
    <Path d={paths[name]} stroke={color} strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} fill="none"/>
  </Svg>;
}

type ActionProps = {title: string; onPress: () => void; disabled?: boolean; secondary?: boolean; icon?: SymbolName};
export function Action({title, onPress, disabled, secondary, icon}: ActionProps) {
  const color = disabled ? c.secondary : secondary ? c.primary : c.background;
  return <Pressable accessibilityRole="button" accessibilityLabel={title} accessibilityState={{disabled: !!disabled}}
    disabled={disabled} onPress={onPress} style={({pressed}) => [
      s.action, !secondary && s.primary, disabled && !secondary && s.off, pressed && [s.press,{backgroundColor:secondary?c.soft:c.pressed}],
    ]}>
    {icon && <Icon name={icon} color={color}/>}
    <Text style={[s.actionText,{color}]}>{title}</Text>
  </Pressable>;
}

export function MenuRow({title, onPress, disabled, badge}: ActionProps & {badge?: string}) {
  return <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress}
    style={({pressed}) => [s.row, pressed && s.off]}>
    <Text style={s.rowTitle}>{title}</Text>
    {badge && <Text style={s.badge}>{badge}</Text>}
    <Icon name="arrow" size={18}/>
  </Pressable>;
}

export function Field({label, secret, ...props}: TextInputProps & {label:string; secret?:boolean}) {
  const [shown, show] = useState(false);
  const [focus, setFocus] = useState(false);
  return <View style={{gap:8}}>
    <Text style={s.label}>{label}</Text>
    <View style={[s.field, focus && {borderColor:c.accent, borderWidth:2, paddingHorizontal:11}]}>
      <TextInput {...props} style={s.input} accessibilityLabel={label} placeholderTextColor={c.secondary}
        secureTextEntry={secret && !shown} onFocus={()=>setFocus(true)} onBlur={()=>setFocus(false)}/>
      {secret && <Pressable accessibilityRole="button" accessibilityLabel={(shown?'Ocultar ':'Mostrar ')+label}
        onPress={()=>show(!shown)} style={s.toggle}>
        <Text style={{color:c.primary,fontSize:14}}>{shown?'Ocultar':'Mostrar'}</Text>
      </Pressable>}
    </View>
  </View>;
}

export function Notice({message, kind='error'}:{message:string; kind?:'error'|'pending'|'confirmed'}) {
  const ref = useRef<Text>(null);
  useEffect(()=>{
    if (!message || kind !== 'error') return;
    const frame = requestAnimationFrame(()=>{
      const id = findNodeHandle(ref.current);
      if (id) AccessibilityInfo.setAccessibilityFocus(id);
    });
    return ()=>cancelAnimationFrame(frame);
  },[message,kind]);
  if (!message) return null;
  return <View style={[s.notice,{backgroundColor:kind==='error'?c.errorSoft:kind==='confirmed'?c.successSoft:c.warningSoft}]}>
    <Icon name={kind==='confirmed'?'ok':'info'} size={20} color={c[kind]}/>
    <Text accessible ref={ref} accessibilityRole={kind==='error'?'alert':'text'} accessibilityLiveRegion="polite"
      style={{flex:1,fontSize:16,color:c[kind]}}>{message}</Text>
  </View>;
}

export function Header({title, onBack}: {title:string; onBack?:()=>void}) {
  return <View style={s.header}>
    {onBack && <Pressable accessibilityRole="button" accessibilityLabel="Volver" onPress={onBack} style={s.back}>
      <Icon name="back"/>
    </Pressable>}
    <Text accessibilityRole="header" style={s.heading}>{title}</Text>
  </View>;
}

const s=StyleSheet.create({
  header:{flexDirection:'row',alignItems:'center',minHeight:l.target},
  heading:{fontSize:26,fontWeight:'700',color:c.text,flex:1},
  back:{width:l.target,minHeight:l.target,justifyContent:'center'},
  action:{minHeight:l.target,flexDirection:'row',alignItems:'center',justifyContent:'center',gap:8,paddingVertical:8,paddingHorizontal:8,borderRadius:l.radius},
  primary:{backgroundColor:c.primary,minHeight:l.action},
  off:{backgroundColor:c.surface},
  press:{transform:[{scale:0.98}]},
  actionText:{fontSize:16,fontWeight:'600',textAlign:'center',flexShrink:1},
  row:{minHeight:56,paddingVertical:12,flexDirection:'row',alignItems:'center',gap:8,borderBottomWidth:1,borderColor:c.divider},
  rowTitle:{fontSize:16,color:c.text,flex:1},
  badge:{backgroundColor:c.warningSoft,padding:6,borderRadius:8,fontSize:14,color:c.pending},
  label:{fontSize:16,color:c.text},
  field:{flexDirection:'row',alignItems:'center',borderRadius:l.radius,borderWidth:1,borderColor:c.outline,paddingHorizontal:12,minHeight:l.action},
  input:{flex:1,fontSize:16,color:c.text,minHeight:l.target,paddingVertical:8},
  toggle:{minHeight:l.target,minWidth:l.target,justifyContent:'center',paddingLeft:8},
  notice:{padding:12,borderRadius:12,flexDirection:'row',alignItems:'flex-start',gap:8},
});
