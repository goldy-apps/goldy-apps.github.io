(()=>{'use strict';
const root=document.getElementById('goldy-ip');if(!root)return;
const apps={destiny:['魔法命理','Destiny'],mail:['魔法邮箱','Mail'],memory:['魔法记忆','Memory'],english:['魔法英语','English'],ledger:['魔法记账','Ledger'],resume:['魔法简历','Resume'],drive:['魔法云盘','Drive'],world:['魔法世界','World'],marketing:['魔法营销','Marketing'],period:['魔法生理期','Period']};
const legal={original:['原创保护','Original'],design:['设计保护','Design'],code:['代码保护','Code'],copyright:['版权保护','Copyright'],brand:['品牌保护','Brand'],technology:['技术保护','Technology'],secret:['商业秘密','Secrets']};
const primary={all:['全部','All'],official:['官方声明','Statements'],shared:['通用体系','Shared'],...apps};
const subs={official:legal,shared:{interaction:['交互设计','Interaction']},destiny:{cast:['起卦体系','Casting'],scene:['情景识别','Context'],reading:['解卦体系','Reading'],library:['知识宝库','Library'],interaction:['交互设计','Interaction'],architecture:['技术架构','Architecture']},mail:{reader:['阅读界面','Reading']},english:{visual:['人物动画','Animation']}};
const map={folder:['shared','interaction'],'destiny-scene':['destiny','reading'],'destiny-mind':['destiny','scene'],'destiny-fusion':['destiny','reading'],'mail-reader':['mail','reader'],'english-visual':['english','visual']};
const cards=[...root.querySelectorAll('[data-ip-card]')],byId=new Map(cards.map(c=>[c.dataset.ipCard,c]));
const nav=root.querySelector('#ip-navigation'),list=root.querySelector('#ip-list'),detail=root.querySelector('#ip-detail');
const original=root.querySelector('#ip-original-declaration'),intro=root.querySelector('#ip-policy-intro');
const app=new URLSearchParams(location.search).get('app'),initial=Object.hasOwn(apps,app)?app:'all';
const en=()=>document.documentElement.lang==='en',tr=p=>p[en()?1:0],textIn=(node)=>node?.dataset[en()?'en':'zh']||node?.textContent||'';
const make=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=txt;return e};
const glyph='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true"><path d="M3 5h7l2 3h9v12H3z"/></svg>';
let state={p:initial,s:'all',d:''};let offsets=[0,0];
function valid(st){const p=Object.hasOwn(primary,st.p)?st.p:initial,s=st.s==='all'||Object.hasOwn(subs[p]||{},st.s)?st.s:'all';const d=byId.has(st.d)&&Object.hasOwn(map,st.d)&&visible(st.d,p,s)?st.d:'';return {p,s,d};}
function visible(id,p,s){const m=map[id];return !!m&&(p==='all'||m[0]===p)&&(s==='all'||m[1]===s);}
function decode(){const q=new URLSearchParams(location.hash.slice(1));return valid({p:q.get('p')||initial,s:q.get('s')||'all',d:q.get('work')||''});}
function save(p,s,d='',replace=false){state=valid({p,s,d});const hash=new URLSearchParams({p:state.p,s:state.s});if(state.d)hash.set('work',state.d);history[replace?'replaceState':'pushState'](null,'','#'+hash);render();}
function rail(items,selected,level){const r=make('div','ip-folder-rail ip-level-'+level),fixed=make('div','ip-folder-fixed'),scroll=make('div','ip-folder-scroll');
 r.setAttribute('role','group');r.setAttribute('aria-label',level===1?'Product categories':'Module categories');
 const button=(id,pair)=>{const b=make('button','ip-folder');b.type='button';b.setAttribute('aria-pressed',String(id===selected));b.title=tr(pair);b.innerHTML=glyph; b.append(make('span','',tr(pair)));b.addEventListener('click',()=>{offsets[level-1]=scroll.scrollLeft;if(level===1){offsets[1]=0;save(id,'all')}else save(state.p,id);});return b};
 fixed.append(button('all',['全部','All']));Object.entries(items).filter(([id])=>id!=='all').forEach(([id,pair])=>scroll.append(button(id,pair)));r.append(fixed,scroll);scroll.addEventListener('scroll',()=>{offsets[level-1]=scroll.scrollLeft});requestAnimationFrame(()=>scroll.scrollLeft=offsets[level-1]);return r;}
function cloneVisible(node){const x=node.cloneNode(true);x.removeAttribute('id');x.hidden=false;x.querySelectorAll('[data-zh],[data-en]').forEach(y=>y.textContent=textIn(y));return x;}
function compact(id){const src=byId.get(id),btn=make('button','ip-work-card');btn.type='button';const h=src.querySelector('h2 span'),dd=src.querySelectorAll('dd');btn.append(make('strong','',textIn(h)),make('small','',tr(primary[map[id][0]])+' · '+tr(subs[map[id][0]][map[id][1]])),make('span','',textIn(dd[1])));const date=[...src.querySelectorAll('dl>div')].find(x=>/开发记录|设计确认日期/.test(x.querySelector('dt')?.dataset.zh||x.querySelector('dt')?.textContent||''));if(date)btn.append(make('small','',textIn(date.querySelector('dd'))));btn.addEventListener('click',()=>save(state.p,state.s,id));return btn;}
function render(){nav.replaceChildren();list.replaceChildren();detail.replaceChildren();const {p,s,d}=state;
 nav.hidden=!!d;list.hidden=!!d;detail.hidden=!d;
 if(d){const back=make('button','ip-return',en()?'← Back to works':'← 返回成果列表');back.addEventListener('click',()=>save(p,s));detail.append(back,cloneVisible(byId.get(d)));return;}
 nav.append(rail(primary,p,1));nav.append(rail(subs[p]||{},s,2));
 if(p==='official'){if(s==='all'||s==='original')list.append(cloneVisible(original));if(s==='all')list.append(cloneVisible(intro));if(s!=='all')list.append(cloneVisible(byId.get(s)));return;}
 const ids=Object.keys(map).filter(id=>visible(id,p,s));ids.forEach(id=>list.append(compact(id)));if(!ids.length)list.append(make('p','ip-empty',en()?'No works registered in this category yet.':'本分类暂无已登记成果。'));
}
function context(){if(initial==='all')return;const h=root.querySelector('#ip-app-context');h.hidden=false;h.textContent=tr(apps[initial])+(en()?' · Product IP information':' · 独立知识产权信息');root.querySelector('#ip-app-link').hidden=false;}
addEventListener('popstate',()=>{state=decode();render()});addEventListener('hashchange',()=>{state=decode();render()});
new MutationObserver(()=>{context();render()}).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});state=decode();context();render();
})();
