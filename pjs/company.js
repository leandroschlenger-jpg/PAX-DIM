// Use a fresh copy of the original layout, before any user's data is rendered.
// This removes stale fields, lists and event handlers when changing profiles.
var layoutBase, logOptionsBase, groupBase;
function prepareProfileView(){
  var screen=document.getElementById('screen');
  var filter=document.getElementById('log-filter');
  if(!layoutBase){
    layoutBase=screen.cloneNode(true);
    logOptionsBase=filter.cloneNode(true);
    groupBase=[TP_PREFIXO,TP_NOME,TP_CAT];
  }
  var next=layoutBase.cloneNode(true);
  filter.replaceWith(logOptionsBase.cloneNode(true));
  TP_PREFIXO=groupBase[0];TP_NOME=groupBase[1];TP_CAT=groupBase[2];
  closeLog();
  _logCache=[];
  document.getElementById('log-list').replaceChildren();
  if(isPJs()){
    TP_PREFIXO='PJ - ';TP_NOME='Despesas agrupadas';TP_CAT='Servicos';
    next.querySelector('#pg-proc .pp').replaceChildren();
    next.querySelector('#menuProc .asub').textContent='Nenhum processo';
    next.querySelector('#menuApto .atitle').textContent='Imóvel';
    next.querySelector('#menuCarroSub').textContent='Financiamento e FIPE';
    next.querySelector('#dc-fipe a div div:last-child').textContent='veiculos.fipe.org.br';
    next.querySelectorAll('.fbar .pf-only').forEach(function(c){c.remove();});
    var group=next.querySelector('[onclick="diagTP()"]');
    group.querySelector('.atitle').textContent='Agrupar despesas';
    group.querySelector('.asub').textContent='Consolidar saídas com o prefixo “PJ - ”';
    next.querySelector('[onclick="preverAssinaturas()"] .asub').textContent='Cadastrar ou editar despesas recorrentes';
    document.getElementById('log-filter').replaceChildren(new Option(curUser.nome,'all'));
  }
  screen.replaceWith(next);
}

