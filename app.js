'use strict'
const $=s=>document.querySelector(s)
const $$=s=>[...document.querySelectorAll(s)]
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v))
const smooth=x=>clamp(x)**2*(3-2*clamp(x))
const mix=(a,b,p)=>a+(b-a)*p
const turn=a=>((a+180)%360+360)%360-180
const reduced=matchMedia('(prefers-reduced-motion:reduce)')
const portrait=matchMedia('(max-width:760px),(max-aspect-ratio:1/1)')
const formats=new Map()
function clock(city,ms){
 const zone=city[3]
 if(!formats.has(zone)){
  try{formats.set(zone,new Intl.DateTimeFormat('ru-RU',{timeZone:zone,hour:'2-digit',minute:'2-digit',hourCycle:'h23'}))}
  catch{return '—'}
 }
 return formats.get(zone).format(ms)
}
const known='Нью-Йорк|Лондон|Каир|Париж|Москва|Санкт-Петербург|Рим|Токио|Пекин|Дубай|Стамбул|Чикаго|Сидней|Сеул|Сингапур|Мадрид|Берлин|Мехико|Дели|Кейптаун|Сан-Франциско|Монреаль|Мумбаи|Торонто|Ванкувер|Лиссабон|Дакар|Найроби|Лима|Буэнос-Айрес|Гонолулу|Шанхай|Лос-Анджелес|Перт|Афины|Бангкок|Гонконг|Джакарта|Тегеран|Казань|Владивосток|Новосибирск|Астана|Алматы|Ереван|Тбилиси|Баку|Минск|Ташкент|Киев|Дублин|Осло|Вена|Прага|Бостон|Майами|Рио-де-Жанейро|Сан-Паулу|Сантьяго|Хельсинки|Сиэтл|Тайбэй|Мельбурн|Варшава|Касабланка|Хабаровск|Иркутск|Екатеринбург|Пхукет|Амстердам|Рейкьявик|Копенгаген|Денвер|Веллингтон|Окленд|Тунис|Стокгольм|Брисбен|Даллас|Вашингтон|Ханой|Катманду|Каракас|Мале|Осака|Анкара|Эр-Рияд|Калькутта|Бангладеш|Карачи|Улан-Батор|Панама|Богота|Сиань|Манила|Саппоро|Атланта'.split('|')
const major=known.map(name=>places.find(c=>c[0]===name)).filter(Boolean)
function solarHeight(c,s){
 const v=vector(c[1],c[2])
 return v[0]*s[0]+v[1]*s[1]+v[2]*s[2]
}
// Pick a populated view that straddles either dawn or dusk.
function opening(){
 const sun=sunAt(Date.now()),noon=Math.atan2(sun[0],sun[2])/rad
 let best=Infinity,result
 for(const side of [-1,1])for(let offset=-18;offset<=18;offset+=3){
  const lon=turn(noon+90*side+offset),lat=10
  let score=.0004*offset**2
  const pins=[]
  for(const [x,y,light] of [[-.49,-.38,.51],[.02,-.63,0],[.425,-.26,-.51]]){
   let dist=Infinity,city
   for(const c of major){
    const [u,v,z]=project(c,lat,lon)
    if(z<.32||u<-.66||u>.54||v>-.035||pins.includes(c))continue
    const value=1.3*(u-x)**2+(v-y)**2+1.3*(solarHeight(c,sun)-light*side)**2
    if(value<dist){dist=value;city=c}
   }
   score+=dist
   if(city)pins.push(city)
  }
  if(score<best){best=score;result={lon,lat,pins}}
 }
 return result||{lon:-16,lat:10,pins:major.slice(0,3)}
}
const home=opening()
const main={el:$('#mainWorld'),...home,ms:Date.now(),glass:0}
const demo={el:$('#demoWorld'),lon:-16,lat:10,pins:major.slice(0,3),glass:0}
let saved=null
try{const key=localStorage.getItem('terra.city');saved=places.find(c=>c.slice(1,4).join('/')===key)}catch{}
let W,H,small,scrollFrame=0,progress=0
function updateLabels(w){
 const layer=w.el.querySelector('.pins')
 layer.replaceChildren()
 for(const city of w.pins){
  const dot=document.createElement('div')
  dot.className='pin'
  dot.innerHTML='<i></i><div class="label"><span></span><time></time></div>'
  dot.querySelector('span').textContent=city[0]
  layer.append(dot)
 }
}
function labels(w){
 const r=w.r
 const occupied=[]
 const nodes=w.el.querySelector('.pins').children
 w.pins.forEach((city,i)=>{
  const dot=nodes[i],line=dot.firstElementChild,label=dot.lastElementChild
  const [a,b,z]=project(city,w.lat,w.lon)
  const x=w.x+r*a,y=w.y+r*b
  const left=small?9:W*(w===main?.39:.415),right=W-10,top=small?H*(w===main?.51:.49):H*.145,bottom=H*(small&&w===main?.885:.92)
  dot.hidden=z<.07||x<left||x>right||y<top-12||y>bottom+5
  if(dot.hidden)return
  dot.style.left=(1+a)*50+'%'
  dot.style.top=(1+b)*50+'%'
  const time=clock(city,w.ms)
  if(label.lastElementChild.textContent!==time)label.lastElementChild.textContent=time
  const width=label.offsetWidth,height=label.offsetHeight
  const pad=small?7:14
  const sign=i===1?-1:1
  let position
  for(const factor of [sign,-sign,1.7*sign,-1.7*sign]){
   const tx=clamp(x+(a>.25?-1:1)*Math.min(48,r*.15),left+width/2,right-width/2)
   const ty=clamp(y+factor*(height*.65+Math.min(38,r*.09)),top+height/2,bottom-height/2)
   if(Math.abs(tx-x)<width/2+6&&Math.abs(ty-y)<height/2+5)continue
   if(occupied.some(([u,v,l,h])=>Math.abs(tx-u)<(l+width)/2+pad&&Math.abs(ty-v)<(height+h)/2+pad))continue
   position=[tx,ty,width,height]
   break
  }
  if(!position){dot.hidden=true;return}
  occupied.push(position,[x,y,9,9])
  const dx=position[0]-x,dy=position[1]-y
  label.style.left=(dx-width/2+dot.offsetWidth/2)+'px'
  label.style.top=(dy-height/2+dot.offsetWidth/2)+'px'
  line.style.width=Math.max(0,Math.hypot(dx,dy)-height*.67)+'px'
  line.style.transform='rotate('+Math.atan2(dy,dx)+'rad)'
 })
}
function paint(w,moving=false){
 if(!w.r)return
 if(w!==main||progress<.32)labels(w)
 w.draw?.(w.lat,w.lon,sunAt(w.ms),w.glass,moving)
}
function positionWorld(w,x,y,r){
 Object.assign(w,{x,y,r})
 Object.assign(w.el.style,{width:2*r+'px',height:2*r+'px',left:x-r+'px',top:y-r+'px'})
}
function visibility(el,v){
 el.style.opacity=v
 el.style.visibility=v<.01?'hidden':'visible'
 el.inert=v<.45
}
const stage=$('.stage'),story=$('.story'),desk=$('.desk'),intro=$('.intro'),reveal=$('.reveal')
let range
function scrollScene(){
 scrollFrame=0
 const raw=clamp(-story.getBoundingClientRect().top/range)
 const t=reduced.matches?Number(raw>.45):smooth((raw-.025)/.82)
 if(t===progress&&main.r)return
 progress=t
 const scale=small?Math.min(H*.72/941,W*.88/550):Math.min(H*1.08/941,W*1.1/1672)
 const k=scale*1672
 const endX=small?W*.5:W*.318,endY=small?H*.31:H*.43
 const endR=scale*273
 const startR=small?Math.min(W*.664,H*.39):Math.min(W*.472,H*.88)
 const startY=small?Math.max(H*.475,intro.offsetTop+intro.offsetHeight+32)+startR:H*.117+startR
 const radius=mix(startR,endR,t),x=mix(W*(small?.5:.718),endX,t),y=mix(startY,endY,t)
 positionWorld(main,x,y,radius)
 const relative=radius/endR
 Object.assign(desk.style,{width:k*relative+'px',left:x-504*scale*relative+'px',top:y-373*scale*relative+'px',opacity:smooth((t-.23)/.69)})
 main.glass=t
 main.el.style.setProperty('--shade',small?0:(1-t)*.82)
 visibility(main.el.querySelector('.pins'),1-smooth(t/.31))
 visibility(intro,1-smooth(t/.29))
 visibility($('.hints'),1-smooth(t/.17))
 visibility(reveal,smooth((t-.69)/.31))
 reveal.style.translate='0 '+(1-t)*60+'px'
 if(main.draw&&Math.abs((main.lastT??-1)-t)>.09||main.draw&&(t===1||t===0)){
  main.lastT=t
  paint(main)
 }else if(t<.32)labels(main)
}
function layout(){
 W=stage.clientWidth;H=stage.clientHeight;small=portrait.matches
 range=story.offsetHeight-H
 progress=-1
 scrollScene()
 const r=small?Math.min(W*.66,H*.39):Math.min(W*.412,H*.84)
 positionWorld(demo,W*(small?.5:.705),small?Math.max(H*.46,$('#time .copy').offsetTop+$('#time .copy').offsetHeight+14)+r:H*.07+r,r)
 paint(demo)
}
function focusCity(city,instant=false){
 const lat=main.lat,lon=main.lon,key=city?city.slice(1,4).join('/'):''
 try{if(city)localStorage.setItem('terra.city',key);else localStorage.removeItem('terra.city')}catch{}
 saved=city
 const x=city?city[2]:home.lon,y=city?clamp(city[1]-24,-84,82):home.lat
 main.pins=city?[city,...major.filter(c=>{
  const [u,v,z]=project(c,y,x)
  return z>.39&&v<-.19&&Math.abs(u)>.37&&Math.abs(u)<.51
 }).sort((a,b)=>Math.abs(solarHeight(b,sunAt(main.ms))-solarHeight(city,sunAt(main.ms)))-Math.abs(solarHeight(a,sunAt(main.ms))-solarHeight(city,sunAt(main.ms)))).slice(0,1)]:home.pins
 $('.restore').hidden=!city
 updateLabels(main)
 const start=performance.now()
 cancelAnimationFrame(main.tween)
 function fly(now){
  const p=instant||reduced.matches?1:smooth((now-start)/1050)
  main.lon=lon+turn(x-lon)*p
  main.lat=mix(lat,y,p)
  paint(main,p<1)
  if(p<1)main.tween=requestAnimationFrame(fly)
 }
 fly(start)
}
// Inverse orthographic projection. A tap selects the nearest place in the local catalogue.
function pick(w,clientX,clientY){
 const rect=w.el.getBoundingClientRect()
 const x=(clientX-rect.left)/w.r-1,y=1-(clientY-rect.top)/w.r
 const z=Math.sqrt(1-x*x-y*y)
 if(!(z>.03))return
 const t=w.lat*rad
 const lat=Math.asin(y*Math.cos(t)+z*Math.sin(t))/rad
 const lon=w.lon+Math.atan2(x,z*Math.cos(t)-y*Math.sin(t))/rad
 let nearest=null,distance=Infinity
 for(const c of places){
  const delta=turn(c[2]-lon)*Math.cos(lat*rad)
  const d=(lat-c[1])**2+delta**2
  if(d<distance){nearest=c;distance=d}
 }
 if(nearest)focusCity(nearest)
}
function interact(w){
 const box=w.el
 let drag,queued
 const change=(dx,dy)=>{
  cancelAnimationFrame(w.tween)
  w.lon=turn(w.lon+dx)
  w.lat=clamp(w.lat+dy,-85,85)
  if(w===main)$('.restore').hidden=false
  if(!queued)queued=requestAnimationFrame(()=>{queued=null;paint(w,!!drag)})
 }
 box.addEventListener('pointerdown',e=>{
  if(!e.isPrimary||e.button!==0)return
  drag={x:e.clientX,y:e.clientY,moved:false}
  box.setPointerCapture(e.pointerId)
 })
 box.addEventListener('pointermove',e=>{
  if(!drag||!e.isPrimary)return
  if(!drag.moved&&Math.hypot(drag.x-e.clientX,drag.y-e.clientY)<6)return
  const k=76/w.r
  change((drag.x-e.clientX)*k,(e.clientY-drag.y)*k)
  drag={x:e.clientX,y:e.clientY,moved:true}
 })
 box.addEventListener('pointerup',e=>{
  if(e.isPrimary&&drag&&!drag.moved&&w===main&&progress<.1)pick(w,e.clientX,e.clientY)
 })
 box.addEventListener('lostpointercapture',()=>{drag=null;paint(w)})
 box.addEventListener('keydown',e=>{
  const delta={ArrowLeft:[-8,0],ArrowRight:[8,0],ArrowUp:[0,6],ArrowDown:[0,-6]}[e.key]
  if(delta){e.preventDefault();change(...delta)}
 })
}
const hours=$('#hours')
let live=false
function simulation(){
 const date=new Date(),minute=live?date.getUTCHours()*60+date.getUTCMinutes():+hours.value
 hours.value=minute
 date.setUTCHours(0,minute,0,0)
 demo.ms=+date
 const str=date.toISOString().slice(11,16)+' UTC'
 $('output').textContent=str
 hours.setAttribute('aria-valuetext',str)
 $('#now').textContent=live?'Сейчас • UTC':'Текущее время'
 paint(demo)
}
hours.value=952
hours.oninput=()=>{live=false;simulation()}
$('#now').onclick=()=>{
 live=true
 demo.lon=-16;demo.lat=10
 simulation()
}
for(const w of [main,demo]){
 updateLabels(w)
 interact(w)
 renderer(w.el).then(draw=>{w.draw=draw;paint(w)})
}
layout()
if(saved)focusCity(saved,true)
simulation()
window.addEventListener('resize',layout)
window.addEventListener('scroll',()=>{if(!scrollFrame)scrollFrame=requestAnimationFrame(scrollScene)},{passive:true})
document.fonts.ready.then(layout)
function tick(){
 main.ms=Date.now()
 paint(main)
 if(live)simulation()
}
setInterval(()=>{if(!document.hidden&&Math.floor(Date.now()/60000)!==Math.floor(main.ms/60000))tick()},1000)
document.addEventListener('visibilitychange',()=>{if(!document.hidden)tick()})
const finder=$('#finder'),input=$('input[type=search]'),list=$('.results')
const country=new Intl.DisplayNames(['ru'],{type:'region'})
const norm=t=>t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f.\s'-]/g,'')
let searchData
function search(){
 const q=norm(input.value)
 list.replaceChildren()
 let hits=major.slice(0,14)
 if(q){
  searchData??=places.map(c=>[c,(c[0]+'|'+c[5]).split('|').map(norm)])
  const matches=searchData.filter(([,aliases])=>aliases.some(a=>a.startsWith(q)))
  hits=matches.sort((a,b)=>Number(b[1].includes(q))-Number(a[1].includes(q))).slice(0,60).map(row=>row[0])
 }
 if(!hits.length)list.textContent='Такого города нет в справочнике. Попробуйте другое написание или ближайший крупный город.'
 for(const city of hits){
  const item=document.createElement('button')
  item.innerHTML='<span><span></span><small></small></span><time></time>'
  item.querySelector('span span').textContent=city[0]
  const region=hits.some(c=>c!==city&&c[0]===city[0]&&c[4]===city[4])?' · '+city[6]:''
  item.querySelector('small').textContent=country.of(city[4])+region
  item.querySelector('time').textContent=clock(city,Date.now())
  item.onclick=()=>{finder.close();focusCity(city)}
  list.append(item)
 }
 list.scrollTop=0
}
$('.choose').onclick=()=>{input.value='';search();finder.showModal();input.focus()}
$('.restore').onclick=()=>focusCity(null)
input.oninput=search
input.onkeydown=e=>{if(e.key==='Enter')list.querySelector('button')?.click()}
let slide=0
function gallery(step){
 slide=(slide+step+3)%3
 $$('.photos img').forEach((img,i)=>img.classList.toggle('on',slide===i))
 $('#num').textContent='0'+(slide+1)
 $('#caption').textContent=['Тёплый блеск шлифованной бронзы.','Тонкая синяя линия на кромке дымчатого стекла.','Огни городов на ночной стороне Земли.'][slide]
}
$('#back').onclick=()=>gallery(-1)
$('#next').onclick=()=>gallery(1)
let touch
$('.photos').ontouchstart=e=>{touch=e.touches[0].clientX}
$('.photos').ontouchend=e=>{const d=touch-e.changedTouches[0].clientX;if(Math.abs(d)>55)gallery(Math.sign(d))}
for(const dialog of $$('dialog')){
 dialog.querySelector('.close').onclick=()=>dialog.close()
 dialog.onclick=e=>{
  const b=dialog.getBoundingClientRect()
  if(e.target===dialog&&(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom))dialog.close()
 }
}
$('#about').onclick=()=>$('#info').showModal()
let quantity=1
function updateQty(value){
 quantity=clamp(value,1,99)
 $('#qty').textContent=quantity
 $('#total').textContent='$'+quantity*349
 $('#minus').disabled=quantity===1
 $('#plus').disabled=quantity===99
}
for(const button of $$('.buy'))button.onclick=()=>{updateQty(1);$('#checkout').showModal()}
$('#minus').onclick=()=>updateQty(quantity-1)
$('#plus').onclick=()=>updateQty(quantity+1)
$('#finish').onclick=()=>$('#checkout').close()
