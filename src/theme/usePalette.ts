import {useSyncExternalStore} from 'react';
import * as Storage from 'expo-secure-store';
import {colors,darkColors} from './colors';

let dark=false;
let changed=false;
const listeners=new Set<()=>void>();
function subscribe(update:()=>void){
  listeners.add(update);
  return ()=>{listeners.delete(update);};
}
const notify=()=>listeners.forEach(fn=>fn());
void Storage.getItemAsync('cf-dark').then(value=>{
  if(!changed){dark=value==='1';notify();}
}).catch(()=>{});
let writing=Promise.resolve();
export function setDark(on:boolean){
  changed=true;
  dark=on;
  notify();
  writing=writing.catch(()=>{}).then(()=>Storage.setItemAsync('cf-dark',on?'1':'0'));
  return writing;
}
export function usePalette(){
  return useSyncExternalStore(subscribe,()=>dark?darkColors:colors);
}
