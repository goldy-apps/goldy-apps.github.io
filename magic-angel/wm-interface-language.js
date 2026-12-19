/* The Lesson 1 gate controls interface copy, not lesson or assessment content. */
(() => {
 'use strict';
 const pairs = [
  ['Words','听单词','读单词','说单词','写单词','单词'],['Phrases','听词组','读词组','说词组','写词组','词组'],
  ['Sentences','听短句','读短句','说短句','写短句','短句'],['Passages','听短文','读短文','说短文','写短文','短文'],
  ['Listening','听力'],['Speaking','口语'],['Reading','阅读'],['Writing','写作'],
  ['Learned','已学','已学会'],['Favorites','收藏'],['Favorites only','仅看收藏','只看收藏'],
  ['Repeats','每条英中重复','重复次数'],['Loop','循环'],['Sleep timer','定时关闭','睡眠定时'],
  ['Spelling','拼写朗读','拼写'],['On','读拼写','开'],['Off','不读拼写','不定时','播完停止','关'],['All','全部循环'],['Item','单条循环'],
  ['Play','播放'],['Pause','暂停'],['Next','下一条','下一题','下一步'],['Previous','上一条','上一题','上一步'],
  ['Finish','完成'],['Start','开始'],['Back','返回'],['Back to Me','返回我的'],['Back to activities','返回学习活动'],
  ['Close','关闭'],['Settings','设置'],['Select course','课次','选择课次'],['Select level','关卡','选择关卡'],
  ['Home','首页','返回首页'],['Match','配对'],['Class','课堂'],['Me','我的'],['Magic Classroom','魔法课堂'],
  ['Classroom Practice','课堂练习'],['Magic Match','魔法配对'],['Intensive Practice','强化训练'],
  ['Course path','学习路线','学习路径'],['Growth','成长'],['Progress','进度'],['Learning records','学习记录'],
  ['Reading speed','朗读语速','语速'],['Voice','音色'],['Recording','录音'],['Record','开始录音'],['Stop','停止'],['Retry','重试'],
  ['Try again','重新作答','再试一次'],['Next Level','进入下一关'],['Hint','提示'],['New Batch','换一批'],
  ['Pending','待完成','待通关'],['Completed','已完成','已通关'],['Waiting to sync','待同步'],
  ['All courses','全部课程'],['Help & Settings','提醒与设置'],['Choose a level','选择关卡'],
  ['Listening Practice','听力收听'],['Speaking Practice','口语训练'],['Reading Practice','阅读训练'],['Writing Practice','写作训练'],
  ['Progress saved','已保存'],['Refresh','刷新'],['Account','账号'],['Log in','登录'],['Create account','创建账号'],['Log out','退出登录'],
  ['Email','邮箱'],['Password','密码'],['Confirm password','确认密码'],['Reset password','重置密码'],
  ['Show answer','查看答案'],['Hide answer','隐藏答案'],['Listen','收听'],['Check','检查'],
  ['Clear','清除'],['Continue','继续'],['Learning Stats','学习统计'],
  ['All items','普通练习'],['Regular practice','普通练习'],['Favorites','收藏练习'],
  ['Pronunciation','单词朗读'],['Sound effects','游戏音效'],['Lesson complete','本课学习完成'],
  ['Level Complete','本关已完成','本关完成'],['Board Cleared','本级全部词已完成'],
  ['Playing','正在播放'],['Paused','已暂停'],['Loading','正在准备语音','正在加载'],
  ['Learned words','已学会单词'],['Failed to fetch / Retry','请重试'],['Results','结果'],['Correct','答对了','已答对'],
  ['Word meaning','中文释义'],['Show meaning','显示中文'],['Hide meaning','隐藏中文'],
  ['Courses','课程'],['Study','学习'],['Level','等级'],['Categories','分类'],['Filter','筛选']
 ];
 const normalized=s=>s.trim().replace(/\s+/g,' ');
 function translate(s,english,secondary=false) {
  if(typeof s!=='string'||!s.trim())return s;
  const raw=normalized(s), m=raw.match(/^([‹›←→✓☆★♥❤️\s]*)(.*?)(\s+\d+(?:\s*\/\s*\d+)?)?$/u);
  if(!m)return s;
  const [,prefix,body,count='']=m;
  if(english&&/^Failed to fetch\s*·\s*请重试/.test(body))return 'Failed to fetch / Retry';
  if(english&&/^\d+\s*分钟$/.test(body))return body.replace(/\s*分钟$/,' min');
  if(english&&/^Choose a level!?\s*[·/]\s*选择关卡$/i.test(body))return 'Choose a level';
  if(english&&/^Level Complete!?\s*[·/]\s*(?:本关完成|本关已完成)$/i.test(body))return 'Level Complete';
  if(english&&/^第\s*\d+\s*课$/.test(body))return prefix+'Lesson '+body.match(/\d+/)[0]+count;
  if(english&&/^第1课：入门指南(?:\s*[·/]\s*A1)?(?:\s*✓)?$/.test(body))return 'Lesson 1: Getting Started'+(body.includes('A1')?' · A1':'')+(body.endsWith('✓')?' ✓':'');
  if(english&&/^A1\s*[·/]\s*第\s*\d+\s*课/.test(body))return 'A1 · Lesson '+body.match(/第\s*(\d+)/)[1]+(body.includes('入门指南')?': Getting Started':'');
  if(english&&/^第\s*\d+\s*课\s*[·/]\s*(?:A1|待分级)(?:\s*✓)?$/.test(body))return 'Lesson '+body.match(/\d+/)[0]+' · '+(body.includes('A1')?'A1':'Unclassified')+(body.endsWith('✓')?' ✓':'');
  if(english&&/^选择课次\s*[·/]\s*第\s*\d+\s*课/.test(body))return 'Select course · Lesson '+body.match(/\d+/)[0];
  const seps='(?:\\s*(?:·|/|／)\\s*|\\s+)';
  for(const [en,...zh] of pairs) {
   const key=body.toLowerCase(), direct=key===en.toLowerCase(), chinese=zh.includes(body);
   const both=zh.some(cn=>{
    if(!body.includes(cn)||!key.includes(en.toLowerCase()))return false;
    return normalized(body.replace(new RegExp(seps,'g'),' ')).toLowerCase()===(cn+' '+en).toLowerCase() ||
      normalized(body.replace(new RegExp(seps,'g'),' ')).toLowerCase()===(en+' '+cn).toLowerCase();
   });
   if(!direct&&!chinese&&!both)continue;
   // English already inside a control is retained; don't add Chinese to existing English-only areas.
   if(direct&&!secondary)return s;
   return prefix+(english?en:both||secondary?en+' / '+(zh.find(cn=>body.includes(cn))||zh[0]):body)+count;
  }
  return s;
 }
 function isEnglish(){try{const k='goldy.english.interface-language',v=localStorage.getItem(k);if(localStorage.getItem(k+'.explicit-choice')==='1'&&['zh','en'].includes(v))return v==='en';}catch{}return window.WMGettingStarted?.completion?.().englishUnlocked===true;}
 const remembered=new WeakMap(), groups=new WeakMap();
 function semanticText(el,english){
  const units=[...el.children].filter(n=>n.classList.contains('wm-semantic-unit')||n.tagName==='WBR');
  let cell=groups.get(el);
  if(!units.length){if(cell){cell.replacement.remove();groups.delete(el);}return;}
  const exact=units.map(n=>n.textContent).join('');
  const shown=translate(exact,english);
  if(!cell&&shown===exact)return;
  if(!cell||cell.replacement.parentNode!==el){
   const replacement=document.createElement('span');replacement.className='goldy-localized-copy';
   units[0].before(replacement);cell={replacement};groups.set(el,cell);
  }
  if(cell.replacement.textContent!==shown)cell.replacement.textContent=shown;
  if(cell.replacement.hidden!==(shown===exact))cell.replacement.hidden=shown===exact;
  for(const n of units)if(n.hidden!==(shown!==exact))n.hidden=shown!==exact;
 }
 function replace(target,key,current,make,apply) {
  let old=remembered.get(target);if(!old){old={};remembered.set(target,old);}
  const source=old[key]?.rendered===current ? old[key].source : current;
  const rendered=make(source);
  old[key]={source,rendered};
  if(current!==rendered)apply(rendered);
 }
 const textControls='button,a,label,option,legend,summary,[role=tab],[role=status],.goldy-footer-state,#dialog-title,.setting-row>span,.finish-copy strong,.finish-copy small,#status,#dialog-content h2,#types button>span';
 const supported=textControls+',[aria-label],[placeholder]';
 const excluded='#goldy-onboarding,#goldy-coachmark,#goldy-share-menu,#goldy-release-version,.l6-word,.wm-intro-choices,.match-tile,.l6-unit,.wm-practice-question,.study-question,[data-learning-unit],#transcript,#translation,#english';
 function refresh(){
  if(!document.body)return;
  const english=isEnglish(), mode=english?'en':'bilingual';
  if(document.documentElement.dataset.goldyInterface!==mode)document.documentElement.dataset.goldyInterface=mode;
  for (const el of document.body.querySelectorAll(supported)){
   if(el.closest(excluded))continue;
   for(const attr of ['aria-label','title','placeholder']){
    const value=el.getAttribute(attr);
    if(value)replace(el,attr,value,v=>translate(v,english),v=>el.setAttribute(attr,v));
   }
   const isTextControl=el.matches(textControls);
   if(!isTextControl||el.matches('#types button>span'))continue;
   if(el.matches('#types button')&&el.querySelector('small')){
    const isWalkman=!!el.querySelector('.type-zh');
    const chinese=el.querySelector(isWalkman?'.type-zh':'small');
    const en=isWalkman?el.querySelector('small').textContent:[...el.childNodes].filter(n=>n.nodeType===3).map(n=>n.data).join('').trim();
    if(chinese.hidden!==english)chinese.hidden=english;
    if(english!==el.classList.contains('goldy-single-caption'))el.classList.toggle('goldy-single-caption',english);
    if(en){const name=english?en:en+' / '+chinese.textContent;if(el.getAttribute('aria-label')!==name)el.setAttribute('aria-label',name);}
    continue;
   }
   semanticText(el,english);
   // Button text may contain an icon or a select. Update its text nodes only.
   for(const n of [...el.childNodes]){
    if(n.nodeType===3 && n.data.trim()){
      replace(n,'text',n.data,v=>{const value=translate(v,english);return value===v?v:v.match(/^\s*/)[0]+value+v.match(/\s*$/)[0];},v=>{n.data=v;});
    }
   }
  }
 }
 let queued=false;
 function queue(){if(queued)return;queued=true;requestAnimationFrame(()=>{queued=false;refresh();});}
 function init(){
  if(!document.body)return;
  const style=document.createElement('style');
  style.textContent='#types button.goldy-single-caption small[hidden], #types button.goldy-single-caption .type-zh[hidden],.wm-semantic-unit[hidden],.goldy-localized-copy[hidden],wbr[hidden]{display:none!important}';
  document.head.append(style);
  new MutationObserver(queue).observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['aria-label','title','placeholder']});
  for(const event of ['storage','pageshow','goldy-learning-sync-status','goldy-intro-completion','wm-study-updated'])window.addEventListener(event,queue);
  refresh();
 }
 window.WMInterfaceLanguage={translate,isEnglish,refresh};
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
