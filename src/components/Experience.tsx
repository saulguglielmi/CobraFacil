import {usePalette,setDark} from '../theme/usePalette';
import {useEffect,useRef,useState} from 'react';
import {AccessibilityInfo,Animated,AppState,Platform,Switch,Text,View} from 'react-native';
import * as Brightness from 'expo-brightness';
import * as Wake from 'expo-keep-awake';
import {prefs,preview,settings,toggle} from '../services/feedback';

import {Action,Icon,Notice} from './Controls';

const labels={
  sound:'Sonido al recibir pagos',haptic:'Vibración y respuesta del teclado',
  voice:'Confirmación por voz',amount:'Leer el importe en voz alta',
  awake:'Mantener pantalla activa con el QR',bright:'Aumentar brillo al mostrar el QR',
  alerts:'Avisos dentro de la app',show:'Mostrar importe en avisos',
};
export function Preferences({standalone=false}:{standalone?:boolean}){
  const c=usePalette();
  const [open,show]=useState(standalone);
  const [values,set]=useState({...prefs});
  const [error,warn]=useState('');
  useEffect(()=>{void settings().then(set);},[open]);
  return <>
    {!standalone&&<Action secondary title={open?'Cerrar preferencias':'Preferencias de cobro'} onPress={()=>show(!open)}/>}
    {open&&<View style={{padding:16,borderRadius:16,gap:8,backgroundColor:c.surface}}>
      <View style={{flexDirection:'row',alignItems:'center',minHeight:48}}>
        <Text style={{flex:1,fontSize:17,fontWeight:'600',color:c.text}}>Modo oscuro</Text>
        <Switch accessibilityLabel="Modo oscuro" value={c.dark} onValueChange={v=>void setDark(v).catch(()=>warn('No se guardó el tema.'))}/>
      </View>
      {(Object.keys(labels) as (keyof typeof labels)[]).map(k=>
        (k==='amount'&&!values.voice)||(k==='show'&&!values.alerts)?null:
        <View key={k} style={{flexDirection:'row',gap:8,minHeight:48,alignItems:'center'}}>
          <Text style={{flex:1,color:c.text,fontSize:16}}>{labels[k]}</Text>
          <Switch accessibilityLabel={labels[k]} value={values[k]} trackColor={{true:c.primary}}
            onValueChange={()=>{warn('');void toggle(k).catch(()=>warn('No se guardó el ajuste. Intenta otra vez.'));set({...prefs});}}/>
        </View>)}
      <Text style={{color:c.secondary}}>En este dispositivo. La voz puede oírse en público. Se respetan el tamaño de texto y el movimiento reducido del sistema.</Text>
      <Action secondary title="Probar sonido" onPress={()=>{warn('');void preview(false).catch(()=>warn('Audio no disponible. Conservas el aviso visual.'));}}/>
      <Action secondary title="Probar voz" onPress={()=>{warn('');void preview(true).catch(()=>warn('Activa una voz en español en tu teléfono. Conservas el aviso visual.'));}}/>
      <Notice message={error}/>
    </View>}
  </>;
}

export function useMotion(){
  const [allowed,set]=useState(false);
  useEffect(()=>{
    const update=(reduced:boolean)=>set(!reduced);
    void AccessibilityInfo.isReduceMotionEnabled().then(update).catch(()=>{});
    const sub=AccessibilityInfo.addEventListener('reduceMotionChanged',update);
    return ()=>sub.remove();
  },[]);
  return allowed;
}
export function Progress({value}:{value:number}){
  const c=usePalette();
  const x=useRef(new Animated.Value(0)).current;
  const motion=useMotion();
  const percent=Math.round(Math.min(1,Math.max(0,value))*100);
  useEffect(()=>{
    const a=Animated.timing(x,{toValue:percent,duration:motion?300:0,useNativeDriver:false});
    a.start();return ()=>a.stop();
  },[percent,motion,x]);
  return <View accessibilityRole="progressbar" accessibilityValue={{now:percent,min:0,max:100}}
    style={{backgroundColor:c.soft,height:8,borderRadius:4,overflow:'hidden'}}>
    <Animated.View style={{height:8,borderRadius:4,backgroundColor:value===1?c.confirmed:c.primary,
      width:x.interpolate({inputRange:[0,100],outputRange:['0%','100%']})}}/>
  </View>;
}

export function Success(){
  const c=usePalette();
  const x=useRef(new Animated.Value(1)).current;
  const motion=useMotion();
  useEffect(()=>{
    if(!motion)return;
    x.setValue(0);
    const a=Animated.timing(x,{toValue:1,duration:450,useNativeDriver:Platform.OS!=='web'});
    a.start();return ()=>{a.stop();x.setValue(1);};
  },[motion,x]);
  return <Animated.View style={{alignSelf:'center',backgroundColor:c.successSoft,borderRadius:44,padding:20,
    transform:[{scale:x.interpolate({inputRange:[0,1],outputRange:[0.75,1]})}]}}>
    <Animated.View style={{opacity:x}}><Icon name="ok" size={48} color={c.confirmed}/></Animated.View>
  </Animated.View>;
}

// Serialize release and acquisition even when changing apps while reading brightness.
let screen=Promise.resolve();
export function usePresentation(visible:boolean){
  useEffect(()=>{
    if(!visible||Platform.OS==='web')return;
    let restore:number|undefined,awake=false;
    const change=(on:boolean)=>{
      screen=screen.then(async()=>{
        if(on){
          const options=await settings();
          if(options.awake&&!awake){await Wake.activateKeepAwakeAsync('qr').then(()=>{awake=true;}).catch(()=>{});}
          if(options.bright&&restore===undefined){
            restore=await Brightness.getBrightnessAsync();
            await Brightness.setBrightnessAsync(Math.max(restore,0.9));
          }
        }else{
          if(awake){await Wake.deactivateKeepAwake('qr').catch(()=>{});awake=false;}
          if(restore!==undefined){
            if(Platform.OS==='android')await Brightness.restoreSystemBrightnessAsync();
            else await Brightness.setBrightnessAsync(restore);
            restore=undefined;
          }
        }
      }).catch(()=>{});
    };
    change(AppState.currentState==='active');
    const listener=AppState.addEventListener('change',s=>change(s==='active'));
    return ()=>{listener.remove();change(false);};
  },[visible]);
}
