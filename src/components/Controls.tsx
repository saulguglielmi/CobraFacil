import {usePalette} from '../theme/usePalette';
import {colors as day,darkColors as night,type Palette} from '../theme/colors';
import {useEffect, useRef, useState} from 'react';
import {
  AccessibilityInfo, findNodeHandle, Pressable, StyleSheet, Text, TextInput, View,
  type TextInputProps,
} from 'react-native';
import Svg, {Path} from 'react-native-svg';
import {layout as l} from '../theme/colors';

const paths = {
  Cobrar: 'M3 9V4h5m8 0h5v5M3 15v5h5m8 0h5v-5M8 9h3v3H8zm7 0h1m-1 4h1v2h-3m-5 1h2',
  Pendientes: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l3 2',
  Movimientos: 'M5 3l3 2 4-2 4 2 3-2v18l-3-2-4 2-4-2-3 2zM9 9h6m-6 5h4',
  back: 'M20 12H4m7-7-7 7 7 7',
  arrow: 'm9 6 6 6-6 6',
  erase: 'M9 5h12v14H9l-7-7zM12 10l4 4m0-4-4 4',
  people: 'M9 12a4 4 0 1 0 0-8 4 4 0 1 0 0 8M2 20a7 6 0 0 1 14 0M16 5a4 4 0 0 1 0 7m2 3q4 1 4 5',
  shop: 'M4 11v10h16V11M3 10l2-7h14l2 7q-3 4-6 0-3 4-6 0-3 4-6 0M10 21v-6h4v6',
  settings:'M10 2h4l.6 2.5 2 .9 2.2-1.2 2.6 3.6-1.8 1.9.3 2.2 2.1 1.3-1.3 4.1-2.6-.1-1.6 1.5-.2 2.6-4.3.7-1.2-2.3-2.1-.6-2.1 1.4-3-3.2 1.5-2.1-.6-2.1L2 12V8l2.6-.6L6 5.7 8.4 6z M8 12a4 4 0 1 0 8 0 4 4 0 1 0-8 0',
  search:'M3 10a7 7 0 1 0 14 0 7 7 0 1 0-14 0M15 15l6 6',
  plus: 'M12 5v14M5 12h14',
  info: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 11v5m0-9v.5',
  ok: 'M4 12l5 5L20 6',
};
type SymbolName = keyof typeof paths;
export function Icon({name, color, size=22}: {name: SymbolName; color?: string; size?: number}) {
  const c=usePalette();
  return <Svg accessible={false} width={size} height={size} viewBox="0 0 24 24">
    <Path d={paths[name]} stroke={color??c.primary} strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} fill="none"/>
  </Svg>;
}

type ActionProps = {title: string; onPress: () => void; disabled?: boolean; secondary?: boolean; icon?: SymbolName};
export function Action({title, onPress, disabled, secondary, icon}: ActionProps) {
  const c=usePalette();
  const s=c.dark?nightStyles:dayStyles;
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
  const c=usePalette();
  const s=c.dark?nightStyles:dayStyles;
  return <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress}
    style={({pressed}) => [s.row, pressed && s.off]}>
    <Text style={s.rowTitle}>{title}</Text>
    {badge && <Text style={s.badge}>{badge}</Text>}
    <Icon name="arrow" size={18}/>
  </Pressable>;
}

export function Field({label, secret, ...props}: TextInputProps & {label:string; secret?:boolean}) {
  const c=usePalette();
  const s=c.dark?nightStyles:dayStyles;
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
  const c=usePalette();
  const s=c.dark?nightStyles:dayStyles;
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
  const c=usePalette();
  const s=c.dark?nightStyles:dayStyles;
  return <View style={s.header}>
    {onBack && <Pressable accessibilityRole="button" accessibilityLabel="Volver" onPress={onBack} style={s.back}>
      <Icon name="back"/>
    </Pressable>}
    <Text accessibilityRole="header" style={s.heading}>{title}</Text>
  </View>;
}

const makeStyles=(c:Palette)=>StyleSheet.create({
  header:{flexDirection:'row',alignItems:'center',minHeight:l.target},
  heading:{fontSize:26,letterSpacing:-0.6,fontWeight:'700',color:c.text,flex:1},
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

const dayStyles=makeStyles(day);
const nightStyles=makeStyles(night);
