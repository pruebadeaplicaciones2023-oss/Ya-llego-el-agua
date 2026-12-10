'use strict';
const $=id=>document.getElementById(id), sectors=[['manta','Manta Centro','Downtown Manta'],['tarqui','Tarqui','Tarqui'],['esteros','Los Esteros','Los Esteros'],['eloyalfaro','Eloy Alfaro','Eloy Alfaro'],['sanmateo','San Mateo','San Mateo'],['demo','Zona de prueba','Demo area']];
const words={
es:{brand:'Ya llegó el agua',heading:'¿Ya llegó el agua?',intro:'Entérate de lo que reportan tus vecinos en Manta. No necesitas abrir la llave a cada rato.',sectorTitle:'Tu sector',sectorHelp:'Elige la zona donde estás; no pedimos tu dirección.',sectorLabel:'Sector de Manta',question:'¿Hay agua en tu vivienda?',yes:'Ya llegó',no:'Sigo sin agua',privacy:'Sin cuenta, dirección ni GPS. Una lectura por navegador y sector.',statusTitle:'Así está tu sector',refresh:'Actualizar',wet:'Ya tienen agua',dry:'Siguen sin agua',range:'Reportes de las últimas 2 horas. El suministro puede variar entre viviendas.',timeline:'Últimos reportes',community:'COMUNIDAD',disclaimer:'Información comunitaria, no es un aviso oficial de EPAM.',demoNote:'Aquí puedes probar sin cambiar los reportes de un sector real.',none:'Sin reportes recientes',some:'Vecinos reportan que volvió',missing:'Vecinos reportan falta de agua',mixed:'Reportes mixtos',empty:'Todavía no hay reportes recientes para esta zona.',loading:'Consultando reportes…',fail:'No pudimos consultar los reportes. Intenta actualizar.',saved:'Tu reporte quedó registrado.',slow:'Espera unos segundos antes de volver a reportar.',error:'No pudimos guardar tu reporte. Vuelve a intentar.',demoSaved:'Reporte de prueba registrado.',updated:'Último reporte: ',rowYes:'Ya me llegó el agua',rowNo:'Sigo sin agua',save:'Enviando reporte…'},
en:{brand:'Is the water back?',heading:'Is the water back?',intro:'See what neighbors are reporting in Manta without checking the tap over and over.',sectorTitle:'Your neighborhood',sectorHelp:'Pick the area where you’re staying. No address needed.',sectorLabel:'Area in Manta',question:'Do you have running water?',yes:'Water is back',no:'Still no water',privacy:'No account, address or GPS. One current report per browser and area.',statusTitle:'Around your area',refresh:'Refresh',wet:'Water is back',dry:'Still without water',range:'Reports from the last 2 hours. Service can vary between buildings.',timeline:'Latest reports',community:'COMMUNITY',disclaimer:'Community reports, not an official EPAM notice.',demoNote:'Try reporting here without changing the status for a real neighborhood.',none:'No recent reports',some:'Neighbors report water is back',missing:'Neighbors report no running water',mixed:'Mixed reports',empty:'No recent reports for this area yet.',loading:'Checking reports…',fail:'Could not load reports. Try refreshing.',saved:'Your report has been recorded.',slow:'Wait a few seconds before reporting again.',error:'Your report was not saved. Please try again.',demoSaved:'Demo report recorded.',updated:'Last report: ',rowYes:'My water is back',rowNo:'Still no water',save:'Sending report…'}
};
function safeGet(key){try{return localStorage.getItem(key)}catch{return null}}
function safeSet(key,value){try{localStorage.setItem(key,value)}catch{}}
let lang=safeGet('agua-lang')||(/^en\b/i.test(navigator.language||'')?'en':'es');
if(!words[lang])lang='es';
let sector=new URLSearchParams(location.search).get('sector')||safeGet('agua-sector')||'manta';
if(!sectors.some(s=>s[0]===sector))sector='manta';
let device=safeGet('agua-device'); if(!device){device=crypto.randomUUID();safeSet('agua-device',device)}
let snapshot=null, loadError=false, stamp=0, feedback='', sending=false, optionLang='';
const tr=key=>words[lang][key]||key;
function fmt(date){return new Intl.DateTimeFormat(lang==='en'?'en-EC':'es-EC',{timeZone:'America/Guayaquil',month:'short',day:'numeric',hour:'numeric',minute:'2-digit'}).format(new Date(date))}
function render(){
 document.documentElement.lang=lang;document.title=tr('heading')+' · Manta';
 for(const node of document.querySelectorAll('[data-i]'))node.textContent=tr(node.dataset.i);
 for(const code of ['es','en'])$(code).setAttribute('aria-pressed',String(lang===code));
 if(optionLang!==lang){$('sector').replaceChildren(...sectors.map(v=>new Option(v[lang==='es'?1:2],v[0],false,v[0]===sector)));optionLang=lang}
 $('sector').value=sector;
 $('demo-note').hidden=sector!=='demo';$('feedback').textContent=feedback?tr(feedback):'';
 $('yes').disabled=$('no').disabled=sending;
 const a=Number(snapshot?.with_water||0),b=Number(snapshot?.without_water||0),n=a+b;
 $('wet').textContent=snapshot?a:'—';$('dry').textContent=snapshot?b:'—';
 $('state').dataset.kind=a&&b?'mixed':a?'wet':b?'dry':'none';
 $('status').textContent=tr(loadError?'fail':!snapshot?'loading':a&&b?'mixed':a?'some':b?'missing':'none');
 $('updated').textContent=snapshot?.updated_at?tr('updated')+fmt(snapshot.updated_at):'';
 const bars=$('bar').children;bars[0].style.width=(n?Math.round(a/n*100):0)+'%';bars[1].style.width=(n?100-Math.round(a/n*100):0)+'%';
 $('bar').setAttribute('aria-label',snapshot?a+' '+tr('wet')+', '+b+' '+tr('dry'):tr('loading'));
 const list=$('events');list.replaceChildren();
 for(const v of snapshot?.timeline||[]){const li=document.createElement('li'),b=document.createElement('b'),t=document.createElement('time');li.dataset.water=String(v.water);b.textContent=tr(v.water?'rowYes':'rowNo');t.dateTime=v.at;t.textContent=fmt(v.at);li.append(b,t);list.append(li)}
 $('empty').textContent=snapshot&&!list.children.length?tr('empty'):'';
}
async function rpc(name,data){
 const c=window.WATER_CONFIG;
 const r=await fetch(c.url+'/rest/v1/rpc/'+name,{method:'POST',headers:{apikey:c.key,'Content-Type':'application/json'},body:JSON.stringify(data),signal:AbortSignal.timeout(8500)});
 if(!r.ok)throw new Error('HTTP '+r.status);return r.json();
}
async function pull(){
 const id=++stamp, current=sector;
 try{const result=await rpc('water_status',{p_sector:current});if(id!==stamp)return;snapshot=result;loadError=false}
 catch{if(id!==stamp)return;loadError=true}render()
}
async function report(hasWater){
 if(sending)return;sending=true;const current=sector;feedback='save';render();
 try{const ok=await rpc('water_report',{p_sector:current,p_device:device,p_has_water:hasWater});feedback=current!==sector?'':ok?(current==='demo'?'demoSaved':'saved'):'slow'}
 catch{feedback=current===sector?'error':''}
 sending=false;render();await pull();
}
for(const code of ['es','en'])$(code).addEventListener('click',()=>{lang=code;safeSet('agua-lang',lang);render()});
$('sector').addEventListener('change',e=>{sector=e.target.value;safeSet('agua-sector',sector);snapshot=null;feedback='';loadError=false;render();pull()});
$('yes').addEventListener('click',()=>report(true));$('no').addEventListener('click',()=>report(false));$('refresh').addEventListener('click',pull);
render();pull();setInterval(()=>{if(!document.hidden)pull()},5000);

if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});
