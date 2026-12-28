// Build the two standalone pages from the existing app and the PJs changes.
// Run from the checkout root with: node pjs/build.cjs
// Keep profile data out of patches, assets and logs. Never commit dist/.
const fs = require('node:fs');
const {execFileSync} = require('node:child_process');
const assert = require('node:assert/strict');
const out = 'dist/app.html';
if (!fs.readFileSync('app.html').equals(fs.readFileSync('index.html'))) {
  throw new Error('As duas paginas de origem precisam estar sincronizadas.');
}
fs.mkdirSync('dist', {recursive:true});
fs.copyFileSync('app.html', out);
execFileSync('git', ['apply', '-p0', '--directory=dist', 'pjs/profile.patch'], {stdio:'inherit'});

let page = fs.readFileSync(out, 'utf8');
const marker = '/*__PJ_VIEW__*/';
assert.equal(page.split(marker).length, 2);
page = page.replace(marker, () => fs.readFileSync('pjs/company.js', 'utf8'));
const icons = ['orbital','circuito','prisma','radar','hexa','sizai','triad','crivo','thays'];
for (const name of icons) {
  const path = 'pjs/' + name + '.webp';
  assert.equal(page.split(path).length, 2, 'Imagem ausente ou duplicada: '+name);
  page = page.replace(path, 'data:image/webp;base64,' + fs.readFileSync(path).toString('base64'));
}
const card='<button class="paxag-launch" type="button" onclick="PaxAgenda.open()"><span class="paxag-launch-icon" aria-hidden="true">▦</span><span>PAX Agenda<small>Calendário compartilhado</small></span><b aria-hidden="true">›</b></button>';
const entry='    <!-- Área de entrada de PIN (oculta inicialmente) -->';
assert.equal(page.split(entry).length,2);
page=page.replace('      </section>\n    </div>\n\n'+entry,'      </section>\n'+card+'\n    </div>\n\n'+entry);
assert.equal(page.split('class="paxag-launch"').length,2);
const install='<button type="button" id="pax-install">Instalar PAX no dispositivo</button><div id="pax-install-help" hidden>Android ou notebook: no Chrome ou Edge, procure Instalar aplicativo no menu. iPhone: no Safari, toque em Compartilhar e Adicionar à Tela de Início. O PAX usa conexão para sincronizar os dados.</div>';
page=page.replace(card,()=>card+install);
page=page.replace('</head>','<link rel="manifest" href="/manifest.webmanifest"><link rel="apple-touch-icon" sizes="180x180" href="/pax-icon-180.png">\n</head>');

page=page.replace('</head>',()=>'<style>'+fs.readFileSync('pjs/agenda.css','utf8')+'\n'+fs.readFileSync('pjs/guide.css','utf8')+'</style>\n</head>');
page=page.replace('</body>',()=>'<script>'+fs.readFileSync('pjs/agenda-extras.js','utf8')+'\n'+fs.readFileSync('pjs/agenda.js','utf8')+'\n'+fs.readFileSync('pwa/install.js','utf8')+'\n'+fs.readFileSync('pjs/guide.js','utf8')+'</script>\n</body>');
const bar='<button id="pax-guide-finance" type="button" aria-label="Rever tutorial financeiro">?</button>';
assert.equal(page.split('<button id="logBtn"').length,2);
page=page.replace('<button id="logBtn"',bar+'<button id="logBtn"');
assert.ok(page.includes('id="lsav-pjs"'));
assert.equal(page.split('v1.147.590').length,3);
page=page.replaceAll('v1.147.590','v1.151.594');
for (const id of ['lsav-pjs-sizai','lsav-pjs-crivo','lsav-pjs-triad','lsav-pjs-thays']) {
  assert.equal(page.split('id="'+id+'"').length,2,'Perfil ausente ou duplicado: '+id);
}
assert.ok(!/AIza[\\w-]{10,}/.test(page),'Chave Firebase desnecessária no cliente');
assert.ok(page.includes('function prepareProfileView()'));
fs.writeFileSync(out, page);
fs.copyFileSync(out,'dist/index.html');
for(const name of ['manifest.webmanifest','sw.js','pax-icon-180.png','pax-icon-192.png','pax-icon-512.png'])fs.copyFileSync('pwa/'+name,'dist/'+name);
console.log('PAX DIM: duas paginas geradas com cinco perfis empresariais independentes.');
