(function(){
'use strict';
let prompt=null;
const button=document.getElementById('pax-install'),help=document.getElementById('pax-install-help');
const standalone=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
function refresh(){if(!button)return;button.hidden=standalone();if(standalone())help.hidden=true;}
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();prompt=e;refresh();});
window.addEventListener('appinstalled',()=>{prompt=null;button.hidden=true;help.hidden=true;});
button.onclick=async()=>{
 if(prompt){const p=prompt;prompt=null;await p.prompt();await p.userChoice;refresh();return;}
 help.hidden=!help.hidden;
};
if('serviceWorker' in navigator&&window.isSecureContext){navigator.serviceWorker.register('/sw.js',{scope:'/'}).catch(()=>{});}
refresh();
})();
