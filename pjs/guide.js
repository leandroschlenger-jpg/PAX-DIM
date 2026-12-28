/* PAX welcome and walk-through. No personal calendar dates or financial data. */
(function(){
'use strict';
const quotes=[
 {q:'Ensinar não é transferir conhecimento, mas criar as possibilidades para a sua própria produção ou a sua construção.',a:'Paulo Freire',s:'Pedagogia da Autonomia',url:'https://www.gepec.ufscar.br/publicacoes/livros-e-colecoes/paulo-freire/pedagogia-da-autonomia.pdf',translated:false},
 {q:'O verdadeiro segredo da felicidade está em ter um interesse genuíno por todos os detalhes da vida cotidiana.',a:'William Morris',s:'Signs of Change (1888)',url:'https://www.marxists.org/archive/morris/works/1888/signs/signs.htm',translated:true},
 {q:'A liberdade é sempre a liberdade de quem pensa de maneira diferente.',a:'Rosa Luxemburgo',s:'A Revolução Russa (1918)',url:'https://www.marxists.org/archive/luxemburg/',translated:true},
 {q:'A educação é a arma mais poderosa que podemos usar para mudar o mundo.',a:'Nelson Mandela',s:'Nelson Mandela Foundation',url:'https://www.nelsonmandela.org/news/entry/sa-mint-unveils-next-set-of-nelson-mandela-coins',translated:true},
 {q:'O livre desenvolvimento de cada um é condição para o livre desenvolvimento de todos.',a:'Karl Marx e Friedrich Engels',s:'Manifesto Comunista (1848)',url:'https://www.marxists.org/archive/marx/works/1848/communist-manifesto/ch02.htm',translated:true},
 {q:'O direito mais vital é o direito de amar e ser amado.',a:'Emma Goldman',s:'The Tragedy of Woman’s Emancipation (1906)',url:'https://www.marxists.org/reference/archive/goldman/works/1906/tragedy-women.htm',translated:true},
 {q:'Não tenha em sua casa nada que não saiba ser útil ou acredite ser belo.',a:'William Morris',s:'Hopes and Fears for Art (1882)',url:'https://www.gutenberg.org/files/3773/3773-h/3773-h.htm',translated:true}
];
const financial={
 paulo:[['✦','Seu dinheiro, suas escolhas','Comece pelo painel inicial. Aqui você acompanha seus objetivos e aprende a decidir com calma.','Você não precisa acertar tudo de primeira. Aprender é uma conquista.'],['◎','Dê um nome aos seus sonhos','Na área Sonhos, acompanhe aquilo que deseja conquistar. Escolha uma meta pequena e acompanhe seu progresso.','Cada pequeno passo conta.'],['✓','Missões e conquistas','Explore Missões, Conquistas e Quiz. Aprenda brincando e acompanhe seu desenvolvimento.','O mais importante é aprender, não competir.'],['▤','Entenda seu extrato','Veja o que entrou e saiu pelo Extrato. Se tiver dúvidas, converse com um adulto de confiança.','Cuidar do dinheiro é cuidar das suas possibilidades.']],
 thays:[['✦','Clareza para escolher','O Resumo apresenta sua organização financeira por mês. Use o seletor de período para acompanhar o presente e planejar o futuro.','Você merece ter clareza e autonomia nas suas decisões.'],['↗','Entradas e saídas','Em Fluxo, acompanhe seus recebimentos e despesas. Cadastre ou revise cada lançamento, sem misturar as contas pessoais e empresariais.','Organizar não é se cobrar: é abrir espaço para o que importa.'],['▤','Compromissos e contas','Consulte Passivos, Alertas e a área Mais para organizar pagamentos, contas e patrimônio.','Uma decisão de cada vez, com tranquilidade.'],['◇','Sua privacidade','O olho oculta os valores na tela. Troque o perfil pelo avatar. Para a empresa, escolha Thays PJ na entrada.','Seu tempo, suas escolhas, seu ritmo.']],
 leandro:[['✦','Clareza para construir liberdade','Comece pelo Resumo e pelo mês desejado. Confira entradas, saídas e a posição das contas antes de tomar decisões.','Organização é uma ferramenta de autonomia.'],['↗','Fluxo e projeções','Registre movimentações e previsões no Fluxo. Diferencie valores previstos dos efetivamente recebidos; revise recorrências e compromissos.','A consistência vale mais do que a pressa.'],['▤','Patrimônio e obrigações','Passivos e Mais oferecem as áreas de contas, obrigações, patrimônio e atividades. Confira os registros e não trate uma previsão como dinheiro disponível.','Decisões informadas constroem segurança.'],['◇','Perfis separados','Troque de perfil pelo avatar. Cada empresa mantém seu próprio espaço financeiro, sem misturar dados pessoais. Use o olho para ocultar valores.','Seu planejamento merece precisão e tempo para viver.']],
 empresa:[['✦','Uma visão da sua empresa','No Resumo, acompanhe as movimentações do perfil empresarial e o período selecionado.','Clareza e autonomia começam por bons registros.'],['↗','Fluxo de caixa','Cadastre receitas, despesas e previsões em Fluxo. Confirme recebimentos e pagamentos reais separadamente.','Uma informação bem cuidada apoia cada decisão.'],['▤','Contas e compromissos','Em Passivos, Alertas e Mais, mantenha as informações de sua empresa organizadas. Não preencha saldo nem vencimento que não conhece.','O progresso vem de escolhas conscientes.'],['◇','Troque o perfil com segurança','Use o avatar para voltar à seleção. Mantenha as finanças pessoais separadas das empresas e reveja mensalmente.','A organização liberta tempo para fazer o que importa.']]
};
const agenda={
 paulo:[['▦','Seu tempo também é importante','Escolha o dia do calendário e veja o que já está combinado. Você pode alternar entre Dia, Semana e Mês.','Você merece tempo para estudar, brincar e descansar.'],['＋','Crie um compromisso','Toque em + Compromisso. Dê um nome, escolha a data e marque quem vai participar. Se não souber o horário, deixe em branco. Salve quando terminar.','Organizar os seus planos é uma conquista!'],['◎','Planejem juntos','Veja os horários livres, converse com sua família e combine mudanças. Não compartilhe o código privado com outras pessoas.','Pedir ajuda faz parte de aprender.']],
 adult:[['▦','Seu tempo, com intenção','Alterne entre dia, semana e mês. Filtre por pessoa, família ou empresa e veja os horários livres.','Tempo bem cuidado é espaço para viver.'],['＋','Crie e acompanhe compromissos','Escolha + Compromisso, data, horário e participantes. A cor muda conforme a combinação e cada participante fica ocupado.','Pequenos acordos tornam a rotina mais leve.'],['◇','Compartilhe com cuidado','Use o mesmo código privado com a família. Quem não participa vê só a ocupação. A interface oculta detalhes e restringe edição ao autor; o código do grupo ainda é compartilhado.','Respeito e cuidado também são organização.'],['◎','Agendas e lembretes','Ative lembretes com a agenda aberta. O Google Agenda requer autorização OAuth; o link público é individual e não publica compromissos familiares.','Escolha quais horários oferecer ao mundo.']]
};
const greetings={paulo:['Olá, Paulo!','Hoje é um novo capítulo para você aprender, crescer e fazer boas escolhas.'],thays:['Olá, Thays!','Este é seu espaço para organizar com autonomia, confiança e tranquilidade.'],leandro:['Olá, Leandro!','Vamos transformar intenção em ação, com clareza, presença e liberdade.']};
let dialog=null,context=null;
function localGet(k){try{return localStorage.getItem(k);}catch(e){return null;}}
function localSet(k,v){try{localStorage.setItem(k,v);}catch(e){}}
function close(){if(dialog){dialog.close();dialog.remove();dialog=null;}}
function node(tag,txt,cls){let n=document.createElement(tag);if(txt!==undefined)n.textContent=txt;if(cls)n.className=cls;return n;}
function show(id,mode,replay=false){
 close();
 const owner=id==='pjs_thays'?'thays':id.startsWith('pjs')?'empresa':id;
 const steps=mode==='agenda'?(owner==='paulo'?agenda.paulo:agenda.adult):(financial[owner]||financial.empresa);
 const storeKey='pax_guide_v1_'+id+'_'+mode;
 const last=Number(localGet('pax_quote_last_'+id+'_'+mode)||'-1');
 let i=Math.floor(Math.random()*quotes.length);if(i===last)i=(i+1)%quotes.length;
 const q=quotes[i];if(!replay)localSet('pax_quote_last_'+id+'_'+mode,String(i));
 const greet=greetings[id]||['Bem-vindo ao PAX!','Organize com clareza e faça escolhas conscientes.'];
 context={id,mode};let index=replay?0:-1;
 dialog=node('dialog',undefined,'pax-guide');dialog.setAttribute('aria-label',mode==='agenda'?'Tutorial PAX Agenda':'Tutorial PAX DIM');
 const first=!localGet(storeKey);
 function finish(mark){if(mark)localSet(storeKey,'1');close();}
 dialog.addEventListener('cancel',e=>{e.preventDefault();finish(index>=0||first);});
 function draw(){
  dialog.replaceChildren();
  const wrap=node('div',undefined,'pax-guide-wrap');
  const header=node('div',undefined,'pax-guide-header');
  header.append(node('strong',mode==='agenda'?'PAX AGENDA':'PAX DIM'),node('span',index<0?'Para refletir':(index+1)+' / '+steps.length));
  const dismiss=node('button','×','pax-guide-dismiss');dismiss.setAttribute('aria-label','Fechar tutorial');dismiss.onclick=()=>finish(index>=0||first);header.append(dismiss);wrap.append(header);
  if(index<0){
   const mark=node('div','✦','pax-guide-orb');wrap.append(mark,node('h1',greet[0]),node('p',greet[1],'pax-guide-sub'));
   const block=node('blockquote','“'+q.q+'”','pax-guide-quote');const source=node('a',q.a+' · '+q.s+(q.translated?' · tradução livre':''),'pax-guide-source');source.href=q.url;source.target='_blank';source.rel='noopener noreferrer';block.append(source);wrap.append(block);
   const go=node('button',first?'Começar tutorial':'Entrar no PAX','pax-guide-primary');go.onclick=()=>{if(first){index=0;draw();}else finish(false);};wrap.append(go);
   const other=node('button',first?'Pular por enquanto':'Rever tutorial','pax-guide-secondary');other.onclick=()=>{if(first)finish(true);else{index=0;draw();}};wrap.append(other);
  }else{
   const step=steps[index],progress=node('div',undefined,'pax-guide-progress');steps.forEach((_,j)=>{const bar=node('span');if(j<=index)bar.className='on';progress.append(bar);});wrap.append(progress,node('div',step[0],'pax-guide-orb'),node('h1',step[1]),node('p',step[2],'pax-guide-sub'),node('div',step[3],'pax-guide-affirm'));
   const nav=node('div',undefined,'pax-guide-nav');const back=node('button','Voltar','pax-guide-secondary');back.onclick=()=>{index--;draw();};const next=node('button',index===steps.length-1?'Vamos lá!':'Continuar','pax-guide-primary');next.onclick=()=>{if(index===steps.length-1)finish(true);else{index++;draw();}};nav.append(back,next);wrap.append(nav);
  }dialog.append(wrap);
 }
 draw();document.body.append(dialog);dialog.showModal();
}
function bindFinance(){
 const original=window._doLoginUser;if(typeof original!=='function')return;
 window._doLoginUser=function(u){const result=original.apply(this,arguments);if(u&&u.id){show(u.id,'finance');const help=document.getElementById('pax-guide-finance');if(help){help.onclick=()=>show(u.id,'finance',true);}}return result;};
}
window.PaxGuide={show,close,bindFinance,replay:function(){if(context)show(context.id,context.mode,true);}};
bindFinance();
})();
