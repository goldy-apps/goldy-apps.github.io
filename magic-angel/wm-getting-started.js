/* New independent introductory course. Its ID is intentionally outside all legacy course IDs. */
(()=>{'use strict';
const id='goldy-getting-started-1',titleEn='Lesson 1 · Getting Started';
const sections=[
['01 · Welcome','欢迎',[
['Welcome to Goldy Magic English.','欢迎来到金耀魔法英语。'],
['This app helps you learn English step by step.','这款软件帮助你循序渐进地学习英语。'],
['You can listen, speak, read and write as you learn.','你可以在学习过程中练习听、说、读、写。']]],
['02 · English Levels','英语等级',[
['The learning path uses six CEFR levels: A1, A2, B1, B2, C1 and C2.','学习路径采用六个 CEFR 等级：A1、A2、B1、B2、C1 和 C2。'],
['Start with the level and lesson shown on your learning path.','从学习路径上显示的等级和课程开始。']]],
['03 · Main Navigation','主导航',[
['Home opens the home page. Match opens Magic Match.','Home（首页）打开首页。Match（配对）打开魔法配对。'],
['Class opens Magic Classroom. Me opens your personal page and settings.','“课堂”打开魔法课堂。“我的”打开你的个人页面和设置。']]],
['04 · Magic Classroom','魔法课堂',[
['Magic Classroom teaches words, phrases, sentences and knowledge points.','魔法课堂讲解单词、词组、句子和知识点。'],
['Read each English line with its Chinese meaning, then listen and repeat.','对照中文释义读每行英文，然后听一遍，再跟读。']]],
['05 · Classroom Practice','课堂练习',[
['Classroom Practice checks what you have learned in the lesson.','课堂练习检查你在课程中学到的内容。'],
['Choose an answer, check it and continue to the next question.','选择一个答案，核对后继续下一题。'],
['Use Next to move forward, Previous to return, Finish to complete the practice, and Back to leave the page.','用 Next 前进，用 Previous 返回，用 Finish 完成本次练习，用 Back 离开页面。'],
['A correct answer shows a check mark. Continue to the next question, or Try again after a mistake.','答对时会显示勾号。继续下一题，答错后可以再试一次。']]],
['06 · Magic Match','魔法配对',[
['Magic Match pairs English words with their Chinese meanings.','魔法配对将英文单词与中文释义配对。'],
['Tap a card to hear it. If you make a mistake, the words will be added to your review queue.','点击卡片可以听读。如果配对错误，相关单词会被加入复习队列。']]],
['07 · Four English Skills','四项英语技能',[
['Listening, Speaking, Reading and Writing are Light of Wisdom, Blessed Voice, Magic Awakening and Guardian Halo.','听力、口语、阅读和写作分别对应“启蒙之光”“祝福之声”“魔法唤醒”和“守护之环”。'],
['Use the words, phrases and sentences from your current lesson.','使用当前课程中的单词、词组和句子进行练习。']]],
['08 · Personalised Review','个性化复习',[
['Personalized Mistake Mini-Lessons appear in the Passages section of Listening and revisit mistakes from practice and matching.','个性化错题小课堂显示在听力训练的听短文模块中，用来回顾课堂练习和配对中的错题。'],
['Review the explanation, then try the related learning again.','阅读讲解，然后重新练习相关内容。']]],
['09 · Settings','设置',[
['Settings lets you adjust the reading voice and playback speed.','你可以在设置中调整朗读音色和播放速度。'],
['The reading speed ranges from 0.5× to 1.5×. It changes playback, not your recording speed.','朗读语速范围为 0.5 倍至 1.5 倍。它只改变播放速度，不会改变你的录音速度。'],
['Tap a speaker button to play. Tap it again or choose another passage to stop.','点击小喇叭开始播放。再次点击或选择其他段落即可停止当前播放。']]],
['10 · Learning Progress','学习进度',[
['Your lesson progress and practice results are saved as you learn.','学习过程中，课程进度和练习结果会自动保存。'],
['Continue from your learning path and review mistakes when they appear.','从学习路径继续学习，并在错题出现时进行复习。']]]
];
const brandRows=[
 [
  "Our Brand Name",
  "我们的品牌名称"
 ],
 [
  "Gold",
  "黄金、金子"
 ],
 [
  "Golden",
  "金色的、金质的"
 ],
 [
  "Goldy",
  "可用作人名或昵称，没有固定的普通英语词义。"
 ],
 [
  "Why do we call it Goldy?",
  "为什么我们将它命名为 Goldy？"
 ],
 [
  "Goldy is our brand name, inspired by gold and the idea of shining.",
  "Goldy 是我们的品牌名称，灵感来自黄金和闪耀的寓意。"
 ],
 [
  "We call it “金耀” in Chinese.",
  "我们将它的中文品牌名称定为“金耀”。"
 ],
 [
  "“金耀” is a creative brand name, not a literal translation of Goldy.",
  "“金耀”是创意品牌命名，并不是 Goldy 的字面翻译。"
 ]
];
const brandPhrases=[
 ['brand name','品牌名称'],['inspired by','受到……启发'],['the idea of shining','闪耀的寓意'],
 ['in Chinese','用中文'],['a creative brand name','一个创意品牌名称'],['a literal translation','字面翻译']
];
const cards=[
// This exact legacy order is a storage contract for existing Magic Match cards.
// Do not remove or reorder entries merely because a word is no longer used in a sentence.
['Goldy','人名或昵称，无固定普通词义'],['Magic','魔法'],['English','英语'],['learn','学习'],['step','步骤'],['step by step','循序渐进地'],['listen','听'],['speak','说'],['read','读'],['write','写'],['level','等级'],['lesson','课程'],['start','开始'],['Home','首页'],['Growth','成长'],['progress','进度'],['Class','课堂'],['Me','我的'],['account','账号'],['setting','设置'],['Magic Classroom','魔法课堂'],['word','单词'],['phrase','词组'],['sentence','句子'],['knowledge point','知识点'],['meaning','释义'],['repeat','跟读'],['Classroom Practice','课堂练习'],['check','检查'],['continue','继续'],['question','题目'],['answer','答案'],['Magic Match','魔法配对'],['pair','配对'],['card','卡片'],['tap','点击'],['try again','再试一次'],['Listening','听力'],['Speaking','口语'],['Reading','阅读'],['Writing','写作'],['practise','练习'],['Personalized Mistake Mini-Lesson','个性化错题小课堂'],['Light of Wisdom','启蒙之光'],['Blessed Voice','祝福之声'],['Magic Awakening','魔法唤醒'],['Guardian Halo','守护之环'],['mistake','错误'],['review','复习'],['explanation','讲解'],['voice','音色'],['playback speed','播放速度'],['speaker','扬声器'],['recording','录音'],['button','按钮'],['save','保存'],['result','结果'],['check mark','勾号'],['appear','出现'],['current','当前的'],['select','选择'],['choose','选择'],['Start','开始'],['Next','下一步'],['Previous','上一步'],['Back','返回'],['Listen','收听'],['Play','播放'],['Stop','停止'],['Correct','正确'],['Try again','再试一次'],['Continue','继续'],['Review','复习'],['Match','配对']
];
const unique=[...new Map(cards.map(x=>[x[0].toLowerCase(),x])).values()];cards.splice(0,cards.length,...unique);
const phrases=[...new Set(cards.filter(x=>x[0].includes(' ')).map(x=>x[0]))];
const additionalTermsBySection={
  2:['account','setting'],
  3:['word','phrase','sentence','knowledge point'],
  4:['select'],
  5:['pair'],
  6:['practise'],
  7:['Personalized Mistake Mini-Lesson'],
  9:['save','result','Growth']
};
const words=cards.filter(x=>!x[0].includes(' '));
function mount(root){
 const audio=window.WMA1Audio, icon=window.WMStudyIcons;
 const mk=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text)e.textContent=text;if(e.classList.contains('l6-zh')||e.classList.contains('goldy-course-code'))e.lang='zh-CN';else if(e.classList.contains('l6-en')||e.classList.contains('l6-heading')||e.classList.contains('intro-brand-kicker')||tag==='h1')e.lang='en';return e;};
 const shell=mk('div','l6-shell l6-overview wm-intro');root.replaceChildren(shell);
 const all=[];let active=null,display=null;const shownWords=new Set(['goldy']);
 const hide='goldy-filter-hidden',visible=e=>!e.closest('.'+hide+', [hidden]');
 const role=e=>e.closest('[data-display-role]')?.dataset.displayRole||(e.matches('h1,h2,h3,.intro-brand-kicker')||e.closest('.l6-headtext,.l6-overview-type-title,.intro-brand-title')?'heading':'theory');
 const locale=e=>e.lang==='en'?'en-GB':'zh-CN';
 const liveParts=target=>[...target.querySelectorAll('[lang="en"],[lang="zh-CN"]')].filter(e=>visible(e)&&!e.closest('#a1-assessment,.a1-assessment-actions,.goldy-classroom-footer')).map(e=>({text:e.textContent.trim(),locale:e.classList.contains('goldy-course-code')&&display?.mode.english&&!display?.mode.chinese?'en-GB':locale(e)})).filter(x=>x.text);
 const playCard=(key,target)=>{stopActive();const parts=liveParts(target);if(!parts.length)return;audio.registerNarration(key,parts);audio.play('section-'+key);};
 function stopActive(){audio.stop();if(active){icon?.set(active,'speaker',active.dataset.playLabel);active=null;}}
 function speak(id,parts,label,target=null){audio.registerNarration(id,parts);const b=mk('button','a1-speaker','');b.type='button';b.dataset.playLabel=label;b.setAttribute('aria-label',label);icon?.set(b,'speaker',label);b.addEventListener('click',async()=>{const wasActive=active===b;stopActive();if(wasActive)return;if(target){const current=liveParts(target);if(!current.length)return;audio.registerNarration(id,current);}active=b;icon?.set(b,'stop','停止朗读');await audio.play('section-'+id);if(active===b){active=null;icon?.set(b,'speaker',label);}});return b;}
 const head=mk('header','l6-overview-head');const ht=mk('div','l6-headtext');const titleZh='入门指南';ht.append(mk('p','goldy-course-code','1'),mk('h1','goldy-course-theme','Getting Started'),mk('p','l6-zh',titleZh));
 const courseOpening=[{text:'1',locale:'zh-CN'},{text:'Getting Started',locale:'en-GB'},{text:titleZh,locale:'zh-CN'}];
 head.append(ht,speak('getting-started-all',courseOpening,'朗读第一课',shell));shell.append(head);
 const brand=mk('article','l6-unit intro-brand');
 const brandHead=mk('header','intro-brand-head');
 const brandTitle=mk('div','intro-brand-title');
 const glossary=mk('dl','intro-brand-glossary');glossary.dataset.displayRole='keywords';
 const story=mk('section','intro-brand-story');
 const narration=[{text:'Goldy',locale:'en-GB'}];
 brandTitle.append(mk('h2','l6-heading','Goldy'));
 for(const [i,[en,zh]] of brandRows.entries()){
  if(i===0)brandTitle.append(mk('p','intro-brand-kicker',en),mk('p','l6-zh',zh));
  else if(i<=3){
   const entry=mk('div','intro-brand-term');
   entry.append(mk('dt','l6-en',en),mk('dd','l6-zh',zh));
   glossary.append(entry);
  }else{
   const row=mk('div',i===4?'intro-brand-story-head':'intro-brand-row');
   row.append(mk(i===4?'h3':'p','l6-en',en),mk('p','l6-zh',zh));
   story.append(row);
  }
  narration.push({text:en,locale:'en-GB'},{text:zh,locale:'zh-CN'});
 }
 brandHead.append(brandTitle,speak('getting-started-brand',narration,'朗读品牌讲解',brand));
 brand.append(brandHead,glossary,story);
 shell.append(brand);all.push(...narration);
 sections.forEach(([title,zhTitle,rows],si)=>{
  const block=mk('section','l6-overview-type');const hh=mk('header','l6-overview-typehead');const titleWrap=mk('div','l6-overview-type-title');titleWrap.append(mk('h2','l6-heading',title),mk('p','l6-zh',zhTitle));hh.append(titleWrap);const spoken=[];const nodes=[];
  rows.forEach(([en,zh],ri)=>{const unit=mk('article','l6-unit');unit.append(mk('p','l6-en',en),mk('p','l6-zh',zh));const terms=cards.filter(([w])=>new RegExp('(^|[^A-Za-z])'+w.replace(/[.*+?^${}()|[\\]\\]/g,'\\$&')+'([^A-Za-z]|$)','i').test(en)&&!shownWords.has(w.toLowerCase()));if(ri===rows.length-1){
   const extra=additionalTermsBySection[si]||[];
   for(const row of cards)if(extra.includes(row[0])&&!shownWords.has(row[0].toLowerCase())&&!terms.includes(row))terms.push(row);
  }terms.forEach(([w])=>shownWords.add(w.toLowerCase()));const grid=mk('div','l6-wordgrid');grid.dataset.displayRole='keywords';terms.forEach(([word,rawMeaning])=>{const meaning=rawMeaning;const c=mk('button','l6-word');c.type='button';c.append(mk('span','l6-en',word),mk('span','l6-zh',meaning));c.addEventListener('click',()=>playCard(id+'-card-'+word,c));grid.append(c);});if(grid.childElementCount)unit.append(grid);nodes.push(unit);spoken.push({text:en,locale:'en-GB'},{text:zh,locale:'zh-CN'});terms.forEach(([word,meaning])=>spoken.push({text:word,locale:'en-GB'},{text:meaning,locale:'zh-CN'}));unit.dataset.learningUnit='true';});
  // Use the exact rendered learning units. Re-scanning every row here used to
  // read repeated word cards that were no longer visible on the page.
  const sectionOpening=[{text:title,locale:'en-GB'},{text:zhTitle,locale:'zh-CN'}];
  audio.registerNarration('getting-started-section-'+si,[...sectionOpening,...spoken]);hh.append(speak('getting-started-section-'+si,[...sectionOpening,...spoken],'朗读'+zhTitle,block));block.append(hh,...nodes);shell.append(block);all.push(...sectionOpening,...spoken);
 });
 audio.registerNarration('getting-started-all',[...courseOpening,...all]);
 const ui=mk('section','l6-overview-type');ui.dataset.displayRole='keywords';const uiHead=mk('header','l6-overview-typehead');
 uiHead.append(mk('h2','l6-heading','Interface Vocabulary'),mk('p','l6-zh','界面词汇'));
 const uiSpeak=interfaceTerms.flatMap(([en,zh])=>[{text:en,locale:'en-GB'},{text:zh,locale:'zh-CN'}]);
 uiHead.append(speak('getting-started-ui',[{text:'Interface Vocabulary',locale:'en-GB'},{text:'界面词汇',locale:'zh-CN'},...uiSpeak],'朗读界面词汇',ui));ui.append(uiHead);
 const uiGrid=mk('div','l6-wordgrid');
 interfaceTerms.forEach(([en,zh],i)=>{const card=mk('button','l6-word','');card.type='button';
   card.append(mk('span','l6-en',en),mk('span','l6-zh',zh));
   card.onclick=()=>playCard('getting-started-ui-'+i,card);
   uiGrid.append(card);
 });
 ui.append(uiGrid);shell.append(ui);
 // Do not render the full additional vocabulary bank in the classroom. Its data and all training IDs remain intact.
 audio.registerNarration('getting-started-all',[...courseOpening,...all,{text:'Interface Vocabulary',locale:'en-GB'},{text:'界面词汇',locale:'zh-CN'},...uiSpeak]);
 const done=mk('p','l6-zh','本课完整词汇共 '+practice.word.length+' 个，全部进入课堂练习、魔法配对及听说读写。');shell.append(done);
 // The glossary contains the original lexical comparison examples. Keep unrelated vocabulary as theory.
 const teaching=[brand,...shell.querySelectorAll(':scope > .l6-overview-type'),done];
 const empty=mk('p','goldy-filter-hidden','Choose classroom content.');empty.setAttribute('role','status');
 function applyDisplay(mode){stopActive();const theory=mode.chinese||mode.english,any=WMClassroomDisplay.any(mode);
  for(const e of teaching){e.classList.toggle(hide,!any||(!theory&&!e.matches('[data-display-role=keywords]')&&!(mode.keyWords&&e.querySelector('[data-display-role=keywords]'))&&!(mode.examples&&e.querySelector('[data-display-role=example]'))));}
  for(const e of shell.querySelectorAll('[data-display-role]'))e.classList.toggle(hide,!WMClassroomDisplay.roleVisible(mode,e.dataset.displayRole));
  for(const e of shell.querySelectorAll('[lang="en"],[lang="zh-CN"]')){if(e.closest('#a1-assessment,.a1-assessment-actions,.goldy-classroom-footer'))continue;e.classList.toggle(hide,!window.WMClassroomDisplay.allowed(mode,locale(e),role(e)));}
  glossary.classList.toggle(hide,!mode.keyWords);story.classList.toggle(hide,!theory);brandTitle.classList.toggle(hide,!any);
  ht.querySelector('h1').classList.toggle(hide,mode.chinese&&!mode.english);ht.querySelector('.l6-zh').classList.toggle(hide,mode.english&&!mode.chinese);
  head.querySelector('.a1-speaker').disabled=!any;empty.classList.toggle(hide,any);
  ht.querySelector('.goldy-course-code').classList.remove(hide);
  shell.dataset.displayLanguage=mode.chinese&&!mode.english?'zh':mode.english&&!mode.chinese?'en':'both';
 }
 if(window.WMClassroomDisplay){display=window.WMClassroomDisplay.mount({after:head,onChange:applyDisplay});display.bar.after(empty);applyDisplay(display.mode);}
 const actions=mk('div','a1-assessment-actions');
 const start=mk('button','a1-button','课堂练习');start.type='button';start.dataset.classroomPractice='1001';
 const task=mk('section','a1-block intro-quiz-panel');task.id='a1-assessment';task.hidden=true;
 let cleanPractice;
 const openPractice=()=>{
  cleanPractice?.();task.hidden=false;
  cleanPractice=renderPractice(task,mk,{speak,stopActive});
  requestAnimationFrame(()=>task.scrollIntoView({block:'start'}));
 };
 start.addEventListener('click',()=>{
  stopActive();const url=new URL(location.href);url.hash='a1-assessment';
  history.replaceState(null,'',url);openPractice();
 });
 actions.append(start);shell.append(actions,task);
 if(location.hash==='#a1-assessment')openPractice();
 else window.addEventListener('hashchange',()=>{if(location.hash==='#a1-assessment')openPractice();});
 window.addEventListener('pagehide',()=>cleanPractice?.());
}
const practice={word:words.map(([en,zh],i)=>({id:'intro-word-'+i,en,zh,partOfSpeech:en==='Match'?'n':'vocabulary'})),phrase:phrases.map((en,i)=>({id:'intro-phrase-'+i,en,zh:cards.find(x=>x[0]===en)?.[1]||''})),sentence:sections.flatMap(([, ,rows],si)=>rows.map(([en,zh],ri)=>({id:'intro-sentence-'+si+'-'+ri,en,zh}))),passage:[{id:'intro-passage-1',title:'Welcome to Goldy Magic English',titleZh:'欢迎来到金耀魔法英语',lines:[['Welcome to Goldy Magic English.','欢迎来到金耀魔法英语。'],['This app helps you learn English step by step.','这款软件帮助你循序渐进地学习英语。'],['You can listen, speak, read and write as you learn.','你可以在学习过程中练习听、说、读、写。']],format:'narrative',speaking:[0,1,2],writing:sections[0][2].map(([en,zh])=>[zh,en]),en:sections[0][2].map(row=>row[0]).join('\n'),zh:sections[0][2].map(row=>row[1]).join('\n'),reading:[{kind:'meaning',prompt:'What can you practise in this app? · 你可以在这款软件中练习什么？',options:['Listening, speaking, reading and writing · 听、说、读、写','Only writing · 只有写作','Only pronunciation · 只有发音'],correct:[0]}]}]};

