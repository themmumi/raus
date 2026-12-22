// Verbindung zum Zähl-Server. Ohne Adresse oder ohne Zustimmung wird nichts gezählt; fällt der Server aus, läuft der Feed normal weiter.
import {SIGNAL_URL} from './signal-config.js';
export const signalOn=!!SIGNAL_URL,emptyStand={km:{},hot:new Set(),known:new Set(),park:new Set(),plans:{}};
const KEY='raus-zaehl',ART=['s','o','m'];
export function dayBook(raw,day){const v=raw&&raw.day===day?raw:{};const b={day,sent:{}};for(const k of ART){b[k]=Array.isArray(v[k])?v[k].filter(x=>typeof x==='string'):[];b.sent[k]=Math.min(Number(v.sent?.[k])||0,b[k].length)}return b}
// Jede Karte zählt je Gerät und Tag höchstens einmal; wer öffnet oder merkt, hat sie auch gesehen.
export function note(b,kind,id){let neu=false;for(const k of kind==='s'?['s']:['s',kind])if(!b[k].includes(id)){b[k].push(id);neu=true}return neu}
export const unsent=b=>Object.fromEntries(ART.map(k=>[k,b[k].slice(b.sent[k])]));
const load=day=>{try{return dayBook(JSON.parse(localStorage.getItem(KEY)),day)}catch{return dayBook(null,day)}},store=b=>{try{localStorage.setItem(KEY,JSON.stringify(b))}catch{}};
export function tally(kind,id,day){if(!signalOn)return;const b=load(day);if(note(b,kind,id))store(b)}
export function flush(day){if(!signalOn||!navigator.sendBeacon)return;const b=load(day),d=unsent(b);if(!ART.some(k=>d[k].length))return;if(navigator.sendBeacon(SIGNAL_URL+'/zaehlen',JSON.stringify(d))){for(const k of ART)b.sent[k]=b[k].length;store(b)}}
const readPlans=p=>{const out={};for(const [day,m] of Object.entries(p&&typeof p==='object'?p:{}))if(/^\d{4}-\d{2}-\d{2}$/.test(day)&&m&&typeof m==='object')for(const [id,n] of Object.entries(m))if(Number.isInteger(n)&&n>=10)(out[day]??={})[id]=n;return out};
const set=l=>new Set(Array.isArray(l)?l.filter(x=>typeof x==='string'):[]);
export function readStand(v){const km={};for(const [id,n] of Object.entries(v?.km||{}))if(Number.isFinite(n))km[id]=Math.max(-3,Math.min(5,n));return {km,hot:set(v?.hot),known:set(v?.known),park:set(v?.park),plans:readPlans(v?.plans)}}
export async function fetchStand(){if(!signalOn)return null;try{const r=await fetch(SIGNAL_URL+'/stand',{signal:AbortSignal.timeout(6000),credentials:'omit'});return r.ok?readStand(await r.json()):null}catch{return null}}
// „Wir gehen hin“: je Tag ein eigener zufälliger Schlüssel, damit sich Pläne zurücknehmen, aber nicht über Tage verbinden lassen.
const HIN='raus-hin';export const cleanPlans=(v,day)=>Object.fromEntries(Object.entries(v&&typeof v==='object'&&!Array.isArray(v)?v:{}).filter(([d,x])=>/^\d{4}-\d{2}-\d{2}$/.test(d)&&d>=day&&/^[0-9a-f]{32}$/.test(x?.key)&&x.cards&&typeof x.cards==='object'));
export const myPlans=day=>{try{return cleanPlans(JSON.parse(localStorage.getItem(HIN)),day)}catch{return {}}};
export async function sendPlan(card,day,persons,today){const all=myPlans(today),mine=all[day]??={key:[...crypto.getRandomValues(new Uint8Array(16))].map(x=>x.toString(16).padStart(2,'0')).join(''),cards:{}};
// Schlüssel zuerst merken: bricht die Verbindung ab, lässt sich der Plan trotzdem noch zurücknehmen.
const keep=()=>localStorage.setItem(HIN,JSON.stringify(all));try{keep()}catch{return 'Dein Browser erlaubt hier kein Speichern.'}
try{const r=await fetch(SIGNAL_URL+'/hin',{method:'POST',credentials:'omit',body:JSON.stringify({card,day,persons,key:mine.key}),signal:AbortSignal.timeout(8000)});if(!r.ok)return (await r.json().catch(()=>({}))).fehler||'Das hat nicht geklappt.'}catch{return 'Keine Verbindung. Bitte später noch einmal.'}
if(persons)mine.cards[card]=persons;else delete mine.cards[card];if(!Object.keys(mine.cards).length)delete all[day];keep();return ''}
