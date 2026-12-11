export const towns={Rankweil:[47.271,9.644],Dornbirn:[47.4125,9.7417],Bregenz:[47.5031,9.7471],Feldkirch:[47.237,9.598],Bludenz:[47.153,9.822],Hohenems:[47.361,9.687],Hard:[47.49,9.69],Wolfurt:[47.467,9.754]};
export function distance(a,b){const rad=Math.PI/180,p=(b[0]-a[0])*rad,q=(b[1]-a[1])*rad;const h=Math.sin(p/2)**2+Math.cos(a[0]*rad)*Math.cos(b[0]*rad)*Math.sin(q/2)**2;return 12742*Math.asin(Math.sqrt(Math.min(1,h)))}
export function clock(date=new Date()){let parts=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Vienna',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(date);let m=Object.fromEntries(parts.map(p=>[p.type,p.value]));return m.year+'-'+m.month+'-'+m.day+'T'+m.hour+':'+m.minute}
const fixedDays={'01-01':'Neujahr','01-06':'Heilige Drei Könige','05-01':'Staatsfeiertag','08-15':'Mariä Himmelfahrt','10-26':'Nationalfeiertag','11-01':'Allerheiligen','12-08':'Mariä Empfängnis','12-24':'Heiliger Abend','12-25':'Christtag','12-26':'Stefanitag','12-31':'Silvester'};
function easter(y){const a=y%19,b=Math.floor(y/100),c=y%100,d=Math.floor(b/4),e=b%4,f=Math.floor((b+8)/25),g=Math.floor((b-f+1)/3),h=(19*a+b-d-g+15)%30,i=Math.floor(c/4),k=c%4,l=(32+2*e+2*i-h-k)%7,m=Math.floor((a+11*h+22*l)/451),mo=Math.floor((h+l-7*m+114)/31),da=(h+l-7*m+114)%31+1;return Date.UTC(y,mo-1,da)}
function dayName(day){if(fixedDays[day.slice(5)])return fixedDays[day.slice(5)];const off=(Date.parse(day+'T00:00Z')-easter(Number(day.slice(0,4))))/86400000;return {1:'Ostermontag',39:'Christi Himmelfahrt',50:'Pfingstmontag',60:'Fronleichnam'}[off]||null}
// Feiertag am gewählten Tag; bis 5 Uhr zählt auch der Feiertag des Vorabends.
export function holiday(when){const [day,time]=when.split('T');const own=dayName(day);if(own||Number(time.slice(0,2))>=5)return own;const d=new Date(day+'T12:00Z');d.setUTCDate(d.getUTCDate()-1);return dayName(d.toISOString().slice(0,10))}
const allDay=a=>a.slots.length>0&&a.slots.every(s=>s[1]===0&&s[2]>=1440);
// Regelmäßige Öffnungszeiten gelten an Feiertagen nicht sicher; Events mit eigenem Termin und rund um die Uhr Offenes ausgenommen.
export function holidayNote(a,when){const h=holiday(when);return h&&!a.start&&!allDay(a)&&!a.closed?.includes(when.slice(0,10))&&!a.special?.[when.slice(0,10)]?h+': Zeiten und Preise können abweichen':''}
export function group(a,when,now=clock()){const [day,time]=when.split('T');const dt=new Date(day+'T12:00Z'),dow=dt.getUTCDay(),min=Number(time.slice(0,2))*60+Number(time.slice(3));dt.setUTCDate(dt.getUTCDate()-1);const prev=dt.toISOString().slice(0,10);
if(a.end&&(day>a.end||now.slice(0,10)>a.end)||a.start&&day<a.start)return -1;
const spPrev=a.special?.[prev];if(spPrev&&!a.closed?.includes(prev)&&spPrev.some(([s,e])=>min+1440>=s&&min+1440<e))return 0;
if(a.closed?.includes(day)||a.pauses?.some(([from,to])=>day>=from&&day<=to))return 2;
const sp=a.special?.[day];if(sp)return sp.some(([s,e])=>min>=s&&min<e)?0:2;
if(a.restDays?.includes(dow))return 2;
if(a.checked&&Date.parse(now.slice(0,10))-Date.parse(a.checked)>90*86400000)return 1;
if(a.category==='Draußen'&&(min<480||min>=1020))return 2;
if(a.id==='vorarlberg-museum'&&dow===4&&Number(day.slice(-2))<=7&&min>=1080&&min<1200)return 0;
if(!a.slots.length&&!a.partial?.length)return 1;
const hit=list=>(list||[]).some(([d,start,end])=>d===dow&&min>=start&&min<end||d===(dow+6)%7&&!a.closed?.includes(prev)&&min+1440>=start&&min+1440<end);
return hit(a.slots)?(holidayNote(a,when)?1:0):hit(a.partial)?1:2}
export function ordered(data,center,radius,when,filter=()=>true,current=clock()){return data.filter(filter).map(a=>({a,d:distance(center,[a.lat,a.lon]),g:group(a,when,current)})).filter(x=>x.g>=0&&x.d<=radius).sort((x,y)=>x.g-y.g||x.d-y.d)}
const euro=v=>v.toLocaleString('de-AT',Number.isInteger(v)?{maximumFractionDigits:0}:{minimumFractionDigits:2,maximumFractionDigits:2})+' €';
const share=(total,n)=>Math.ceil(Math.round(total*100)/n)/100;
const pick=(c,when)=>{const [day,time='12:00']=when.split('T'),d=new Date(day+'T12:00Z');let min=Number(time.slice(0,2))*60+Number(time.slice(3,5));if(min<300){d.setUTCDate(d.getUTCDate()-1);min+=1440}const dow=d.getUTCDay();return c.rates.filter(r=>(!r.days||r.days.includes(dow))&&(r.from==null||min>=r.from)&&(r.to==null||min<r.to))};
export function groupCost(a,n,when){n=Number(n);if(!Number.isInteger(n)||n<1)return null;const c=a.cost,head=n===1?'Für 1 Person':'Für '+n+' Personen';
if(!c)return {head,lines:['Gesamtpreis nicht berechenbar: Preis nicht bestätigt.'],note:''};
if(c.per==='free')return {head,lines:['0 € gesamt'],note:c.note||''};
if(c.per==='group'){const r=c.rates.find(x=>x.n===n),ns=c.rates.map(x=>x.n);return {head,lines:[r?'Ein Raum für '+n+': '+euro(r.amount)+' gesamt · '+euro(share(r.amount,n))+' pro Person':'Für '+n+' Personen kein Preis angegeben (ein Raum: '+Math.min(...ns)+'–'+Math.max(...ns)+' Personen).'],note:c.note||''}}
const rates=pick(c,when);if(!rates.length)return {head,lines:['Für diesen Zeitpunkt kein Preis angegeben.'],note:c.note||''};
if(c.per==='table-hour')return {head:head+' · ein Tisch, eine Stunde',lines:rates.map(r=>r.label+': '+euro(r.amount)+' gesamt · '+euro(share(r.amount,n))+' pro Person'),note:c.note||''};
return {head,lines:rates.map(r=>r.label+': '+euro(Math.round(r.amount*n*100)/100)+' gesamt · '+euro(r.amount)+' pro Person'),note:c.note||''}}
function openUntilRegular(a,when){const [day,time]=when.split('T');const dow=new Date(day+'T12:00Z').getUTCDay(),min=Number(time.slice(0,2))*60+Number(time.slice(3)),slots=a.slots||[];let end=null;
for(const [d,s,e] of slots){if(d===dow&&min>=s&&min<e)end=Math.max(end??0,e);else if(d===(dow+6)%7&&min+1440>=s&&min+1440<e)end=Math.max(end??0,e-1440)}
if(end===null)return null;for(let k=1;k<8&&end%1440===0&&end-min<1440;k++){const next=slots.filter(([d,s])=>d===(dow+k)%7&&s===0).map(x=>x[2]);if(!next.length)break;end=1440*k+Math.max(...next)}
const left=end-min;return left>=1440?null:{left,at:end%1440}}
export function openUntil(a,when){const [day,time]=when.split('T'),min=Number(time.slice(0,2))*60+Number(time.slice(3));const d=new Date(day+'T12:00Z');d.setUTCDate(d.getUTCDate()-1);const prev=d.toISOString().slice(0,10);const pv=a.special?.[prev]?.find(([s,e])=>min+1440>=s&&min+1440<e);if(pv)return {left:pv[1]-1440-min,at:pv[1]%1440};const sp=a.special?.[day];if(sp){const m=sp.find(([s,e])=>min>=s&&min<e);return m?{left:m[1]-min,at:m[1]%1440}:null}return openUntilRegular(a,when)}
const hm=m=>String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
const dur=m=>m<60?m+' min':Math.floor(m/60)+' h'+(m%60?' '+m%60+' min':'');
export function leftLabel(o){if(!o)return '';const until=o.at===0?'Mitternacht':hm(o.at)+' Uhr';return o.left<60?'Knapp: nur noch '+dur(o.left)+' bis '+until+' · ohne Anfahrt':'Noch '+dur(o.left)+' bis '+until+' · ohne Anfahrt'}
export function perPerson(a,n,when){const c=a.cost;if(!c)return null;if(c.per==='free')return 0;n=Number(n);if(c.per==='group'){if(Number.isInteger(n)&&n>=1){const r=c.rates.find(x=>x.n===n);return r?share(r.amount,n):null}return Math.min(...c.rates.map(r=>share(r.amount,r.n)))}const m=Math.min(...pick(c,when).map(r=>r.amount));if(!Number.isFinite(m))return null;if(c.per==='person')return m;return Number.isInteger(n)&&n>=1?share(m,n):null}
export function whenLabel(when){const [day,time]=when.split('T'),d=new Date(day+'T12:00Z');return ['So','Mo','Di','Mi','Do','Fr','Sa'][d.getUTCDay()]+' '+day.slice(8)+'.'+day.slice(5,7)+'., '+time.slice(0,5)+' Uhr'+(holiday(when)?' ('+holiday(when)+')':'')}
export function pollMessage(items,when,n,budget='',likes=null){const list=items.slice(0,10),letters=list.map((x,i)=>String.fromCharCode(65+i)),out=['Was machen wir? '+whenLabel(when),''];
list.forEach(({a,g},i)=>{out.push(letters[i]+') '+a.name+' · '+a.town,'   '+a.hook);if(likes?.get(a.id))out.push('   ♡ '+likes.get(a.id).join(', '));const c=groupCost(a,n,when),pp=perPerson(a,n,when),known=c&&!/nicht berechenbar|kein Preis/.test(c.lines[0]);out.push('   '+(known?c.lines[0]+' ('+c.head.replace(/^Für/,'für')+')':a.price));if(budget!==''&&budget!=null&&pp!=null&&pp>budget)out.push('   Über eurem Budget von '+euro(Number(budget))+' pro Person');const o=g===0?openUntil(a,when):null;if(o)out.push('   '+leftLabel(o));const hn=holidayNote(a,when);if(hn)out.push('   '+hn);else if(g===1)out.push('   Zeit oder Zugang vorher prüfen');if(g===2)out.push('   Laut veröffentlichten Zeiten zu diesem Zeitpunkt eher nicht');out.push('   '+a.url,'')});
out.push('Antwortet mit '+(letters.length>1?letters.slice(0,-1).join(', ')+' oder '+letters.at(-1):letters[0])+'.');return out.join('\n')}
export function cleanName(s){return String(s??'').replace(/[^\p{L}\p{N} .\-]/gu,'').replace(/\s+/g,' ').trim().slice(0,20)}
const same=(x,y)=>x.toLocaleLowerCase('de')===y.toLocaleLowerCase('de');
export function readPicks(params,known){const people=[];for(const part of String(params.get('wahl')||'').split(';').slice(0,12)){const i=part.indexOf(':'),name=cleanName(part.slice(0,i)),ids=[...new Set(part.slice(i+1).split(','))].filter(id=>known.has(id)).slice(0,10);if(i>0&&name&&ids.length&&!people.some(p=>same(p.name,name)))people.push({name,ids})}const town=params.get('ort')||'',km=Number(params.get('km')),when=params.get('wann')||'';return {people,frame:{town:Object.hasOwn(towns,town)?town:'',radius:Number.isInteger(km)&&km>0&&km<=60?km:0,when:/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(when)?when:''}}}
export function addPicks(people,name,ids){name=cleanName(name);const rest=people.filter(p=>!same(p.name,name)),own=[...new Set(ids)].slice(0,10);return name&&own.length?[...rest,{name,ids:own}].slice(-12):rest}
export function picksQuery(people,frame={}){const q=['wahl='+people.map(p=>encodeURIComponent(p.name)+':'+p.ids.join(',')).join(';')];if(frame.town)q.push('ort='+encodeURIComponent(frame.town));if(frame.radius)q.push('km='+frame.radius);if(frame.when)q.push('wann='+frame.when);return q.join('&')}
export function fans(people){const m=new Map();for(const p of people)for(const id of p.ids){if(!m.has(id))m.set(id,[]);m.get(id).push(p.name)}return m}
export function picksMessage(people,frame,link,data){const likes=fans(people),names=people.map(p=>p.name),where=[frame.town,frame.radius?frame.radius+' km':''].filter(Boolean).join(', ');const out=[(names.length>1?'Unsere Auswahl ('+names.join(', ')+')':'Meine Auswahl')+(frame.when?' für '+whenLabel(frame.when):'')+(where?' · '+where:'')+':',''];for(const [id,who] of [...likes].sort((x,y)=>y[1].length-x[1].length)){const a=data.find(x=>x.id===id);if(a)out.push('♡ '+a.name+' · '+a.town+(names.length>1?' ('+who.join(', ')+')':''))}out.push('','Als Karten ansehen und eigene Herzen dazugeben:',link);return out.join('\n')}
