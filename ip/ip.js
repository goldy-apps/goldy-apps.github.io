(()=>{'use strict';
const root=document.getElementById('goldy-ip');if(!root)return;
const apps={english:['金耀魔法英语','Goldy Magic English'],drive:['金耀魔法云盘','Goldy Magic Drive'],ledger:['金耀魔法记账本','Goldy Magic Ledger'],destiny:['金耀魔法命理','Goldy Magic Destiny'],memory:['金耀魔法记忆','Goldy Magic Memory'],world:['金耀魔法世界','Goldy Magic World'],mail:['金耀魔法邮箱','Goldy Magic Mail'],marketing:['金耀魔法营销','Goldy Magic Marketing'],period:['金耀魔法生理期','Goldy Magic Period'],resume:['金耀魔法简历','Goldy Magic Resume']};
const params=new URLSearchParams(location.search),a=params.get('app'),app=Object.hasOwn(apps,a)?a:null;
const buttons=[...root.querySelectorAll('[data-ip-filter]')],cards=[...root.querySelectorAll('[data-ip-card]')];
if(app){const h=root.querySelector('#ip-app-context');h.hidden=false;h.dataset.zh=apps[app][0]+' · 独立知识产权信息（继承官网统一政策）';h.dataset.en=apps[app][1]+' · Product IP information (inherits website policy)';root.querySelector('#ip-app-link').hidden=false;}
function language(){const h=root.querySelector('#ip-app-context');if(app)h.textContent=document.documentElement.lang==='en'?h.dataset.en:h.dataset.zh;}
function select(key){buttons.forEach(b=>{const yes=b.dataset.ipFilter===key;b.classList.toggle('selected',yes);b.setAttribute('aria-pressed',String(yes));});cards.forEach(c=>{const scopes=c.dataset.ipApps.split(' ');c.hidden=!!(app&&c.dataset.ipApps&&!scopes.includes('*')&&!scopes.includes(app))||(key!=='all'&&!c.dataset.ipCategories.split(' ').includes(key));});}
buttons.forEach(b=>b.addEventListener('click',()=>select(b.dataset.ipFilter)));
new MutationObserver(language).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
language();select('all');
})();