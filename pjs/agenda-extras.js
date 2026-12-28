/* Google availability and PAX reminders. OAuth tokens are in memory only. */
(function(){
'use strict';
let token='',expires=0,active='',busyData=[],timer=null,notified=new Set(),loadPromise;
const $=id=>document.getElementById('paxag-'+id);
const scope='https://www.googleapis.com/auth/calendar.freebusy';
const dateParts=(t,opts)=>new Intl.DateTimeFormat('sv-SE',Object.assign({timeZone:'America/Sao_Paulo'},opts)).format(new Date(t));
function reset(){token='';expires=0;active='';busyData=[];if(timer)clearInterval(timer);timer=null;notified.clear();}
function setup(actor,refresh,events,selected){
 reset();active=actor;
 const adult=actor==='leandro'||actor==='thays';
 $('google').hidden=!adult;$('booking').hidden=!adult;
 if(adult){
  try{$('gclient').value=localStorage.getItem('pax_google_oauth_client')||'';}catch(e){}
  $('gconnect').onclick=async()=>{
   const id=$('gclient').value.trim();
   if(!/^\d+-[\w-]+\.apps\.googleusercontent\.com$/.test(id)){$('gstatus').textContent='Informe um ID de cliente OAuth válido (não a senha ou o segredo).';return;}
   try{localStorage.setItem('pax_google_oauth_client',id);}catch(e){}
   $('gstatus').textContent='Preparando autorização…';
   const mine=active;
   try{
    if(!window.google?.accounts?.oauth2){
      if(!loadPromise)loadPromise=new Promise((resolve,reject)=>{let s=document.createElement('script');s.src='https://accounts.google.com/gsi/client';s.async=true;s.onload=resolve;s.onerror=()=>{loadPromise=null;reject(Error('load'));};document.head.append(s);});
      await loadPromise;
    }
    if(mine!==active)return;
    const client=google.accounts.oauth2.initTokenClient({client_id:id,scope,prompt:'select_account',callback:async res=>{
      if(mine!==active)return;
      if(!res.access_token){$('gstatus').textContent='Autorização não concedida.';return;}
      token=res.access_token;expires=Date.now()+Number(res.expires_in||1800)*1000;await query(selected(),refresh);
    },error_callback:()=>{if(mine===active)$('gstatus').textContent='Não foi possível abrir a autorização do Google.';}});
    client.requestAccessToken({prompt:'select_account'});
   }catch(e){if(mine===active)$('gstatus').textContent='Conexão indisponível. Confira o ID e a origem autorizada.';}
  };
  $('grefresh').onclick=()=>query(selected(),refresh);
  $('gdisconnect').onclick=()=>{token='';expires=0;busyData=[];$('gstatus').textContent='Desconectado nesta sessão.';refresh();};
 }
 $('reminder').onclick=async()=>{
  if(!('Notification'in window)){$('rstatus').textContent='Notificações do sistema indisponíveis neste navegador.';return;}
  const permission=await Notification.requestPermission();
  if(active!==actor)return;
  $('rstatus').textContent=permission==='granted'?'Avisos ativados enquanto a agenda estiver aberta.':'Permissão não concedida.';
 };
 if(typeof Notification!=='undefined'&&Notification.permission==='granted')$('rstatus').textContent='Avisos ativos enquanto a agenda estiver aberta.';
 timer=setInterval(()=>remind(events(),actor),25000);remind(events(),actor);
}
async function query(day,refresh){
 if(!token||expires<=Date.now()){$('gstatus').textContent='Conecte a conta Google para consultar os horários.';return;}
 const mine=active,t=token;
 $('gstatus').textContent='Consultando disponibilidade…';
 try{
  // All event wall times in the agenda are Brasília time (UTC-03).
  const start=new Date(day+'T00:00:00-03:00'),end=new Date(start.getTime()+86400000);
  const r=await fetch('https://www.googleapis.com/calendar/v3/freeBusy',{method:'POST',headers:{Authorization:'Bearer '+t,'Content-Type':'application/json'},body:JSON.stringify({timeMin:start.toISOString(),timeMax:end.toISOString(),timeZone:'America/Sao_Paulo',items:[{id:'primary'}]})});
  if(!r.ok)throw Error('api');const obj=await r.json();
  if(active!==mine||token!==t)return;
  const cal=obj.calendars?.primary;if(!cal||cal.errors?.length)throw Error('calendar');
  const hh=d=>dateParts(d,{hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
  busyData=cal.busy.map(x=>({date:day,start:Math.max(new Date(x.start).getTime(),start.getTime())===start.getTime()?'00:00':hh(x.start),end:Math.min(new Date(x.end).getTime(),end.getTime())===end.getTime()?'24:00':hh(x.end)}));
  $('gstatus').textContent='Disponibilidade do Google consultada em '+day.split('-').reverse().join('/')+'. Os detalhes ficam privados nesta sessão.';refresh();
 }catch(e){if(active!==mine)return;busyData=[];$('gstatus').textContent='Não foi possível consultar. Verifique a autorização e a API Google Calendar.';refresh();}
}
function busy(day){return busyData.filter(x=>x.date===day);}
function remind(events,actor){
 if(active!==actor||typeof Notification==='undefined'||Notification.permission!=='granted')return;
 const now=Date.now();
 for(const x of events.filter(x=>x.author===actor||x.category===actor||x.category==='familia')){
  if(!x.start||x.status==='tentative')continue;
  const start=new Date(x.date+'T'+x.start+':00-03:00').getTime(),delta=start-now;
  if(delta>0&&delta<=15*60000&&!notified.has(x.id)){
   notified.add(x.id);
   // Never expose names, titles, addresses or details on the lock screen.
   const opts={body:'Você tem um compromisso nos próximos 15 minutos.',tag:'pax-agenda-reminder',icon:'/pax-icon-192.png'};
   if(navigator.serviceWorker)navigator.serviceWorker.getRegistration().then(reg=>reg?reg.showNotification('PAX Agenda',opts):new Notification('PAX Agenda',opts)).catch(()=>{});
   else try{new Notification('PAX Agenda',opts);}catch(e){}
  }
 }
}
const icsEscape=s=>String(s||'').replace(/\\/g,'\\\\').replace(/\r?\n/g,'\\n').replace(/,/g,'\\,').replace(/;/g,'\\;');
function exportEvent(x){
 const utc=(d,t)=>new Date(d+'T'+t+':00-03:00').toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,'');
 const stamp=new Date().toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,'');
 if(!x.start){alert('Este compromisso não tem horário definido. Defina um horário antes de exportar.');return;}
 const content=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//PAX DIM//Agenda//PT-BR','CALSCALE:GREGORIAN','BEGIN:VEVENT','UID:'+icsEscape(x.id)+'@paxdim.netlify.app','DTSTAMP:'+stamp,'DTSTART:'+utc(x.date,x.start),'DTEND:'+utc(x.date,x.end),'SUMMARY:'+icsEscape(x.title),'END:VEVENT','END:VCALENDAR',''].join('\r\n');
 const url=URL.createObjectURL(new Blob([content],{type:'text/calendar;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='PAX-compromisso.ics';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
window.PaxAgendaExtras={setup,reset,busy,exportEvent};
})();