function pjList(value){
  return (value&&typeof value==='object'?Object.values(value):[]).filter(function(x){return !!x;});
}
function pjSections(db){
  // The realtime database drops empty arrays and objects, including nested ones.
  if(!db.carro||typeof db.carro!=='object')db.carro={};
  db.carro.parcelas=pjList(db.carro.parcelas);
  if(!db.apto||typeof db.apto!=='object')db.apto={};
  db.apto.valores=pjList(db.apto.valores);
  db.apto.mensal=pjList(db.apto.mensal);
  db.eventos.forEach(function(ev){ev.itens=pjList(ev.itens);});
  Object.keys(db.filhos).forEach(function(id){db.filhos[id]=pjList(db.filhos[id]);});
}
function pjMenu(db){
  document.querySelector('#menuApto .atitle').textContent=db.apto.titulo||'Imóvel';
  document.querySelector('#menuProc .asub').textContent=pjCaseCount(db);
  document.getElementById('menuCarroSub').textContent=db.carro.modelo||'Financiamento e FIPE';
}
function pjCaseCount(db){
  var n=db.processos.filter(function(p){return p.status!=='Encerrado';}).length;
  return n===1?'1 processo ativo':n+' processos ativos';
}
function pjCaseTitle(p){return p.nome||p.numero||'Processo';}
function pjCases(db){
  var box=document.querySelector('#pg-proc .pp');
  box.innerHTML='<div class="hcard"><div class="hlbl">Processos judiciais</div>'+
    '<div class="hval yellow">'+pjCaseCount(db)+'</div></div><div class="dc"></div>';
  var list=box.lastElementChild;
  if(!db.processos.length)list.innerHTML='<div class="empty"><div class="etitle">Nenhum processo cadastrado</div><div class="esub">Toque em + para adicionar</div></div>';
  db.processos.forEach(function(p){
    var row=document.createElement('div');row.className='lrow';
    row.innerHTML='<div class="lb"><div class="lt">'+accountText(pjCaseTitle(p))+'</div>'+
      '<div class="ls">'+accountText([p.nome&&p.numero,p.parte,p.status].filter(Boolean).join(' · '))+'</div></div>'+
      '<button type="button" class="eb" aria-label="Editar processo">&#9998;</button>';
    row.lastElementChild.onclick=function(){openGenSheet('proc',p.id);};
    list.appendChild(row);
  });
}
function pjCar(db){
  var c=db.carro,paid=c.parcelas.filter(function(p){return p.status==='Pago';});
  var total=paid.reduce(function(t,p){return t+Number(p.valor||0);},0);
  var after=paid.reduce(function(t,p){return p.data>c.saldoData?t+Number(p.valor||0):t;},0);
  var due=c.saldoDevedor!=null?Number(c.saldoDevedor)-after:Number(c.valorFinanciado||0)-total;
  document.getElementById('carroSaldo').textContent=fmt(Math.max(0,due));
  document.getElementById('carroSub').textContent=[c.modelo,c.saldoData&&('Referência '+fmtD(c.saldoData))].filter(Boolean).join(' · ')||'Nenhum financiamento cadastrado';
  document.getElementById('carroPago').textContent=fmt(total);
  document.getElementById('carroQtd').textContent=paid.length+(c.totalParcelas?' / '+c.totalParcelas:'');
  document.getElementById('fipeResult').textContent=c.valorFipe?fmt(c.valorFipe)+(c.valorFipeData?' · '+fmtD(c.valorFipeData):''):'Nenhum valor informado';
  var list=document.getElementById('listParcelas');
  list.innerHTML=c.parcelas.length?'':'<div class="empty"><div class="etitle">Nenhuma parcela registrada</div></div>';
  c.parcelas.slice().sort(function(a,b){return a.num-b.num;}).forEach(function(p){
    var row=document.createElement('div');row.className='lrow';
    row.innerHTML='<div class="lb"><div class="lt">Parcela '+accountText(p.num)+'</div><div class="ls">'+
      accountText([fmtD(p.data),p.status,p.obs].filter(Boolean).join(' · '))+'</div></div>'+
      '<div class="lr"><div class="lv">'+fmt(p.valor)+'</div>'+
      '<button type="button" class="eb" aria-label="Editar parcela">&#9998;</button></div>';
    row.querySelector('button').onclick=function(){openCarroParcela(p.id);};
    list.appendChild(row);
  });
}
function pjCarInputs(c){
  document.getElementById('csaldo').placeholder='0,00';
  document.getElementById('csobs').value=c.saldoObs||'';
  if(c.saldoData)document.getElementById('csdata').value=c.saldoData;
  var body=document.getElementById('sbody');
  body.insertAdjacentHTML('afterbegin','<div class="field"><label>Veículo</label><input id="pjVehicle" type="text"></div>'+
    '<div class="field"><label>Total de parcelas</label><input id="pjCount" type="number" inputmode="numeric" min="0"></div>');
  document.getElementById('pjVehicle').value=c.modelo||'';
  document.getElementById('pjCount').value=c.totalParcelas||'';
}
function pjSubscriptions(){
  var seen=new Set();
  var items=load().fluxo.filter(function(t){return t.recId&&t.operacao==='Saida'&&!t.grupoTP;})
    .sort(function(a,b){return Math.abs(a.mes.localeCompare(curMes))-Math.abs(b.mes.localeCompare(curMes));})
    .filter(function(t){if(seen.has(t.recId))return false;seen.add(t.recId);return true;});
  document.getElementById('stitle').textContent='Assinaturas e fixas';
  var body=document.getElementById('sbody');
  body.innerHTML=items.length?'':'<div class="empty"><div class="etitle">Nenhuma despesa recorrente</div></div>';
  items.forEach(function(t){
    var row=document.createElement('button');
    row.className='lrow';row.style.cssText='width:100%;text-align:left;color:var(--t1)';
    row.innerHTML='<span class="lb">'+accountText(t.descricao)+' · '+mNome(t.mes)+'</span><span class="lv">'+fmt(t.valor)+'</span>';
    row.onclick=function(){
      if(isMesFechado(t.mes)){toast('Mês fechado');return;}
      curMes=t.mes;updML();go('fluxo');editTx(t.id);
    };
    body.appendChild(row);
  });
  var add=document.createElement('button');add.className='savebtn';add.textContent='Adicionar despesa recorrente';
  add.onclick=function(){
    if(isMesFechado(curMes)){toast('Mês fechado');return;}
    go('fluxo');openTxSheet(null);
    document.getElementById('fcat').value='Assinaturas';
    setRec('indef',document.getElementById('ri'));
  };
  body.appendChild(add);
  document.getElementById('sbg').classList.add('on');
}
function pjActivity(action){
  // Same activity view as LF, limited to events on this device in this profile.
  if(action==='login'||action==='nav')return;
  try{
    var now=new Date(), key='pax_activity_'+curUser.id;
    var items=JSON.parse(localStorage.getItem(key)||'[]');
    items.unshift({u:curUser.id,a:action,dt:now.toISOString().slice(0,10),t:now.toTimeString().slice(0,5)});
    localStorage.setItem(key,JSON.stringify(items.slice(0,200)));
  }catch(e){}
}
function pjOpenLog(){
  _logCache=[];
  try{_logCache=JSON.parse(localStorage.getItem('pax_activity_'+curUser.id)||'[]').filter(function(e){return e.u===curUser.id;});}catch(e){}
  document.getElementById('log-overlay').style.display='block';
  renderLog();
}
