(()=>{'use strict';const C=window.WMCompanions,D=window.GoldyCalDress,stage=document.getElementById('home-stage'),host=document.getElementById('home-companions'),world=stage?.querySelector('.v48-world');if(!C||!D||!world)return;
function render(){const s=C.read();world.style.backgroundImage='url("'+C.sceneFile(s.scene)+'?v=20261219-fix")';C.mount(host)}
function scenes(){const dlg=document.getElementById('scene-picker'),box=document.getElementById('scene-picker-content');box.replaceChildren();C.scenes.forEach(([id,name])=>{const b=document.createElement('button'),im=document.createElement('img');b.type='button';im.loading='lazy';im.src=C.sceneFile(id,true);im.alt=name;b.append(im,document.createTextNode(name));b.onclick=()=>{const s=C.read();s.scene=id;C.save(s);dlg.close()};box.append(b)});dlg.showModal()}
document.getElementById('scenes-button').onclick=scenes;document.getElementById('close-scene').onclick=()=>document.getElementById('scene-picker').close();
window.addEventListener('wm-companions-change',render);window.addEventListener('pageshow',render);
D.installWardrobe(C);render();
})();