const knowledgeQuestions=[
 ['What does Magic Classroom teach?','魔法课堂讲解什么？',['Words, phrases, sentences and knowledge points','Only account settings','Only exam results'],0],
 ['Which page opens Magic Match?','哪个页面打开魔法配对？',['Match','Me','Class'],0],
 ['What does Classroom Practice do?','课堂练习有什么作用？',['Checks what you learned','Changes recording speed','Opens account settings'],0],
 ['What does Magic Match pair?','魔法配对将什么配对？',['English words and Chinese meanings','Two audio voices','Two lesson levels'],0],
 ['Which four skills can you practise?','可以练习哪四项技能？',['Listening, Speaking, Reading and Writing','Home, Match, Class and Me','Start, Next, Previous and Back'],0],
 ['What is the reading-speed range?','朗读语速范围是多少？',['0.5× to 1.5×','1× to 5×','Recording speed only'],0],
 ['Does reading speed change your recording speed?','朗读语速会改变录音速度吗？',['No','Yes','Only in Writing'],0],
 ['What does a speaker button do?','小喇叭按钮有什么作用？',['Plays spoken audio','Deletes progress','Moves to another level'],0],
 ['What happens when you answer correctly?','答对后会怎样？',['A check mark appears','The lesson restarts','The speed changes'],0],
 ['What does Personalised Mistake Mini-Lesson review?','个性化错题小课堂复习什么？',['Selected mistakes from practice and matching','All account settings','Only new CEFR levels'],0]
];
function meaningQuestions(items,label){
 const pool=[...new Set(items.map(item=>item.zh).filter(Boolean))];
 return items.map(item=>{
  const distractors=[];
  for(let offset=1;distractors.length<2&&offset<=pool.length;offset++){
   const value=pool[(pool.indexOf(item.zh)+offset*7)%pool.length];
   if(value&&value!==item.zh&&!distractors.includes(value))distractors.push(value);
  }
  return ['What does "'+item.en+'" mean?','请选择这个'+label+'的正确中文释义。',[item.zh,...distractors],0];
 });
}
/* Zero-base Lesson 1: all literal words in the original teaching text and original knowledge questions.
 * The focused teaching cards above remain unchanged. Exact written forms are distinct; CEFR level codes are not words.
 * The bilingual table is explicit, not guessed from the Chinese sentence or a regex POS tag. */
