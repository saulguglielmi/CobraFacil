import {requireOptionalNativeModule} from 'expo';
﻿import {AppState} from 'react-native';
import * as Haptics from 'expo-haptics';
import * as Speech from 'expo-speech';
import * as Storage from 'expo-secure-store';
import {createAudioPlayer,setAudioModeAsync} from 'expo-audio';
import {freshPayment,phrase} from './feedbackPolicy';

// Android media volume is independent of ringer mode. Expo Go lacks this module.
const policy=requireOptionalNativeModule<{mode:()=>number}>('SoundPolicy');
const mode=()=>policy?.mode()??2;
const defaults={sound:true,haptic:true,voice:false,amount:false,awake:true,bright:false,alerts:true,show:true};
export const prefs={...defaults};
const key='cf-preferencias-v1';
const ready=Storage.getItemAsync(key).then(raw=>{
  if(raw)Object.assign(prefs,JSON.parse(raw));
}).catch(()=>{});
export async function settings(){await ready;return {...prefs};}
let writes=Promise.resolve();
export function toggle(k:keyof typeof prefs){
  prefs[k]=!prefs[k];
  const value=JSON.stringify(prefs);
  writes=writes.catch(()=>{}).then(()=>Storage.setItemAsync(key,value));
  return writes;
}
export function touch(kind:'key'|'qr'|'error'|'success'){
  if(!prefs.haptic||mode()===0||AppState.currentState!=='active')return;
  const job=kind==='key'?Haptics.selectionAsync():kind==='qr'?Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light):
    Haptics.notificationAsync(kind==='error'?Haptics.NotificationFeedbackType.Error:Haptics.NotificationFeedbackType.Success);
  void job.catch(()=>{});
}
const tones={pay:require('../../assets/pago.wav'),complete:require('../../assets/completa.wav'),practice:require('../../assets/practica.wav')};
let queue=Promise.resolve();
const active=()=>AppState.currentState==='active';
async function tone(which:keyof typeof tones){
  if(mode()!==2)return;
  await setAudioModeAsync({playsInSilentMode:false,shouldPlayInBackground:false,allowsRecording:false});
  if(!active())return;
  const player=createAudioPlayer(tones[which]);
  try{
    await new Promise<void>(done=>{
      const timer=setTimeout(done,1800);
      player.addListener('playbackStatusUpdate',s=>{if(s.didJustFinish){clearTimeout(timer);done();}});
      player.play();
    });
  }finally{player.remove();}
}
async function speak(text:string){
  if(mode()!==2)return;
  if(!(await Speech.getAvailableVoicesAsync()).some(v=>/^es[-_]/i.test(v.language)))throw Error();
  if(!active())return;
  await new Promise<void>((resolve,reject)=>{
    const timer=setTimeout(()=>{void Speech.stop();reject(Error());},12000);
    const done=()=>{clearTimeout(timer);resolve();};
    Speech.speak(text,{language:'es-MX',onDone:done,onStopped:done,onError:()=>{clearTimeout(timer);reject(Error());}});
  });
}
function enqueue(job:()=>Promise<void>){
  const next=queue.then(job);
  queue=next.catch(()=>{});
  return next;
}
export function preview(voice:boolean){
  if(mode()!==2)return Promise.reject(Error());
  return enqueue(()=>voice?speak(phrase(18000,'practice',prefs.amount)):tone('pay'));
}
export function feedback(id:string,cents:number,mode:'practice'|'demo'|'real',complete:boolean,time:string){
  const now=Date.now();
  return enqueue(async()=>{
    await ready;
    const key='cf-sonidos-v1';
    const seen=(await Storage.getItemAsync(key)||'').split(',').filter(Boolean);
    if(!freshPayment(id,time,seen,now))return;
    await Storage.setItemAsync(key,[...seen,id].slice(-32).join(','));
    if(!active())return;
    touch('success');
    if(prefs.sound)await tone(mode==='practice'?'practice':complete?'complete':'pay').catch(()=>{});
    if(prefs.voice&&active())await speak(phrase(cents,mode,prefs.amount));
  }).catch(()=>{ /* El recibo visual sigue disponible sin audio. */ });
}
