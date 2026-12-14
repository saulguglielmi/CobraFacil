import {useState} from 'react';
import {Modal,Pressable,ScrollView,StatusBar} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {usePalette} from '../theme/usePalette';
import {Action,Header,Icon} from './Controls';
import {Preferences,useMotion} from './Experience';

export function Settings(){
  const c=usePalette();
  const [open,set]=useState(false);
  const motion=useMotion();
  return <>
    <Pressable accessibilityRole="button" accessibilityLabel="Configuración" onPress={()=>set(true)}
      style={({pressed})=>({width:48,height:48,borderRadius:24,alignItems:'center',justifyContent:'center',backgroundColor:pressed?c.soft:c.subtle})}>
      <Icon name="settings" size={26}/>
    </Pressable>
    {open&&<Modal visible animationType={motion?'slide':'none'} onRequestClose={()=>set(false)}>
      <SafeAreaView style={{flex:1,backgroundColor:c.background}}>
        <StatusBar barStyle={c.dark?'light-content':'dark-content'}/>
        <ScrollView contentContainerStyle={{padding:20,gap:12}}>
          <Header title="Configuración" onBack={()=>set(false)}/>
          <Preferences standalone/>
          <Action title="Listo" onPress={()=>set(false)}/>
        </ScrollView>
      </SafeAreaView>
    </Modal>}
  </>;
}