const coverageGlosses={"getting":"实义动词：得到、变得、到达（get 的现在分词；getting started 指开始入门）","started":"实义动词：开始、启动（start 的过去式或过去分词）","welcome":"感叹词：欢迎；实义动词：欢迎、乐于接受；形容词：受欢迎的、令人愉快的；名词：欢迎","to":"介词：向、到、对于；助词：不定式标记（to do）","this":"限定词：这个；代词：这个、这件事；副词：这么、如此","app":"名词：应用程序","helps":"实义动词：帮助、有助于（help 的第三人称单数）","you":"代词：你、你们","by":"介词：通过、按照、在旁边、由、不迟于；副词：经过、在旁边","can":"情态动词：能、可以、可能；名词：罐、罐头；实义动词：把……装罐","and":"连词：和、而且、然后","as":"连词：当……时、随着、因为、如同；介词：作为、像；副词：同样地（as … as）","levels":"名词：等级、水平、层面（level 的复数）；实义动词：使平整、使相等（level 的第三人称单数）","the":"限定词：定冠词（特指已知或明确的人或事物）","learning":"名词：学习、知识；实义动词：学习、得知（learn 的现在分词）","path":"名词：道路、小径、路线、发展途径","uses":"实义动词：使用、利用（use 的第三人称单数）；名词：用途、用法（use 的复数）","six":"数词：六","cefr":"专有名词：欧洲语言共同参考框架（Common European Framework of Reference for Languages 的缩写）","with":"介词：和……一起、带有、用、伴随","shown":"实义动词：显示、展示、表明（show 的过去分词）","on":"介词：在……上、关于、在某日、以……为基础；副词：继续、开着","your":"限定词：你的、你们的","main":"形容词：主要的；名词：总管道、干线","navigation":"名词：导航、航行、浏览页面的操作","opens":"实义动词：打开、开启、开始营业（open 的第三人称单数）","page":"名词：页、网页；实义动词：呼叫、传呼","classroom":"名词：教室、课堂","personal":"形容词：个人的、私人的、亲自的","settings":"名词：设置、环境、背景（setting 的复数）","teaches":"实义动词：教、教授（teach 的第三人称单数）","words":"名词：单词、话语（word 的复数）；实义动词：措辞、用词表达（word 的第三人称单数）","phrases":"名词：词组、短语（phrase 的复数）；实义动词：用某种措辞表达（phrase 的第三人称单数）","sentences":"名词：句子、判决（sentence 的复数）；实义动词：判刑（sentence 的第三人称单数）","knowledge":"名词：知识、了解","points":"名词：要点、点、分数（point 的复数）；实义动词：指向（point 的第三人称单数）","each":"限定词：每个；代词：每个；副词：每人、每个分别","line":"名词：行、线、路线、队列、电话线路；实义动词：排成一行、给……加衬里","its":"限定词：它的","chinese":"专有名词：汉语、中文；形容词：中国的、中国人的、中文的","then":"副词：然后、那时、那么；形容词：当时的","practice":"名词：练习、实践、惯例、业务；实义动词：练习、实践（美式拼写；英式动词 practise）","checks":"实义动词：检查、核对、制止（check 的第三人称单数）；名词：检查、支票（美式）、勾号（check 的复数）","what":"代词：什么、所……的事物；限定词：什么、哪种；感叹词：什么（表示惊讶）","have":"助动词：构成完成时；实义动词：拥有、吃喝、经历、使某人做某事","learned":"实义动词：学习、得知（learn 的过去式或过去分词）；形容词：博学的、有学问的","in":"介词：在……里、在某段时间、以……方式；副词：在里面、进入、流行","an":"限定词：不定冠词（用于元音音素前，泛指一个）","it":"代词：它、这件事（也用于形式主语或宾语）","use":"实义动词：使用、利用；名词：用途、使用","move":"实义动词：移动、搬家、感动、采取行动；名词：移动、行动、搬迁","forward":"副词：向前、往前；形容词：向前的、前部的；实义动词：转发、转交；名词：前锋","return":"实义动词：返回、归还、回应；名词：返回、回报、收益","finish":"实义动词：完成、结束；名词：结尾、表面处理","complete":"实义动词：完成、填写完整；形容词：完整的、彻底的","leave":"实义动词：离开、留下、让……保持某状态；名词：休假、许可","a":"限定词：不定冠词（用于辅音音素前，泛指一个）","shows":"实义动词：显示、展示、表明（show 的第三人称单数）；名词：演出、展览（show 的复数）","mark":"名词：标记、分数、痕迹；实义动词：标记、评分、表明","or":"连词：或者、否则","try":"实义动词：尝试、试用、审理；名词：尝试、努力","again":"副词：再次、又、重新","after":"介词：在……之后；连词：在……之后；副词：后来、随后","pairs":"实义动词：配对、使成对（pair 的第三人称单数）；名词：成对的人或物（pair 的复数）","their":"限定词：他们的、她们的、它们的","meanings":"名词：含义、意义（meaning 的复数）","hear":"实义动词：听见、听说、听取","if":"连词：如果、是否","make":"实义动词：制作、使、作出、引起；名词：品牌、型号","will":"情态动词：将、会、愿意；名词：意志、遗嘱；实义动词：立遗嘱赠予、用意志力促成","be":"系动词：是、处于；助动词：构成进行时、被动语态","added":"实义动词：添加、增加（add 的过去式或过去分词）；形容词：额外的","queue":"名词：队列、排队的人或事物；实义动词：排队、加入队列","four":"数词：四","skills":"名词：技能、技巧（skill 的复数）","are":"系动词：是、处于（be 的现在式）；助动词：构成进行时、被动语态；名词：公亩（面积单位，较少用）","light":"名词：光、灯；实义动词：点燃、照亮；形容词：轻的、浅色的、明亮的；副词：轻装地","of":"介词：……的、属于、关于、由……组成","wisdom":"名词：智慧、明智","blessed":"形容词：受祝福的、神圣的；实义动词：祝福（bless 的过去式或过去分词）","awakening":"名词：觉醒、醒悟；实义动词：醒来、唤醒（awaken 的现在分词）","guardian":"名词：监护人、守护者","halo":"名词：光环、晕圈","from":"介词：从、来自、自……起、由于","personalised":"形容词：个性化的、为个人定制的；实义动词：个性化定制（personalise 的过去式或过去分词，英式）","personalized":"形容词：个性化的、为个人定制的；实义动词：个性化定制（personalize 的过去式或过去分词，美式）","mini-lessons":"名词：小课堂、微型课程（mini-lesson 的复数）","passages":"名词：段落、短文、通道（passage 的复数）","section":"名词：部分、板块、截面；实义动词：切分、分割","revisit":"实义动词：重新学习、重新考虑、再次访问","mistakes":"名词：错误（mistake 的复数）；实义动词：误认（mistake 的第三人称单数）","matching":"名词：配对、匹配；形容词：相配的；实义动词：配对、匹配（match 的现在分词）","related":"形容词：相关的、有亲属关系的；实义动词：关联、讲述（relate 的过去式或过去分词）","lets":"实义动词：让、允许、出租（let 的第三人称单数）","adjust":"实义动词：调整、适应","playback":"名词：回放、播放录制内容","speed":"名词：速度；实义动词：加速、快速行进","ranges":"实义动词：处于某一范围内、变动（range 的第三人称单数）；名词：范围、系列、山脉（range 的复数）","changes":"实义动词：改变、更换（change 的第三人称单数）；名词：变化、改变（change 的复数）","not":"副词：不、没有（否定）","another":"限定词：另一个、再一个；代词：另一个","passage":"名词：短文、段落、通道、经过","results":"名词：结果、成绩（result 的复数）；实义动词：产生、导致（result 的第三人称单数）","saved":"实义动词：保存、节省、拯救（save 的过去式或过去分词）","when":"连词：当……时、在……时；副词：何时","they":"代词：他们、她们、它们","point":"名词：点、要点、分数、目的；实义动词：指向、指明","mini-lesson":"名词：小课堂、微型课程","does":"助动词：构成疑问、否定或强调（do 的第三人称单数）；实义动词：做、完成（do 的第三人称单数）","teach":"实义动词：教、教授","only":"副词：只、仅仅；形容词：唯一的；连词：不过、但是","exam":"名词：考试、检查（医学）","which":"限定词：哪一个、哪一些；代词：哪一个、哪些、引导关系从句","do":"实义动词：做、完成；助动词：构成疑问、否定或强调","two":"数词：二、两个","audio":"名词：音频、声音；形容词：音频的、声音的","voices":"名词：嗓音、声音、意见（voice 的复数）；实义动词：表达（voice 的第三人称单数）","is":"系动词：是、处于（be 的第三人称单数现在式）；助动词：构成进行时、被动语态","reading-speed":"形容词：朗读语速的（组合修饰语）","range":"名词：范围、系列、山脉；实义动词：处于某一范围内、延伸","change":"实义动词：改变、更换、兑换；名词：变化、零钱","no":"感叹词：不（否定回答）；限定词：没有任何；副词：一点也不（no better）","yes":"感叹词：是的、好；名词：肯定的回答","plays":"实义动词：播放、玩、演奏（play 的第三人称单数）；名词：戏剧（play 的复数）","spoken":"形容词：口头的、口语的；实义动词：说、讲（speak 的过去分词）","deletes":"实义动词：删除（delete 的第三人称单数）","moves":"实义动词：移动、搬迁（move 的第三人称单数）；名词：动作、举措（move 的复数）","happens":"实义动词：发生、碰巧（happen 的第三人称单数）","correctly":"副词：正确地","appears":"实义动词：出现、似乎（appear 的第三人称单数）","restarts":"实义动词：重新开始、重启（restart 的第三人称单数）；名词：重新启动（restart 的复数）","selected":"形容词：选定的、精选的；实义动词：选择（select 的过去式或过去分词）","all":"限定词：全部的；代词：全部、所有人或物；副词：完全、全都","new":"形容词：新的、新出现的、不熟悉的"};
const interfaceTerms=[
 ['Learned','已学'],['Favorites','收藏'],['Repeats','重复次数'],['Loop','循环'],['Sleep timer','睡眠定时'],
 ['Spelling','拼写'],['Play','播放'],['Pause','暂停'],['Next','下一条'],['Previous','上一条'],
 ['Words','单词'],['Phrases','词组'],['Sentences','短句'],['Passages','短文'],
 ['Home','首页'],['Match','配对'],['Class','课堂'],['Me','我的']
];
Object.assign(coverageGlosses,{
 favorites:'名词：最喜欢的人或物、收藏项（favorite 的复数，美式拼写；英澳常写 favourites）',
 repeats:'名词：重复的内容、重播节目（repeat 的复数）；实义动词：重复、重播（repeat 的第三人称单数）',
 loop:'名词：环、回路、循环；实义动词：使成环、循环播放',
 sleep:'名词：睡眠；实义动词：睡觉、入睡',
 timer:'名词：定时器、计时器',
 spelling:'名词：拼写、拼法；实义动词：拼写、意味着（spell 的现在分词）',
 pause:'名词：暂停、停顿；实义动词：暂停、停顿'
});
interfaceTerms.push(
 ["Listening", "听力"],
 ["Speaking", "口语"],
 ["Reading", "阅读"],
 ["Writing", "写作"],
 ["Favorites only", "仅看收藏"],
 ["On", "开"],
 ["Off", "关"],
 ["All", "全部"],
 ["Item", "单项"],
 ["Finish", "完成"],
 ["Start", "开始"],
 ["Back", "返回"],
 ["Back to Me", "返回“我的”"],
 ["Back to activities", "返回活动"],
 ["Close", "关闭"],
 ["Settings", "设置"],
 ["Select course", "选择课程"],
 ["Select level", "选择关卡"],
 ["Magic Classroom", "魔法课堂"],
 ["Classroom Practice", "课堂练习"],
 ["Magic Match", "魔法配对"],
 ["Intensive Practice", "强化训练"],
 ["Course path", "学习路线"],
 ["Growth", "成长"],
 ["Progress", "进度"],
 ["Learning records", "学习记录"],
 ["Reading speed", "朗读语速"],
 ["Voice", "音色"],
 ["Recording", "录音"],
 ["Record", "录音"],
 ["Stop", "停止"],
 ["Retry", "重试"],
 ["Try again", "重新作答"],
 ["Next Level", "下一关"],
 ["Hint", "提示"],
 ["New Batch", "新的一批"],
 ["Pending", "待完成"],
 ["Completed", "已完成"],
 ["Waiting to sync", "待同步"],
 ["All courses", "全部课程"],
 ["Help & Settings", "帮助与设置"],
 ["Choose a level", "选择关卡"],
 ["Listening Practice", "听力练习"],
 ["Speaking Practice", "口语练习"],
 ["Reading Practice", "阅读练习"],
 ["Writing Practice", "写作练习"],
 ["Progress saved", "进度已保存"],
 ["Refresh", "刷新"],
 ["Account", "账号"],
 ["Log in", "登录"],
 ["Create account", "创建账号"],
 ["Log out", "退出登录"],
 ["Email", "邮箱"],
 ["Password", "密码"],
 ["Confirm password", "确认密码"],
 ["Reset password", "重置密码"],
 ["Show answer", "查看答案"],
 ["Hide answer", "隐藏答案"],
 ["Listen", "收听"],
 ["Check", "检查"],
 ["Clear", "清除"],
 ["Continue", "继续"],
 ["Learning Stats", "学习统计"],
 ["All items", "全部项目"],
 ["Regular practice", "普通练习"],
 ["Pronunciation", "发音"],
 ["Sound effects", "音效"],
 ["Lesson complete", "课程已完成"],
 ["Level Complete", "关卡已完成"],
 ["Board Cleared", "棋盘已清空"],
 ["Playing", "正在播放"],
 ["Paused", "已暂停"],
 ["Loading", "正在准备语音"],
 ["Learned words", "已学会单词"],
 ["Failed to fetch / Retry", "获取失败／重试"],
 ["Results", "结果"],
 ["Correct", "正确"],
 ["Word meaning", "词义"],
 ["Show meaning", "显示释义"],
 ["Hide meaning", "隐藏释义"],
 ["Courses", "课程"],
 ["Study", "学习"],
 ["Level", "等级"],
 ["Categories", "分类"],
 ["Filter", "筛选"]
);
const interfacePhrase={id:'intro-phrase-interface-sleep-timer',en:'Sleep timer',zh:'睡眠定时器',interfaceTerm:true,introCoverage:true};
const originalPhrases=practice.phrase.slice();
practice.phrase.push(interfacePhrase);
const addedGlosses={
 "activities": "名词：活动（activity 的复数）",
 "batch": "名词：一批、一批次；实义动词：分批处理",
 "board": "名词：板、棋盘、委员会、膳宿；实义动词：登上、寄宿",
 "brand": "名词：品牌、牌子、类型；实义动词：打上烙印、给……贴标签",
 "call": "名词：电话、呼叫、要求；实义动词：称呼、打电话、呼叫、拜访",
 "categories": "名词：类别（category 的复数）",
 "clear": "形容词：清楚的、透明的、畅通的；副词：完全地；实义动词：清除、使畅通、放晴；名词：空旷处（in the clear 表示脱离危险）",
 "cleared": "实义动词：清除、获准、放晴（clear 的过去式或过去分词）",
 "close": "实义动词：关闭、结束；形容词：近的、亲密的、接近的；副词：靠近；名词：结束",
 "completed": "实义动词：完成、填写（complete 的过去式或过去分词）；形容词：已完成的",
 "confirm": "实义动词：确认、证实、批准",
 "course": "名词：课程、路线、进程、一道菜；实义动词：奔流",
 "courses": "名词：课程、路线、菜肴（course 的复数）；实义动词：奔流（course 的第三人称单数）",
 "create": "实义动词：创造、创建、引起",
 "creative": "形容词：有创造力的、创意的；名词：创意工作者",
 "effects": "名词：效果、影响、个人财物（effect 的复数）；实义动词：实现、使发生（effect 的第三人称单数）",
 "email": "名词：电子邮件、电子邮件系统；实义动词：发电子邮件",
 "failed": "实义动词：失败、未能、未通过（fail 的过去式或过去分词）；形容词：失败的",
 "fetch": "实义动词：去取、接来、售得、获取数据；名词：接抛物游戏（常指狗取回抛出的物品）",
 "filter": "名词：过滤器、筛选条件、滤镜；实义动词：过滤、筛选",
 "gold": "名词：黄金、金子、金色、金牌；形容词：金色的、金制的",
 "golden": "形容词：金色的、金质的、珍贵的、绝佳的",
 "help": "名词：帮助、帮手；实义动词：帮助、改善",
 "hide": "实义动词：隐藏、躲藏、隐瞒；名词：兽皮、隐蔽观察处",
 "hint": "名词：提示、暗示、少许；实义动词：暗示",
 "idea": "名词：想法、主意、概念",
 "inspired": "形容词：有灵感的、巧妙的；实义动词：启发、激励（inspire 的过去式或过去分词）",
 "intensive": "形容词：密集的、强化的、集约的",
 "interface": "名词：界面、接口、交界面；实义动词：连接、交互",
 "item": "名词：项目、物品、条目、一则新闻",
 "items": "名词：项目、物品、条目（item 的复数）",
 "literal": "形容词：字面上的、逐字的、确切的；名词：字面量",
 "loading": "名词：装载、加载；实义动词：装载、加载（load 的现在分词）",
 "log": "名词：日志、原木；实义动词：记录、伐木",
 "mean": "实义动词：意思是、意指、意味着、打算；形容词：刻薄的、吝啬的、平均的；名词：平均值",
 "name": "名词：名字、名称、名声；实义动词：命名、说出名字、任命",
 "off": "副词：离开、断开；介词：离开、偏离；形容词：关闭的、变质的",
 "our": "限定词：我们的",
 "out": "副词：向外、在外、出局；介词：从……出去；形容词：外出的、熄灭的；名词：出路；实义动词：公开某人的隐私",
 "password": "名词：密码、口令",
 "paused": "实义动词：暂停、停顿（pause 的过去式或过去分词）",
 "pending": "形容词：待定的、待处理的；介词：在等待……期间",
 "playing": "实义动词：玩、演奏、播放、比赛（play 的现在分词）；名词：演奏、比赛表现",
 "pronunciation": "名词：发音、读音",
 "record": "名词：记录、纪录、唱片；实义动词：记录、录音、录像；形容词：创纪录的",
 "records": "名词：记录、纪录、唱片（record 的复数）；实义动词：记录、录制（record 的第三人称单数）",
 "refresh": "实义动词：刷新、使恢复精力、使记起",
 "regular": "形容词：定期的、常规的、规则的；名词：常客、固定成员",
 "reset": "实义动词：重置、重新设置（也作过去式或过去分词）；名词：重置",
 "retry": "实义动词：重试、重新审理；名词：重试",
 "shining": "实义动词：发光、照耀、擦亮（shine 的现在分词）；形容词：闪亮的、杰出的",
 "show": "实义动词：显示、展示、表明、指引；名词：演出、节目、展览",
 "sound": "名词：声音、海峡；实义动词：发声、鸣响、测深；系动词：听起来；形容词：健全的、可靠的、酣畅的；副词：酣畅地",
 "stats": "名词：统计数据（statistics 的非正式简称）",
 "study": "名词：学习、研究、书房；实义动词：学习、研究、仔细观察",
 "sync": "名词：同步；实义动词：使同步、同步",
 "translation": "名词：翻译、译文、平移",
 "vocabulary": "名词：词汇、词汇量、词汇表",
 "waiting": "实义动词：等候、等待（wait 的现在分词）；名词：等候；形容词：等候中的",
 "we": "代词：我们（主格）",
 "why": "副词：为什么；感叹词：哎呀；名词：原因"
};
const newContextMeanings={
 "activities": "活动",
 "batch": "批次",
 "board": "棋盘",
 "brand": "品牌",
 "call": "称呼",
 "categories": "类别",
 "clear": "清除",
 "cleared": "已清空",
 "close": "关闭",
 "completed": "已完成",
 "confirm": "确认",
 "course": "课程",
 "courses": "各门课程",
 "create": "创建",
 "creative": "创意的",
 "effects": "效果",
 "email": "邮箱",
 "failed": "失败",
 "fetch": "获取",
 "filter": "筛选",
 "gold": "黄金",
 "golden": "金色的",
 "help": "帮助",
 "hide": "隐藏",
 "hint": "提示",
 "idea": "想法",
 "inspired": "受到启发",
 "intensive": "强化的",
 "interface": "界面",
 "item": "项目",
 "items": "各个项目",
 "literal": "字面上的",
 "loading": "正在加载",
 "log": "记录",
 "mean": "意思是",
 "name": "名称",
 "off": "关",
 "our": "我们的",
 "out": "向外",
 "password": "密码",
 "paused": "已暂停",
 "pending": "待处理的",
 "playing": "正在播放",
 "pronunciation": "发音",
 "record": "录音",
 "records": "记录",
 "refresh": "刷新",
 "regular": "常规的",
 "reset": "重置",
 "retry": "重试",
 "shining": "闪耀",
 "show": "显示",
 "sound": "声音",
 "stats": "统计数据",
 "study": "学习",
 "sync": "同步",
 "translation": "翻译",
 "vocabulary": "词汇",
 "waiting": "等待",
 "we": "我们",
 "why": "为什么"
};
const coverageSources=[titleEn,"Interface Vocabulary","What does mean Question of",...brandRows.map(row=>row[0]),...sections.flatMap(([title,,rows])=>[title,...rows.map(([en])=>en)]),...cards.map(([en])=>en),...interfaceTerms.map(([en])=>en),...knowledgeQuestions.flatMap(q=>[q[0],...q[2]])];
const covered=new Set(practice.word.map(w=>w.en.toLowerCase()));
const coverageContexts=new Map();
for(const source of coverageSources){
 for(const token of source.match(/\b[A-Za-z]+(?:[’'-][A-Za-z]+)*\b/g)||[]){
  const k=token.toLowerCase();if(covered.has(k))continue;
  if(!Object.hasOwn(coverageGlosses,k)&&!Object.hasOwn(addedGlosses,k))throw Error('Lesson 1 vocabulary coverage missing reviewed entry: '+token);
  if(!coverageContexts.has(k))coverageContexts.set(k,source);
 }
}
// The glossary is append-only. Do not reassign question IDs or matching IDs if a paragraph changes.
const coverageWords=Object.entries(coverageGlosses).map(([k,zh])=>({id:'intro-word-coverage-'+k,en:k==='cefr'?'CEFR':k==='chinese'?'Chinese':k,zh,sourceText:coverageContexts.get(k)||'',introCoverage:true}));
practice.word.push(...coverageWords);
const matchWord=practice.word.find(item=>item.en==='Match');
const originalWords=practice.word.filter(item=>item!==matchWord&&!item.introCoverage);
const questionItems=[...originalWords,...originalPhrases,...practice.sentence,...(matchWord?[matchWord]:[]),...coverageWords,interfacePhrase];
// Reviewed distractor identities for the appended zero-base vocabulary questions.
// Each pair is selected for semantic separation, not string inequality; do not recycle inflections or synonyms.
const coverageDistractors=Object.freeze({"getting":["teaches","deletes"],"started":["hear","checks"],"welcome":["deletes","adjust"],"to":["from","your"],"this":["their","another"],"app":["halo","classroom"],"helps":["hear","deletes"],"you":["they","it"],"by":["after","or"],"can":["be","does"],"and":["if","or"],"as":["or","your"],"levels":["passages","audio"],"the":["their","an"],"learning":["halo","app"],"path":["exam","wisdom"],"uses":["hear","deletes"],"six":["two","four"],"cefr":["guardian","speed"],"with":["after","your"],"shown":["restarts","teaches"],"on":["from","your"],"your":["its","their"],"main":["personal","spoken"],"navigation":["wisdom","halo"],"opens":["hear","saved"],"page":["guardian","speed"],"classroom":["app","halo"],"personal":["new","blessed"],"settings":["guardian","knowledge"],"teaches":["saved","opens"],"words":["exam","halo"],"phrases":["guardian","wisdom"],"sentences":["exam","halo"],"knowledge":["halo","queue"],"points":["classroom","audio"],"each":["another","your"],"line":["wisdom","exam"],"its":["your","their"],"chinese":["personal","blessed"],"then":["correctly","not"],"practice":["halo","path"],"checks":["teach","opens"],"what":["they","your"],"have":["teaches","deletes"],"learned":["spoken","added"],"in":["after","your"],"an":["the","their"],"it":["you","they"],"use":["hear","restarts"],"move":["saved","hear"],"forward":["correctly","not"],"return":["teaches","adjust"],"finish":["hear","deletes"],"complete":["personal","hear"],"leave":["teaches","hear"],"a":["the","their"],"shows":["restarts","saved"],"mark":["guardian","playback"],"or":["and","if"],"try":["hear","saved"],"again":["correctly","not"],"after":["in","your"],"pairs":["hear","deletes"],"their":["your","its"],"meanings":["halo","queue"],"hear":["deletes","adjust"],"if":["and","or"],"make":["hear","teaches"],"will":["be","does"],"be":["teaches","deletes"],"added":["selected","hear"],"queue":["audio","wisdom"],"four":["six","two"],"skills":["halo","classroom"],"are":["restarts","teaches"],"light":["guardian","exam"],"of":["after","your"],"wisdom":["halo","path"],"blessed":["personal","new"],"awakening":["deletes","checks"],"guardian":["halo","speed"],"halo":["guardian","classroom"],"from":["on","your"],"personalised":["blessed","spoken"],"personalized":["blessed","spoken"],"mini-lessons":["halo","path"],"passages":["app","skills"],"section":["halo","guardian"],"revisit":["hear","deletes"],"mistakes":["halo","path"],"matching":["saved","exam"],"related":["spoken","new"],"lets":["hear","teaches"],"adjust":["hear","opens"],"playback":["guardian","wisdom"],"speed":["guardian","classroom"],"ranges":["guardian","wisdom"],"changes":["guardian","audio"],"not":["correctly","forward"],"another":["your","each"],"passage":["halo","wisdom"],"results":["halo","guardian"],"saved":["teaches","opens"],"when":["and","or"],"they":["you","it"],"point":["guardian","audio"],"mini-lesson":["guardian","halo"],"does":["hear","teaches"],"teach":["saved","opens"],"only":["correctly","forward"],"exam":["guardian","halo"],"which":["they","its"],"do":["hear","teaches"],"two":["six","four"],"audio":["guardian","wisdom"],"voices":["guardian","classroom"],"is":["teaches","deletes"],"reading-speed":["personal","blessed"],"range":["guardian","wisdom"],"change":["guardian","halo"],"no":["yes","their"],"yes":["no","their"],"plays":["restarts","teaches"],"spoken":["blessed","new"],"deletes":["hear","teaches"],"moves":["saved","opens"],"happens":["teaches","deletes"],"correctly":["not","forward"],"appears":["hear","deletes"],"restarts":["hear","teaches"],"selected":["hear","deletes"],"all":["your","another"],"new":["personal","spoken"]});
const reviewedCoverageDistractors={...coverageDistractors,
 favorites:['passages','skills'],repeats:['spoken','added'],loop:['app','knowledge'],
 sleep:['hear','deletes'],timer:['navigation','wisdom'],
 spelling:['page','halo'],pause:['adjust','teaches']
};
function coverageGlossAtoms(text){
 const plain=text.replace(/（[^）]*）|\([^)]*\)/gu,'');
 return new Set(plain.split(/[；;]/u).flatMap(group=>group.replace(/^[^：:]+[：:]/u,'').split(/[、，,／/]/u)).map(x=>x.normalize('NFKC').trim().replace(/\s+/gu,'')).filter(Boolean));
}
function coverageMeaningQuestions(items){
 return items.map(item=>{
  const key=item.id.slice('intro-word-coverage-'.length), pair=reviewedCoverageDistractors[key];
  if(!Array.isArray(pair)||pair.length!==2||new Set([key,...pair]).size!==3||pair.some(k=>!Object.hasOwn(coverageGlosses,k)))throw Error('Lesson 1 unreviewed distractors: '+key);
  const choices=[item.zh,...pair.map(k=>coverageGlosses[k])];
  if(new Set(choices).size!==3||choices.some(x=>!x.trim()))throw Error('Lesson 1 ambiguous duplicate options: '+key);
  const atoms=choices.map(coverageGlossAtoms);
  for(let a=0;a<atoms.length;a++)for(let b=a+1;b<atoms.length;b++)if([...atoms[a]].some(x=>atoms[b].has(x)))throw Error('Lesson 1 shared gloss in options: '+key);
  return ['What does "'+item.en+'" mean?','请选择这个单词的正确中文释义。',choices,0];
 });
}
const practiceQuestions=[...knowledgeQuestions,...meaningQuestions(originalWords,'单词'),...meaningQuestions(originalPhrases,'词组'),...meaningQuestions(practice.sentence,'短句'),...(matchWord?meaningQuestions([matchWord],'单词').map(q=>[q[0],q[1],[q[2][0],'成长','首页'],0]):[]),...coverageMeaningQuestions(coverageWords),['What does "Sleep timer" mean?','请选择这个词组的正确中文释义。',[interfacePhrase.zh,'音色设置','配对进度'],0]];


// Append after all 1709 questions and match records to keep historical positions stable.
// Each set lists the specific prompts whose two alternatives were reviewed together.
const reviewedChoices=new Map();
for(const [prompts,first,second] of [
 ["activities|categories|effects|items|records|courses|stats","密码","发音"],
 ["batch|board|email|filter|gold|help|hint|idea|interface|item|log|password|pronunciation|record|sound|vocabulary","课程等级","播放速度"],
 ["brand|name|course|translation|study","定时器","复习队列"],
 ["call|clear|close|confirm|create|fetch|hide|mean|refresh|reset|retry|show|sync","跟读","收藏"],
 ["cleared|completed|failed|inspired|paused|pending|playing|waiting|loading","拼写","发音"],
 ["creative|golden|intensive|literal|regular|shining","当前的","上一个的"],
 ["off|our|out|we|why","开始","题目"],
 ["brand name|inspired by|the idea of shining|in Chinese|a creative brand name|a literal translation|English Levels|Four English Skills|Main Navigation|Interface Vocabulary|Our Brand Name|Getting Started|Word meaning","学习统计","听力练习"],
 ["Personalised Review|Intensive Practice|Regular practice|Listening Practice|Speaking Practice|Reading Practice|Writing Practice","首页","音效"],
 ["Learning Progress|Learning records|Learning Stats|Course path|Reading speed|Sound effects","词义","品牌名称"],
 ["Favorites only|All courses|All items|Learned words","下一关","上一条"],
 ["Back to Me|Back to activities|Select course|Select level|Choose a level|Next Level|New Batch","保存进度","隐藏答案"],
 ["Waiting to sync|Progress saved|Lesson complete|Level Complete|Board Cleared|Failed to fetch / Retry","正在录音","暂停播放"],
 ["Log in|Create account|Log out|Confirm password|Reset password|Help & Settings","选择关卡","显示释义"],
 ["Show answer|Hide answer|Show meaning|Hide meaning","开始录音","退出登录"]
]){
 for(const prompt of prompts.split('|'))reviewedChoices.set(prompt,[first,second]);
}
const additions=[];
function appendTeachingItem(type,item){
 practice[type].push(item);
 additions.push(item);
 questionItems.push(item);
 const label={word:'单词',phrase:'词组',sentence:'短句'}[type];
 const alternatives=type==='sentence'?['轻点卡片即可听到读音。','学习时可以练习听、说、读、写。']:reviewedChoices.get(item.en);
 if(!alternatives)throw Error('Missing reviewed choices for '+item.en);
 const choices=[item.zh,...alternatives];
 if(new Set(choices).size!==3)throw Error('Ambiguous options for '+item.en);
 practiceQuestions.push(['What does "'+item.en+'" mean?','请选择这个'+label+'的正确中文释义。',choices,0]);
}
for(const [en,zh] of Object.entries(addedGlosses)){
 appendTeachingItem('word',{id:'intro-word-new-'+en,en,zh,sourceText:coverageContexts.get(en),introCoverage:true});
}
const extraPhrases=[...brandPhrases,...sections.map(([title,zh])=>[title.split(' · ')[1],zh]).filter(([en])=>en.includes(' ')),brandRows[0],['Getting Started','入门指南'],['Interface Vocabulary','界面词汇'],...interfaceTerms.filter(([en])=>en.includes(' '))];
const seen=new Set(practice.phrase.map(x=>x.en.toLowerCase()));
for(const [en,zh] of extraPhrases){
 if(seen.has(en.toLowerCase()))continue;
 seen.add(en.toLowerCase());
 appendTeachingItem('phrase',{id:'intro-phrase-new-'+en.toLowerCase().replace(/[^a-z]+/g,'-'),en,zh});
}
for(const [index,[en,zh]] of brandRows.slice(4).entries()){
 appendTeachingItem('sentence',{id:'intro-sentence-brand-'+index,en,zh});
}

function displayedPracticeQuestion(index){
 const source=practiceQuestions[index];if(!source)return null;
 const q=[source[0],source[1],[...source[2]],source[3]];
 // Preserve the existing rotation and answer-position mapping.
 const shift=(index+1)%q[2].length;
 if(shift){const options=q[2].slice();q[2].splice(0,q[2].length,...options.slice(shift),...options.slice(0,shift));q[3]=(q[3]-shift+options.length)%options.length;}
 return q;
}
function renderPractice(panel,mk,{speak,stopActive}){
 const questions=practiceQuestions.map((_,index)=>displayedPracticeQuestion(index));
 const key=id+':assessment';let saved={};try{saved=JSON.parse(localStorage.getItem(key)||'{}')||{}}catch{}
 const reviews=new Map((window.WMQuizReview?.take(1001)||[]).map(q=>[q.id,q]));
 const order=[...new Set((Array.isArray(saved.order)?saved.order:[]).filter(i=>Number.isInteger(i)?i>=0&&i<questions.length:reviews.has(i)))];
 for(let i=0;i<questions.length;i++)if(!order.includes(i))order.push(i);
 for(const qid of reviews.keys())if(!order.includes(qid))order.push(qid);
 let pos=Math.max(0,Math.min(order.length-1,Number(saved.pos)||0)),timer;
 const correct=saved.correct&&typeof saved.correct==='object'?saved.correct:{};
 const save=()=>{try{localStorage.setItem(key,JSON.stringify({order,pos,correct}));return true;}catch{return false;}};
 const done=i=>typeof i==='string'?reviews.get(i)?.__done===true:correct[i]===true;
 const allDone=()=>questions.every((_,i)=>correct[i]===true)&&!(window.WMQuizReview?.outstanding(1001)||0);
 const progress=()=> '课堂练习 · '+(pos+1)+' / '+order.length;
 const nav=()=>window.WMQuizNav.row(pos,order.length,delta=>{
  clearTimeout(timer);pos+=delta;save();draw();
 });
 function reviewAppend(evidence,chosen,origin=null){
  const pending=window.WMQuizReview?.append(1001,evidence,null,origin,chosen);
  if(pending){reviews.set(pending.id,pending);if(!order.includes(pending.id))order.push(pending.id);}
  save();panel.querySelector('.a1-quiz-nav')?.replaceWith(nav());
 }
 function advance(){
  clearTimeout(timer);timer=setTimeout(()=>{
   for(let n=1;n<order.length;n++){
    const next=(pos+n)%order.length;
    if(!done(order[next])){pos=next;save();draw();return;}
   }
   draw();
  },850);
 }
 function finishButton(){
  const b=mk('button','a1-button intro-quiz-finish','Finish · 完成');b.type='button';
  b.onclick=()=>{
   if(!allDone()||!save())return;
   try{localStorage.setItem(id+':complete','1');window.dispatchEvent(new Event('goldy-intro-completion'));draw();}catch{}
  };
  return b;
 }
 function draw(){
  clearTimeout(timer);stopActive();
  const qi=order[pos];const q=questions[qi];
  if(typeof qi==='string'){
   const item=reviews.get(qi);
   const block=window.WMQuizReview.question(item,{index:pos,total:order.length,onRight:r=>{window.WMQuizReview.resolve(1001,r);save();advance();},onWrong:(r,chosen)=>reviewAppend(r,chosen,r)});
   panel.replaceChildren(...block.children,nav());
   if(allDone())panel.append(finishButton());
   return;
  }
  if(!q)return;
  const head=mk('div','a1-block-heading intro-quiz-heading'),title=mk('h2','',progress());
  title.append(window.WMQuizNav.badge(done(qi)));
  const quizUI=window.WMQuizReview;
  head.append(title,quizUI.questionSpeaker('getting-started-question-'+qi,()=>quizUI.questionParts(q[0],q[1],q[2])));
  const prompt=mk('div','intro-quiz-prompt');
  const english=quizUI.renderCopy(mk('p','intro-quiz-en'),q[0]);english.lang='en';
  const chinese=quizUI.renderCopy(mk('p','intro-quiz-zh'),q[1]);chinese.lang='zh-CN';prompt.append(english,chinese);
  const choices=mk('div','a1-ability-answer'),status=mk('p','a1-ability-status intro-quiz-status');
  status.setAttribute('role','status');
  const buttons=q[2].map((text,i)=>{
   const b=quizUI.renderCopy(mk('button','a1-button'),text,'choice');b.type='button';
   b.onclick=()=>{
    if(done(qi))return;
    const evidence={id:'intro-quiz-'+qi,baseId:'intro-quiz-'+qi,prompt:q[0],choices:q[2],answers:[q[2][q[3]]],extra:q[1],kind:'meaning'};
    for(const other of choices.children)delete other.dataset.answerResult;
    if(i===q[3]){
     window.WMErrorLedger?.recordQuizCorrect(1001,evidence);correct[qi]=true;
     const saved=save();markRight(saved?'✓ Correct!':'答对了，但未能保存进度');
     if(saved)advance();
    }else{
     b.dataset.answerResult='wrong';status.dataset.state='wrong';status.textContent='Try again · 再试一次';
     reviewAppend(evidence,[q[2][i]]);title.firstChild.nodeValue=progress();
    }
   };
   return b;
  });
  function markRight(message){
   title.querySelector('.a1-quiz-check').replaceWith(window.WMQuizNav.badge(true));
   buttons[q[3]].dataset.answerResult='correct';for(const b of buttons)b.disabled=true;
   status.dataset.state='correct';status.textContent=message;
  }
  choices.append(...buttons);
  if(done(qi))markRight('✓ 已答对');
  panel.replaceChildren(head,prompt,choices,status,nav());
  if(allDone()){
   let completed=false;try{completed=localStorage.getItem(id+':complete')==='1';}catch{}
   panel.append(completed?mk('p','a1-assessment-complete','✓ 已完成'):finishButton());
  }
 }
 draw();return ()=>{clearTimeout(timer);stopActive();};
}

function completion(){
 try{
  const correct=JSON.parse(localStorage.getItem(id+':assessment')||'{}')?.correct||{};
  const recorded=localStorage.getItem(id+':complete')==='1';
  const pending=window.WMQuizReview?.outstanding(1001)??['goldy-quiz-review','goldy-quiz-review-local-v1'].reduce((n,k)=>n+(JSON.parse(localStorage.getItem(k)||'{}')['1001']||[]).length,0);
  const grandfathered=recorded&&Array.from({length:245},(_,i)=>correct[i]===true).every(Boolean);
  const all=practiceQuestions.every((_,i)=>correct[i]===true)&&!pending;
  return {current:recorded&&all,englishUnlocked:recorded&&(all||grandfathered),legacy:recorded&&!all&&knowledgeQuestions.every((_,i)=>correct[i]===true)};
 }catch{return {current:false,legacy:false};}
}
function complete(){return completion().current;}
window.WMGettingStarted={id,number:1001,displayNumber:1,titleZh:'第一课 · 入门指南',sections,cards,brandRows,interfaceTerms,additions,practice,practiceQuestions,questionItems,displayedPracticeQuestion,mount,complete,completion};
})();
