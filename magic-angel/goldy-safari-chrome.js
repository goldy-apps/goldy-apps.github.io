/* User-selected first palette, status chrome only. Active theme is canonical. */
(()=>{'use strict';
 const root=document.documentElement;
 if(root.dataset.goldySafariChrome!=='english')return;
 const meta=document.querySelector('meta[name="theme-color"]');
 const colors={classic:'#FFFFFF',gold:'#FFF0CC',pink:'#F8DEEA',purple:'#EDE2FA',blue:'#DCEBFC',green:'#E0F1E5',sapphire:'#D7E6FC'};
 function update(){
   const theme=document.body?.dataset.goldyActiveTheme||document.body?.dataset.marketingPalette||'purple';
   const tint=colors[theme]||colors.purple;
   if(root.style.getPropertyValue('--goldy-safari-tint')!==tint)root.style.setProperty('--goldy-safari-tint',tint);
   if(meta&&meta.content!==tint)meta.content=tint;
 }
 let queued=false;function schedule(){if(queued)return;queued=true;requestAnimationFrame(()=>{queued=false;update()})}
 const observer=new MutationObserver(schedule);
 for(const node of [root,document.body])if(node)observer.observe(node,{attributes:true,attributeFilter:['style','class','data-goldy-active-theme','data-marketing-palette']});
 for(const event of ['pageshow','storage','wm-companions-change','goldy:languagechange'])window.addEventListener(event,schedule);
 update();
})();
