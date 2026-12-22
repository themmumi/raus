import {signalOn} from './signal.js';
// Schalter auf der Seite „Über raus.“: Zustimmung geben, zurücknehmen und Gemerktes löschen.
const read=()=>{try{const v=JSON.parse(localStorage.getItem('raus-ok'));return v&&typeof v==='object'?v:{}}catch{return {}}},say=t=>{document.querySelector('#okmeldung').textContent=t};
const drop=k=>{try{localStorage.removeItem(k)}catch{}};const stores={seen:['raus-seen'],count:['raus-zaehl']};
if(signalOn)for(const e of document.querySelectorAll('[data-signal]'))e.hidden=false;
for(const box of document.querySelectorAll('[data-ok]')){const k=box.dataset.ok;box.checked=read()[k]===true;box.onchange=()=>{try{localStorage.setItem('raus-ok',JSON.stringify({...read(),[k]:box.checked}));if(!box.checked)for(const s of stores[k]||[])drop(s);say(box.checked?'Erlaubt. Gilt ab dem nächsten Öffnen des Feeds.':'Ausgeschaltet, das Gemerkte ist gelöscht.')}catch{box.checked=!box.checked;say('Dein Browser erlaubt hier kein Speichern.')}}}
document.querySelector('#vergessen').onclick=()=>{drop('raus-seen');say('Gelöscht.')};
