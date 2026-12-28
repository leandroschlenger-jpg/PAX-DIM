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
assert.ok(page.includes('id="lsav-pjs"'));
assert.equal(page.split('v1.147.590').length,3);
for (const id of ['lsav-pjs-sizai','lsav-pjs-crivo','lsav-pjs-triad','lsav-pjs-thays']) {
  assert.equal(page.split('id="'+id+'"').length,2,'Perfil ausente ou duplicado: '+id);
}
assert.ok(!/AIza[\\w-]{10,}/.test(page),'Chave Firebase desnecessária no cliente');
assert.ok(page.includes('function prepareProfileView()'));
fs.writeFileSync(out, page);
fs.copyFileSync(out,'dist/index.html');
console.log('PAX DIM: duas paginas geradas com cinco perfis empresariais independentes.');
