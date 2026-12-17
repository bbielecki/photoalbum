'use strict';
const $=s=>document.querySelector(s), make=(tag,cls,text)=>{const a=document.createElement(tag);if(cls)a.className=cls;if(text!==undefined)a.textContent=text;return a};
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const storageKey='travel-album-v4';
let data, state={descriptions:{},hidden:[]}, active=0, editing=false, sections=[], pageRecords=[], raf=0, toastTimer;
try{state={...state,...JSON.parse(localStorage.getItem(storageKey)||'{}')}}catch{}
const save=()=>{try{localStorage.setItem(storageKey,JSON.stringify(state))}catch{toast('Nie udało się zapisać zmian w przeglądarce.')}};
function toast(text){const e=$('#toast');e.textContent=text;e.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>e.hidden=true,3200)}
const hidden=new Set(state.hidden||[]);
function description(key, original){const el=make('p','description',state.descriptions[key]??original);el.dataset.key=key;el.addEventListener('input',()=>{state.descriptions[key]=el.innerText;save()});return el}
function heading(title,location,date){const h=make('div');const eyebrow=make('div','eyebrow',[location,date].filter(Boolean).join(' · '));h.append(eyebrow,make('h2','',title));return h}
const dateFmt=d=>d?new Date(d+'T12:00:00').toLocaleDateString('pl-PL',{day:'numeric',month:'long'}):'';
function dates(photos){const ds=[...new Set(photos.map(p=>p.date).filter(Boolean))].sort();return ds.length>1?dateFmt(ds[0])+' – '+dateFmt(ds.at(-1)):dateFmt(ds[0])}
function section(id,classes,country){const s=make('section','page '+classes);s.id=id;s.dataset.country=country;$('#pages').append(s);sections.push(s);return s}
function imageNode(p, title, preview=false){const fig=make('figure','photo');if(!p.src){fig.classList.add('placeholder');return fig}const img=make('img');img.src=p.src;img.width=p.width;img.height=p.height;img.alt=title;img.loading=preview?'eager':'lazy';img.decoding='async';img.tabIndex=0;
 const show=()=>{if(editing)return;$('#large').src=p.src;$('#large').alt=title;$('#light-caption').textContent=[title,dateFmt(p.date)].filter(Boolean).join(' · ');$('#lightbox').showModal()};
 img.addEventListener('click',show);img.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();show()}});
 fig.append(img);if(!preview){const b=make('button','hide-photo','×');b.setAttribute('aria-label','Ukryj zdjęcie');b.title='Ukryj zdjęcie';b.onclick=()=>{hidden.add(p.id);state.hidden=[...hidden];save();refreshGallery();toast('Zdjęcie ukryte. Możesz je przywrócić.');};fig.append(b)}return fig;
}
// Enumerate slicing layouts for a small group of images. All photos retain native ratios.
function trees(list){if(list.length===1)return [{photo:list[0],ratio:list[0].width/list[0].height}];const out=[];for(let i=1;i<list.length;i++)for(const a of trees(list.slice(0,i)))for(const b of trees(list.slice(i))){out.push({axis:'row',a,b,ratio:a.ratio+b.ratio});out.push({axis:'col',a,b,ratio:1/(1/a.ratio+1/b.ratio)})}return out}
function sizes(t,w,h,gap){if(t.photo)return {min:Math.min(w,h),area:w*h};let a,b;if(t.axis==='row'){const usable=w-gap, wa=usable*t.a.ratio/(t.a.ratio+t.b.ratio);a=sizes(t.a,wa,h,gap);b=sizes(t.b,usable-wa,h,gap)}else{const usable=h-gap,ha=usable/t.a.ratio/(1/t.a.ratio+1/t.b.ratio);a=sizes(t.a,w,ha,gap);b=sizes(t.b,w,usable-ha,gap)}return {min:Math.min(a.min,b.min),area:a.area+b.area}}
function construct(t, title){if(t.photo)return imageNode(t.photo,title);const box=make('div','photo-layout '+t.axis);for(const child of [t.a,t.b]){const elem=construct(child,title);elem.style.flex=(t.axis==='row'?child.ratio:1/child.ratio)+' 1 0px';box.append(elem)}return box}
function layout(record){const {p,stage,overlay,restore}=record;const list=p.photos.filter(x=>!hidden.has(x.id));restore.hidden=list.length===p.photos.length;
 const W=stage.clientWidth,H=stage.clientHeight;if(!W||!H)return;stage.replaceChildren();
 if(!list.length){const msg=make('p','', 'Wszystkie zdjęcia tej strony są ukryte.');stage.append(msg);if(overlay)stage.append(overlay);return}
 const gap=innerWidth<800?5:8;const configs=trees(list);let chosen=null,score=-Infinity;
 for(const t of configs){const w=Math.min(W,H*t.ratio),h=w/t.ratio;const s=sizes(t,w,h,gap);const value=w*h/(W*H)-Math.max(0,0.12-s.min/Math.min(W,H))*1.6;if(value>score){score=value;chosen={t,w,h}}}
 const panel=make('div','photo-layout');panel.style.width=chosen.w+'px';panel.style.height=chosen.h+'px';const elements=construct(chosen.t,p.title);elements.style.width='100%';elements.style.height='100%';panel.append(elements);
 if(overlay){panel.style.position='relative';panel.append(overlay)}stage.append(panel);
}
function refreshGallery(){pageRecords.forEach(layout);requestAnimationFrame(rebuildFlight)}
function render(){
 document.title=data.title;$('#brand').textContent=data.title;
 const cover=section('start','cover',data.title), intro=make('div');intro.append(make('div','eyebrow',data.subtitle||'Album podróżniczy'),make('h1','',data.title));const button=make('button','','Rozpocznij podróż ↓');button.onclick=()=>go(1);intro.append(button);cover.append(intro);if(data.cover){const cf=imageNode(data.cover,data.title,true);cover.append(cf)}
 for(const chapter of data.chapters){
  const nav=make('button','',chapter.name);nav.dataset.target=chapter.id;nav.onclick=()=>go(sections.findIndex(s=>s.id===chapter.id));$('#chapters').append(nav);
  const c=section(chapter.id,'chapter',chapter.name);const ci=make('div','intro');const ch=heading(chapter.name,chapter.region);ch.append(make('div','chapter-period',chapter.period));ci.append(ch,description(chapter.id+'-intro',chapter.description));const map=make('div','map-frame');worldMap(map,chapter);const cb=make('button','','Otwórz rozdział ↓');cb.onclick=()=>go(sections.indexOf(c)+1);c.append(ci,map,cb);
  for(const p of chapter.pages){
   const overlayStyle=p.layout==='overlay';const s=section(p.id,overlayStyle?'gallery overlay-page':'gallery',chapter.name);const inner=make('div','page-inner reveal');const h=make('div',overlayStyle?'overlay-content':'page-header');h.append(heading(p.title,p.location,dates(p.photos)),description(p.id,p.description));const stage=make('div','stage');if(!overlayStyle)inner.append(h);inner.append(stage);
   const restore=make('button','restore','Przywróć ukryte zdjęcia');restore.hidden=true;restore.onclick=()=>{p.photos.forEach(x=>hidden.delete(x.id));state.hidden=[...hidden];save();refreshGallery()};inner.append(restore);s.append(inner);
   pageRecords.push({p,stage,overlay:overlayStyle?h:null,restore});if(overlayStyle)stage.addEventListener('focusin',()=>s.classList.add('editing-page'));
  }
 }
 refreshGallery();update();
}
function go(i){i=Math.max(0,Math.min(sections.length-1,i));sections[i]?.scrollIntoView({behavior:reduce?'instant':'smooth',block:'start'});}
function rebuildFlight(){const height=$('#deck').scrollHeight,width=$('#flight').clientWidth;if(height<1||width<1)return;
 const svg=$('#flight');svg.setAttribute('viewBox','0 0 '+width+' '+height);const mid=width/2,amp=Math.min(13,width*.2);let d='M '+mid+' 10',y=10;
 for(let i=0;i<sections.length;i++){const end=Math.min(height-10,sections[i].offsetTop+sections[i].offsetHeight),dy=end-y;if(dy<=0)continue;const dir=i%2===0?1:-1;d+=' C '+(mid+dir*amp)+' '+(y+dy*.27)+' '+(mid-dir*amp)+' '+(y+dy*.73)+' '+mid+' '+end;y=end}
 $('#flight-track').setAttribute('d',d);$('#flight-done').setAttribute('d',d);update();
}
function update(){if(!sections.length)return;const y=innerHeight/2;let near=0,dist=Infinity;for(let i=0;i<sections.length;i++){const r=sections[i].getBoundingClientRect();const d=Math.abs(r.top+r.height/2-y);if(d<dist){near=i;dist=d}}
 if(near!==active||!sections[near].classList.contains('motion')){sections[active]?.classList.remove('motion');sections[near].classList.add('motion');active=near}
 $('#current').textContent=sections[active].dataset.country;$('#counter').textContent=(active+1)+' / '+sections.length;$('#progress').style.width=(active/Math.max(1,sections.length-1)*100)+'%';$('#prev').disabled=active===0;$('#next').disabled=active===sections.length-1;document.querySelectorAll('#chapters button').forEach(b=>b.classList.toggle('active',b.textContent===sections[active].dataset.country));
 const path=$('#flight-track');if(!path.getAttribute('d'))return;const len=path.getTotalLength(),main=$('#deck').getBoundingClientRect();
 const scrollFraction=Math.max(0,Math.min(1,window.scrollY/Math.max(1,document.documentElement.scrollHeight-innerHeight)));const target=Math.max(10,Math.min($('#deck').scrollHeight-10,(innerHeight-60-54)*(.03+.94*scrollFraction)+60-main.top));let lo=0,hi=len;for(let i=0;i<18;i++){const mid=(lo+hi)/2;if(path.getPointAtLength(mid).y<target)lo=mid;else hi=mid}
 const distance=(lo+hi)/2,pt=path.getPointAtLength(distance),p1=path.getPointAtLength(Math.max(0,distance-3)),p2=path.getPointAtLength(Math.min(len,distance+3));const angle=Math.atan2(p2.y-p1.y,p2.x-p1.x)*180/Math.PI+90;
 $('#aircraft').setAttribute('transform','translate('+pt.x+' '+pt.y+') rotate('+angle+')');$('#flown-rect').setAttribute('height',pt.y);
}
function schedule(){if(!raf)raf=requestAnimationFrame(()=>{raf=0;update()})}
window.addEventListener('scroll',schedule,{passive:true});let resizeTimer;window.addEventListener('resize',()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(refreshGallery,130)});
$('#prev').onclick=()=>go(active-1);$('#next').onclick=()=>go(active+1);
$('#edit').onclick=()=>{editing=!editing;document.body.classList.toggle('editing',editing);$('#edit').setAttribute('aria-pressed',String(editing));$('#edit span').textContent=editing?'Zakończ':'Edytuj';$('#export').hidden=!editing;document.querySelectorAll('.description').forEach(el=>{el.contentEditable=editing?'plaintext-only':'false';el.onblur=()=>requestAnimationFrame(rebuildFlight)});toast(editing?'Kliknij opis, aby go zmienić; × ukrywa zdjęcie.':'Zmiany zapisano w tej przeglądarce.')};
$('#export').onclick=()=>{const file=new Blob([JSON.stringify({descriptions:state.descriptions,hidden:[...hidden]},null,2)],{type:'application/json'});const url=URL.createObjectURL(file),a=make('a');a.href=url;a.download='album-edits.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)};
$('#full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{toast('Pełny ekran nie jest dostępny.')}};
$('#close').onclick=()=>$('#lightbox').close();$('#lightbox').onclick=e=>{if(e.target===$('#lightbox'))$('#lightbox').close()};
window.addEventListener('keydown',e=>{if(e.target.isContentEditable||['INPUT','TEXTAREA','BUTTON'].includes(e.target.tagName)||$('#lightbox').open)return;if(['ArrowDown','ArrowRight','PageDown',' '].includes(e.key)){e.preventDefault();go(active+1)}else if(['ArrowUp','ArrowLeft','PageUp'].includes(e.key)){e.preventDefault();go(active-1)}else if(e.key==='Home'){e.preventDefault();go(0)}else if(e.key==='End'){e.preventDefault();go(sections.length-1)}});
(async()=>{try{let r=await fetch('content.json');if(!r.ok||!r.headers.get('content-type')?.includes('json'))r=await fetch('content.example.json');data=await r.json();render();const ro=new ResizeObserver(()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(refreshGallery,100)});ro.observe($('#deck'));document.fonts.ready.then(rebuildFlight);}catch(err){$('#pages').textContent='Nie można wczytać albumu. Sprawdź plik content.json.';console.error(err)}})();
