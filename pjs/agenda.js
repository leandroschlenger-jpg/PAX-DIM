/* PAX Agenda: independent encrypted family workspace. No financial data access. */
(function(){
'use strict';
const people={leandro:'Leandro',thays:'Thays',paulo:'Paulo'};
const calendars={familia:'Família',leandro:'Leandro',thays:'Thays',paulo:'Paulo',scout:'Scout',sizai:'SIZAI',crivo:'Crivo',triad:'Triad',thayspj:'Thays PJ'};
const peopleOrder=['leandro','thays','paulo'];
const combinationColors={leandro:'#6299ff',thays:'#f293be',paulo:'#c397ff','leandro+thays':'#48d5b7','leandro+paulo':'#ffbf62','thays+paulo':'#ff927b','leandro+thays+paulo':'#a6dd72'};
function defaultParticipants(category,author){return category==='familia'?peopleOrder.slice():Object.hasOwn(people,category)?[category]:[category==='thayspj'?'thays':author];}
function participants(x){return Array.isArray(x.participants)?peopleOrder.filter(p=>x.participants.includes(p)):defaultParticipants(x.category,x.author);}
function eventColor(x){return combinationColors[participants(x).join('+')]||'#9ca9cb';}
function personLabel(x){const ps=participants(x);return ps.length===3?'Família':ps.length===2&&ps.includes('leandro')&&ps.includes('thays')?'Leandro e Thays':ps.map(p=>people[p]).join(' e ');}
function canView(x){return x.author===actor||participants(x).includes(actor);}
function busyTitle(x){return personLabel(x)+(x.start?(x.status==='tentative'?' · horário a confirmar':' · ocupado'):' · compromisso sem horário');}
function sharesPerson(a,b){return participants(a).some(p=>participants(b).includes(p));}
const $=id=>document.getElementById('paxag-'+id);
const enc=new TextEncoder(), dec=new TextDecoder();
const b64=a=>btoa(String.fromCharCode(...new Uint8Array(a))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const unb64=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')+'='.repeat((4-s.length%4)%4)),c=>c.charCodeAt(0));
let panel,ref,key,events=[],actor='',ready=false,generation=0,view='month',selected='',filter='all',editId=null,connectedRef,connected=false,revision=0,writing=false,linkRef=null,links={};
function today(){return new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());}
const dateObj=s=>new Date(s+'T12:00:00');
function format(d){return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');}
function addDays(s,n){const d=dateObj(s);d.setDate(d.getDate()+n);return format(d);}
const label=(s,opts)=>dateObj(s).toLocaleDateString('pt-BR',opts);
function el(tag,text,cls){const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;}
function status(t){$('status').textContent=t;}
function detach(){generation++;if(linkRef)linkRef.off();linkRef=null;links={};if(window.PaxAgendaExtras)PaxAgendaExtras.reset();if(ref)ref.off();if(connectedRef)connectedRef.off();ref=null;connectedRef=null;key=null;events=[];ready=false;connected=false;writing=false;actor='';}
function close(){detach();if(panel){panel.remove();panel=null;}document.body.classList.remove('paxag-open');}
function open(){
if(panel)return;
panel=el('section',undefined,'paxag');panel.setAttribute('aria-label','PAX Agenda');panel.innerHTML=`
 <header class="paxag-head"><button type="button" id="paxag-close" aria-label="Voltar">‹</button><div><strong>PAX<span>.</span></strong><small>AGENDA</small></div><div id="paxag-status" role="status">Agenda privada</div><button id="pax-guide-agenda" type="button" hidden aria-label="Rever tutorial da agenda">?</button></header>
 <main class="paxag-main">
 <section id="paxag-access" class="paxag-card"><h1>Agenda compartilhada</h1><p>Conecte os membros da família usando o mesmo código privado. O código protege o conteúdo da agenda e não deve ser publicado. Entre os membros do grupo, os detalhes individuais são ocultados na interface, não por permissões independentes.</p>
 <label>Quem está entrando?<select id="paxag-person"><option value="leandro">Leandro</option><option value="thays">Thays</option><option value="paulo">Paulo</option></select></label>
 <label>Código do grupo<input id="paxag-code" type="password" autocomplete="off" placeholder="Cole o código privado"></label>
 <button type="button" class="paxag-primary" id="paxag-unlock">Entrar na agenda</button>
 <button type="button" class="paxag-secondary" id="paxag-newgroup">Criar novo grupo</button>
 <div id="paxag-secret" hidden><p>Guarde este código em um local seguro. Compartilhe apenas com os membros autorizados. Sem ele, não será possível recuperar os compromissos.</p><output id="paxag-generated"></output><button type="button" id="paxag-copy" class="paxag-secondary">Copiar código</button><button type="button" id="paxag-confirm" class="paxag-primary">Já guardei, entrar</button></div>
 <p id="paxag-error" role="alert" class="paxag-error"></p></section>
 <section id="paxag-calendar" hidden>
 <div class="paxag-title"><div><h1>Minha agenda</h1><p id="paxag-who"></p></div><div><button type="button" class="paxag-primary" id="paxag-add">+ Compromisso</button><button type="button" class="paxag-secondary" id="paxag-import">Importar</button></div></div>
 <div class="paxag-card paxag-tools"><div class="paxag-segment" id="paxag-views"><button type="button" data-view="month">Mês</button><button type="button" data-view="week">Semana</button><button type="button" data-view="day">Dia</button></div><label>Ver calendário<select id="paxag-filter"><option value="all">Todos</option></select></label><div id="paxag-legend" class="paxag-legend" aria-label="Cores por participantes"></div>
 <div class="paxag-nav"><button id="paxag-prev" aria-label="Anterior">‹</button><strong id="paxag-period"></strong><button id="paxag-next" aria-label="Próximo">›</button><button id="paxag-today">Hoje</button></div><div id="paxag-grid" class="paxag-grid"></div></div>
 <section class="paxag-card"><div class="paxag-listhead"><h2 id="paxag-listtitle"></h2><span id="paxag-count"></span></div><div id="paxag-list"></div></section>
 <section class="paxag-card"><h2 id="paxag-freetitle">Minha disponibilidade</h2><p id="paxag-freedesc">Horário de referência: 08h às 18h, Brasília.</p><div id="paxag-free"></div></section>
 <section class="paxag-card" id="paxag-google" hidden><h2>Google Agenda</h2><p>Conecte somente sua conta Google. Consultamos os horários livres e ocupados, sem importar títulos ou detalhes familiares.</p><label>ID de cliente OAuth (configuração inicial)<input id="paxag-gclient" type="text" placeholder="…apps.googleusercontent.com" autocomplete="off"></label><button type="button" class="paxag-primary" id="paxag-gconnect">Conectar Google Agenda</button><div class="paxag-times"><button type="button" class="paxag-secondary" id="paxag-grefresh">Consultar dia</button><button type="button" class="paxag-secondary" id="paxag-gdisconnect">Desconectar</button></div><p id="paxag-gstatus" role="status">Aguardando configuração do Google.</p></section>
 <section class="paxag-card" id="paxag-booking" hidden><h2>Meus links de agendamento</h2><p>Leandro e Thays podem cadastrar seus próprios links de reservas do Google Agenda. Os links não publicam a agenda PAX; compartilhe apenas o link da sua página de reservas.</p><label>Seu link Google Agenda<input id="paxag-bookurl" type="url" placeholder="https://calendar.app.google/…" autocomplete="off"></label><button type="button" class="paxag-primary" id="paxag-booksave">Salvar meu link</button><div id="paxag-booklinks"></div><p id="paxag-bookstatus" role="status"></p><p>Crie a página de reservas no Google Agenda em um computador, escolha a duração padrão de 45 minutos e defina sua própria disponibilidade e copie o link. <a href="https://calendar.google.com/" target="_blank" rel="noopener noreferrer">Abrir Google Agenda</a></p><p>Compromissos exclusivos do PAX não bloqueiam o Google automaticamente. Exporte os compromissos relevantes para sua agenda Google antes de divulgar horários.</p></section>
 <section class="paxag-card"><h2>Lembretes</h2><p>Notificação genérica 15 minutos antes de um compromisso, enquanto a agenda estiver aberta. Não inclui detalhes na tela bloqueada.</p><button type="button" class="paxag-secondary" id="paxag-reminder">Ativar notificações</button><p id="paxag-rstatus" role="status"></p></section>
 <button type="button" id="paxag-exit" class="paxag-secondary">Sair da agenda</button></section>
 <dialog id="paxag-dialog"><form id="paxag-form"><h2 id="paxag-formtitle">Novo compromisso</h2><label>Título<input id="paxag-title" maxlength="120" required></label><label>Categoria<select id="paxag-category"></select></label><fieldset id="paxag-participants" class="paxag-participants"><legend>Quem participa?</legend><p>O horário confirmado fica ocupado para cada pessoa selecionada. Os demais veem apenas a ocupação na interface.</p><div id="paxag-participantchoices"></div></fieldset><label>Data<input id="paxag-date" type="date" required></label><label class="paxag-check"><input id="paxag-untimed" type="checkbox"> Sem horário definido</label><div class="paxag-times"><label>Início<input id="paxag-start" type="time"></label><label>Fim<input id="paxag-end" type="time"></label></div><label>Situação<select id="paxag-eventstatus"><option value="confirmed">Confirmado</option><option value="tentative">A confirmar / previsão</option></select></label><label>Local ou observação<textarea id="paxag-notes" rows="3" maxlength="400"></textarea></label><p id="paxag-formerror" role="alert" class="paxag-error"></p><button class="paxag-primary" type="submit" id="paxag-save">Salvar</button><button class="paxag-secondary" type="button" id="paxag-delete" hidden>Excluir compromisso</button><button class="paxag-secondary" type="button" id="paxag-export" hidden>Exportar para calendário (.ics)</button><button class="paxag-secondary" type="button" id="paxag-cancel">Cancelar</button></form></dialog>
 <dialog id="paxag-importdialog"><h2>Importar compromissos</h2><p>Cole um relatório JSON. Revise antes de salvar. Os eventos são criptografados; nenhum horário é atribuído automaticamente.</p><label>Relatório JSON<textarea id="paxag-importtext" rows="8" placeholder="Cole aqui a lista de compromissos"></textarea></label><p id="paxag-importstatus" role="status"></p><div id="paxag-importpreview"></div><button type="button" id="paxag-importreview" class="paxag-primary">Revisar</button><button type="button" id="paxag-importsave" class="paxag-primary" hidden>Salvar compromissos</button><button type="button" id="paxag-importcancel" class="paxag-secondary">Fechar</button></dialog>
 </main>`;
 document.body.append(panel);document.body.classList.add('paxag-open');
 $('close').onclick=close;$('exit').onclick=close;
 $('newgroup').onclick=()=>{const code=b64(crypto.getRandomValues(new Uint8Array(32)));$('generated').textContent=code;$('secret').hidden=false;$('code').value=code;$('error').textContent='';};
 $('copy').onclick=async()=>{try{await navigator.clipboard.writeText($('generated').textContent);$('copy').textContent='Código copiado';}catch(e){$('error').textContent='Selecione e copie o código manualmente.';}};
 $('unlock').onclick=unlock;$('confirm').onclick=unlock;
 for(const p of peopleOrder){const label=el('label',undefined,'paxag-participant');const input=el('input');input.type='checkbox';input.value=p;input.id='paxag-member-'+p;label.append(input,el('span',people[p]));$('participantchoices').append(label);}
 for(const [ps,color] of Object.entries(combinationColors)){const chip=el('span',undefined,'paxag-legendchip');const dot=el('i');dot.style.background=color;chip.append(dot,el('span',ps.split('+').length===3?'Família':ps==='leandro+thays'?'Casal':ps.split('+').map(p=>people[p]).join(' e ')));$('legend').append(chip);}
 Object.entries(calendars).forEach(([id,name])=>{$('filter').add(new Option(name,id));$('category').add(new Option(name,id));});
 $('category').onchange=()=>setParticipants(defaultParticipants($('category').value,actor));
 $('filter').onchange=()=>{filter=$('filter').value;render();};
 $('views').onclick=e=>{if(e.target.dataset.view){view=e.target.dataset.view;render();}};
 $('prev').onclick=()=>move(-1);$('next').onclick=()=>move(1);$('today').onclick=()=>{selected=today();render();};
 $('add').onclick=()=>editor();$('untimed').onchange=syncTimes;$('import').onclick=openImport;$('importreview').onclick=reviewImport;$('importsave').onclick=saveImport;$('importcancel').onclick=()=>$('importdialog').close();$('importtext').oninput=()=>{$('importsave').hidden=true;$('importpreview').replaceChildren();importRows=[];};$('cancel').onclick=()=>$('dialog').close();$('form').onsubmit=save;$('delete').onclick=remove;
 selected=today();filter='all';view='month';
}
async function unlock(){
 const raw=$('code').value.trim();if(!/^[A-Za-z0-9_-]{43}$/.test(raw)){ $('error').textContent='Informe o código privado de 43 caracteres.';return;}
 const person=$('person').value;if(!people[person])return;
 if(!crypto.subtle||!window.firebase){$('error').textContent='Não foi possível iniciar a proteção da agenda. Use HTTPS e tente novamente.';return;}
 detach();const my=++generation;actor=person;$('unlock').disabled=true;$('confirm').disabled=true;status('Conectando…');
 try{
  const secret=unb64(raw);if(secret.length!==32)throw Error('code');
  // Derive separate AES and address keys to avoid exposing the encryption secret.
  const material=await crypto.subtle.importKey('raw',secret,'HKDF',false,['deriveKey','deriveBits']);
  const salt=enc.encode('PAX Agenda v1');
  const k=await crypto.subtle.deriveKey({name:'HKDF',hash:'SHA-256',salt,info:enc.encode('events')},material,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
  const address=b64(await crypto.subtle.deriveBits({name:'HKDF',hash:'SHA-256',salt,info:enc.encode('workspace')},material,256));
  secret.fill(0);if(my!==generation)return;
  key=k;const app=firebase.apps.length?firebase.apps[0]:firebase.initializeApp({projectId:'pax-financeiro',databaseURL:'https://pax-financeiro-default-rtdb.firebaseio.com'});
  const db=firebase.database(app);
  ref=db.ref('pax/agenda_v1/'+address+'/events');
  linkRef=db.ref('pax/agenda_v1/'+address+'/booking');
  connectedRef=db.ref('.info/connected');connectedRef.on('value',s=>{if(my!==generation)return;connected=s.val()===true;if(ready)status(connected?'Sincronizado':'Sem conexão');});
  ref.on('value',async snap=>{
   const rev=++revision;try{
    const rows=Object.entries(snap.val()||{});const result=await Promise.all(rows.map(async ([id,record])=>{try{const x=await decrypt(id,record,k);return valid(x)?Object.assign(x,{id}):null;}catch(e){return null;}}));
    if(my!==generation||rev!==revision)return;
    events=result.filter(Boolean);const first=!ready;ready=true;$('access').hidden=true;$('calendar').hidden=false;$('code').value='';$('generated').textContent='';$('secret').hidden=true;$('who').textContent=people[actor]+' · Horário de Brasília';status(connected?'Sincronizado':'Sem conexão');if(first){PaxAgendaExtras.setup(actor,render,()=>events.filter(x=>participants(x).includes(actor)),()=>selected);if(actor!=='paulo')setupLinks(k,my);const help=document.getElementById('pax-guide-agenda');help.hidden=false;help.onclick=()=>PaxGuide.show(actor,'agenda',true);PaxGuide.show(actor,'agenda');}render();
    if(result.some(x=>!x))status('Alguns registros não puderam ser lidos');
   }catch(e){if(my===generation)status('Erro ao ler agenda');}
  },()=>{if(my!==generation)return;detach();status('Acesso indisponível');$('error').textContent='O Firebase não autorizou a agenda. Nenhum dado foi gravado. Não altere as regras de segurança por conta própria.';$('access').hidden=false;$('calendar').hidden=true;$('unlock').disabled=false;$('confirm').disabled=false;});
 }catch(e){if(my!==generation)return;detach();status('Não conectado');$('error').textContent='Não foi possível conectar. Confira o código e a internet.';$('unlock').disabled=false;$('confirm').disabled=false;}
}
async function encrypt(id,value,k){const iv=crypto.getRandomValues(new Uint8Array(12));const c=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:enc.encode(id)},k,enc.encode(JSON.stringify(value)));return {v:1,iv:b64(iv),data:b64(c)};}
async function decrypt(id,r,k){if(!r||r.v!==1||typeof r.iv!=='string'||typeof r.data!=='string'||r.data.length>12000)throw Error('record');return JSON.parse(dec.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:unb64(r.iv),additionalData:enc.encode(id)},k,unb64(r.data))));}
function validDate(s){return typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&format(dateObj(s))===s;}
function validTime(s){return typeof s==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(s);}
function valid(x){return x&&typeof x.title==='string'&&x.title.length<=120&&Object.hasOwn(calendars,x.category)&&Object.hasOwn(people,x.author)&&validDate(x.date)&&((x.start===''&&x.end==='')||(validTime(x.start)&&validTime(x.end)&&x.start<x.end))&&(!x.status||['confirmed','tentative'].includes(x.status))&&typeof x.notes==='string'&&x.notes.length<=400&&(x.participants===undefined||(Array.isArray(x.participants)&&x.participants.length>=1&&x.participants.length<=3&&new Set(x.participants).size===x.participants.length&&x.participants.every(p=>Object.hasOwn(people,p))));}
function filtered(){return events.filter(x=>filter==='all'||(Object.hasOwn(people,filter)?participants(x).includes(filter):x.category===filter));}
function setParticipants(ps){for(const p of peopleOrder)$('member-'+p).checked=ps.includes(p);}
function selectedParticipants(){return peopleOrder.filter(p=>$('member-'+p).checked);}
function move(n){if(view==='month'){const d=dateObj(selected);d.setDate(1);d.setMonth(d.getMonth()+n);selected=format(d);}else selected=addDays(selected,n*(view==='week'?7:1));render();}
function render(){
 if(!ready)return;
 $('views').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===view)));
 const grid=$('grid');grid.replaceChildren();let begin=selected,days=1;
 if(view==='month'){const first=selected.slice(0,7)+'-01';begin=addDays(first,-((dateObj(first).getDay()+6)%7));days=42;$('period').textContent=label(selected,{month:'long',year:'numeric'});}
 else if(view==='week'){begin=addDays(selected,-((dateObj(selected).getDay()+6)%7));days=7;$('period').textContent=label(begin,{day:'numeric',month:'short'})+' a '+label(addDays(begin,6),{day:'numeric',month:'short'});}
 else $('period').textContent=label(selected,{weekday:'short',day:'numeric',month:'short'});
 grid.style.gridTemplateColumns=view==='day'?'1fr':'repeat(7,minmax(0,1fr))';
 if(view!=='day')['Seg','Ter','Qua','Qui','Sex','Sáb','Dom'].forEach(d=>grid.append(el('span',d,'paxag-weekday')));
 const all=filtered();
 for(let i=0;i<days;i++){const date=addDays(begin,i);const count=all.filter(e=>e.date===date);const b=el('button',undefined,'paxag-day');b.type='button';b.setAttribute('aria-label',label(date,{day:'numeric',month:'long',year:'numeric'})+', '+count.length+' compromissos');b.setAttribute('aria-pressed',String(date===selected));if(date===today())b.classList.add('is-today');if(view==='month'&&date.slice(0,7)!==selected.slice(0,7))b.classList.add('is-out');b.append(el('strong',view==='day'?label(date,{weekday:'long',day:'numeric'}):String(dateObj(date).getDate())));const dots=el('span',undefined,'paxag-dots');count.slice(0,4).forEach(x=>{const d=el('i');d.style.background=eventColor(x);dots.append(d);});b.append(dots);b.onclick=()=>{selected=date;render();};grid.append(b);}
 $('listtitle').textContent=label(selected,{weekday:'long',day:'numeric',month:'long'});
 const list=$('list');list.replaceChildren();const items=all.filter(x=>x.date===selected).sort((a,b)=>a.start.localeCompare(b.start));$('count').textContent=items.length+' compromisso'+(items.length===1?'':'s');
 if(!items.length)list.append(el('p','Nenhum compromisso neste dia.','paxag-empty'));
 items.forEach(x=>{const visible=canView(x);const b=el(visible?'button':'div',undefined,'paxag-event'+(visible?'':' paxag-busyonly'));if(visible)b.type='button';const time=el('span',x.start?x.start+' – '+x.end:'Sem horário','paxag-time');const body=el('span',undefined,'paxag-eventbody');body.append(el('strong',visible?x.title:busyTitle(x)));if(visible){if(participants(x).length>1)body.append(el('small',personLabel(x)));if(x.status==='tentative')body.append(el('small','A confirmar / previsão'));if(x.notes)body.append(el('small',x.notes));}b.append(time,body);if(visible){b.append(el('span','›'));b.onclick=()=>editor(x);}else{b.append(el('span','●','paxag-lockdot'));}b.style.borderLeftColor=eventColor(x);list.append(b);});
 const free=$('free');free.replaceChildren();let cursor='08:00';const gaps=[];
 const availabilityPerson=Object.hasOwn(people,filter)?filter:actor;
 const personalItems=events.filter(x=>x.date===selected&&participants(x).includes(availabilityPerson));
 $('freetitle').textContent=availabilityPerson===actor?'Minha disponibilidade':'Disponibilidade de '+people[availabilityPerson];
 $('freedesc').textContent='Horário de referência: 08h às 18h, Brasília. Considera os compromissos dessa pessoa em todos os calendários.';
 const blocks=personalItems.filter(x=>x.start&&x.end&&x.status!=='tentative').concat(availabilityPerson===actor?PaxAgendaExtras.busy(selected):[]).sort((a,b)=>a.start.localeCompare(b.start));
 if(personalItems.some(x=>!x.start||x.status==='tentative'))free.append(el('p','Eventos sem horário ou provisórios não bloqueiam intervalos automaticamente.'));
 if(PaxAgendaExtras.busy(selected).length&&availabilityPerson===actor)free.append(el('p','Inclui os horários ocupados do Google consultados nesta sessão.'));
 blocks.forEach(x=>{if(x.end<=cursor||x.start>='18:00')return;if(x.start>cursor)gaps.push([cursor,x.start]);cursor=x.end>cursor?x.end:cursor;});if(cursor<'18:00')gaps.push([cursor,'18:00']);
 if(!gaps.length)free.append(el('p','Sem intervalo livre nesse período.'));else gaps.forEach(g=>free.append(el('span',g.join(' – '),'paxag-freechip')));
}
function syncTimes(){const off=$('untimed').checked;for(const id of ['start','end']){$(id).disabled=off;$  (id).required=!off;if(off)$(id).value='';}}
function editor(x){
 if(!ready||(x&&!canView(x)))return;editId=x?x.id:null;$('formtitle').textContent=x?'Compromisso':'Novo compromisso';$('title').value=x?x.title:'';$('category').value=x?x.category:(filter==='all'?actor:filter);setParticipants(x?participants(x):defaultParticipants($('category').value,actor));$('date').value=x?x.date:selected;$('untimed').checked=!x||!x.start;$('start').value=x?x.start:'';$('end').value=x?x.end:'';$('eventstatus').value=x?.status||'confirmed';$('notes').value=x?x.notes:'';$('formerror').textContent='';
 const own=!x||x.author===actor;Array.from($('form').querySelectorAll('input,select,textarea')).forEach(n=>n.disabled=!own);if(own)syncTimes();$('save').hidden=!own;$('delete').hidden=!x||!own;if(!own)$('formerror').textContent='Compromisso criado por '+people[x.author]+'. Apenas o autor pode editar na interface.';$('export').hidden=!x||!canView(x);$('export').onclick=()=>{if(x&&canView(x))PaxAgendaExtras.exportEvent(x);};$('dialog').showModal();
}
async function save(e){
 e.preventDefault();if(writing)return;if(!ready||!connected){$('formerror').textContent='Sem conexão. Nenhum dado foi salvo.';return;}
 const existing=events.find(x=>x.id===editId);if(editId&&(!existing||existing.author!==actor))return;
 const value={title:$('title').value.trim(),category:$('category').value,date:$('date').value,start:$('untimed').checked?'':$('start').value,end:$('untimed').checked?'':$('end').value,status:$('eventstatus').value,notes:$('notes').value.trim(),author:actor,participants:selectedParticipants()};
 if(!value.title||!valid(value)){$('formerror').textContent='Preencha os campos, selecione pelo menos um participante e confira os horários.';return;}
 if(value.start&&events.some(x=>x.start&&x.end&&x.id!==editId&&x.date===value.date&&x.status!=='tentative'&&value.status!=='tentative'&&sharesPerson(x,value)&&x.start<value.end&&x.end>value.start)){if(!confirm('Um ou mais participantes já têm compromisso nesse horário. Salvar mesmo assim?'))return;}
 const my=generation;writing=true;$('save').disabled=true;
 try{const id=editId||b64(crypto.getRandomValues(new Uint8Array(18)));const payload=await encrypt(id,value,key);if(my!==generation)return;await ref.child(id).set(payload);if(my!==generation)return;selected=value.date;$('dialog').close();status('Salvo no Firebase');render();}catch(e){if(my===generation)$('formerror').textContent='Falha ao salvar. Tente novamente.';}finally{if(my===generation){writing=false;$('save').disabled=false;}}
}
let importRows=[];
function openImport(){if(!ready)return;importRows=[];$('importtext').value='';$('importpreview').replaceChildren();$('importstatus').textContent='';$('importsave').hidden=true;$('importdialog').showModal();}
function reviewImport(){
 importRows=[];$('importsave').hidden=true;$('importpreview').replaceChildren();
 try{
  const text=$('importtext').value;if(text.length>200000)throw Error('Relatório muito grande');
  const rows=JSON.parse(text);if(!Array.isArray(rows)||rows.length<1||rows.length>200)throw Error('Use uma lista JSON de 1 a 200 compromissos.');
  const seen=new Set(events.map(signature));
  let skips=0;
  for(const row of rows){
   const v={title:row.title,category:row.category,date:row.date,start:row.start??'',end:row.end??'',status:row.status??'confirmed',notes:row.notes??'',author:actor,participants:row.participants??defaultParticipants(row.category,actor)};
   if(!valid(v)||!v.title.trim())throw Error('Campos inválidos em um compromisso. Confira título, data, categoria, horário e situação.');
   if(row.repeat!==undefined&&row.repeat!=='weekly')throw Error('Recorrência inválida.');
   if(row.repeat==='weekly'&&(!validDate(row.until)||row.until<v.date))throw Error('Informe o fim da recorrência semanal.');
   for(let day=v.date, count=0; ;day=addDays(day,7)){
    if(++count>104||importRows.length>=250)throw Error('Limite de importação excedido.');
    const value={...v,date:day};const sig=signature(value);
    if(seen.has(sig))skips++;else{seen.add(sig);importRows.push(value);}
    if(row.repeat!=='weekly'||addDays(day,7)>row.until)break;
   }
  }
  for(const x of importRows){const line=el('div',undefined,'paxag-event');line.append(el('span',x.date.split('-').reverse().join('/'),'paxag-time'),el('span',x.title+' · '+personLabel(x)+' · '+(x.start||'sem horário')+(x.status==='tentative'?' · a confirmar':''),'paxag-eventbody'));$('importpreview').append(line);}
  $('importstatus').textContent=importRows.length+' novos compromissos; '+skips+' duplicados ignorados.';$('importsave').hidden=!importRows.length;
 }catch(e){importRows=[];$('importstatus').textContent='Não foi possível revisar. '+(e instanceof SyntaxError?'JSON inválido.':e.message);}
}
function signature(x){return JSON.stringify([x.date,x.title.trim().normalize('NFC').toLocaleLowerCase('pt-BR'),x.category,x.start,x.end,participants(x).join('+')]);}
async function saveImport(){
 if(writing||!ready||!connected||!importRows.length)return;
 const my=generation,rows=importRows.slice(),dbRef=ref,k=key;writing=true;$('importsave').disabled=true;
 try{
  const seen=new Set(events.map(signature)),updates={};let n=0;
  for(const v of rows){const sig=signature(v);if(seen.has(sig))continue;seen.add(sig);const id=b64(crypto.getRandomValues(new Uint8Array(18)));updates[id]=await encrypt(id,v,k);n++;}
  if(my!==generation||!connected)return;
  if(n)await dbRef.update(updates);
  if(my!==generation)return;
  importRows=[];$('importtext').value='';$('importpreview').replaceChildren();$('importsave').hidden=true;$('importstatus').textContent=n+' compromissos gravados no Firebase.';status('Salvo no Firebase');if(n){selected=rows[0].date;render();}
 }catch(e){if(my===generation)$('importstatus').textContent='Falha ao importar. Revise novamente antes de tentar.';}finally{if(my===generation){writing=false;$('importsave').disabled=false;}}
}
async function remove(){
 if(writing||!connected||!editId||!events.some(x=>x.id===editId&&x.author===actor))return;
 if(!confirm('Excluir este compromisso?'))return;
 const my=generation;writing=true;try{await ref.child(editId).remove();if(my===generation){$('dialog').close();status('Excluído');}}catch(e){if(my===generation)$('formerror').textContent='Falha ao excluir.';}finally{if(my===generation)writing=false;}
}
function safeBooking(raw){
 try{const u=new URL(raw);if(u.protocol!=='https:'||u.username||u.password||u.port)return null;
 if(u.hostname==='calendar.app.google'&&/^\/[a-zA-Z0-9_-]+\/?$/.test(u.pathname))return u.href;
 if(u.hostname==='calendar.google.com'&&/\/appointments\/(?:schedules|booking)\//.test(u.pathname))return u.href;
 return null;}catch(e){return null;}
}
function renderLinks(){if(!panel||!ready||actor==='paulo')return;
 const list=$('booklinks');list.replaceChildren();for(const who of ['leandro','thays']){
 const row=el('div',undefined,'paxag-event');const body=el('span',undefined,'paxag-eventbody');body.append(el('strong',people[who]),el('small',links[who]?'Link cadastrado':'Link ainda não cadastrado'));
 row.append(body);if(links[who]){const a=el('a','Agendar','paxag-bookopen');a.href=links[who];a.target='_blank';a.rel='noopener noreferrer';row.append(a);}list.append(row);
 }}
function setupLinks(k,my){
 linkRef.on('value',async snap=>{
  const vals=snap.val()||{};let next={};
  for(const who of ['leandro','thays'])if(vals[who])try{const v=await decrypt('booking-'+who,vals[who],k);const url=safeBooking(v.url);if(url)next[who]=url;}catch(e){}
  if(my!==generation)return;links=next;$('bookurl').value=links[actor]||'';renderLinks();
 },()=>{if(my===generation)$('bookstatus').textContent='Não foi possível acessar os links.';});
 $('booksave').onclick=async()=>{if(my!==generation||!connected)return;const raw=$('bookurl').value.trim(),url=raw?safeBooking(raw):'';
 if(raw&&!url){$('bookstatus').textContent='Use somente um link oficial de reservas do Google Agenda.';return;}
 try{if(url){const record=await encrypt('booking-'+actor,{url},k);if(my!==generation)return;await linkRef.child(actor).set(record);}else{if(links[actor]&&!confirm('Remover seu link de agendamento do PAX?'))return;await linkRef.child(actor).remove();}if(my===generation)$('bookstatus').textContent='Link atualizado.';}catch(e){if(my===generation)$('bookstatus').textContent='Falha ao salvar o link.';}
 };
}
window.PaxAgenda={open};
})();
