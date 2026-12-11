(function(){
"use strict";
const $=id=>document.getElementById(id);
const S=window.VILLA_SCENES,T=window.VillaTimeline,CFG=window.VILLA_CONFIG||{};
const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const walk=$("walkthrough"),stage=$("stage"),nav=$("nav");
const pad=n=>String(n).padStart(2,"0");

/* ---------- walkthrough ---------- */
const UNIT=reduced?.8:1.15; /* viewport heights of scrolling per timeline unit */
const titles=S.map((s,i)=>{const a=document.createElement("article");
  a.innerHTML=`<div class="n">${pad(i+1)}</div><h2></h2><p></p>`;
  a.querySelector("h2").textContent=s.title;a.querySelector("p").textContent=s.text;$("titles").appendChild(a);return a;});
const dots=S.map((s,i)=>{const li=document.createElement("li"),b=document.createElement("button");
  b.type="button";b.innerHTML="<span></span><i></i>";b.firstChild.textContent=s.title;b.setAttribute("aria-label",s.title);
  b.onclick=()=>goTime(T.starts[i]+(i?.3:0));li.appendChild(b);$("rail").appendChild(li);return b;});
function sizeWalk(){walk.style.height=(T.total*UNIT*stage.clientHeight+stage.clientHeight)+"px";}
const span=()=>Math.max(1,walk.offsetHeight-stage.clientHeight);
const target=()=>clamp(-walk.getBoundingClientRect().top/span(),0,1)*T.total;
const behaviour=reduced?"auto":"smooth";
function goTime(t){scrollTo({top:walk.getBoundingClientRect().top+scrollY+t/T.total*span(),behavior:behaviour});}

let current=0,engine=null,video=null,visible=true,last=performance.now(),active=-1,raf=0;
function overlays(t){
  titles.forEach((el,i)=>{
    const a=T.starts[i],end=a+(i===S.length-1?T.LAST:T.HOLD);
    const fadeIn=i===0?1:clamp((t-(a-.14))/.28,0,1);
    const fadeOut=i===S.length-1?1:1-clamp((t-(end-.04))/.26,0,1);
    const o=Math.min(fadeIn,fadeOut);
    el.style.opacity=o.toFixed(3);el.style.visibility=o>.001?"visible":"hidden";
    el.style.transform=reduced?"none":`translateY(${((1-fadeIn)*22-(1-fadeOut)*16).toFixed(1)}px)`;
  });
  const l=T.locate(t),i=l.tau>.55?l.i+1:l.i;
  if(i!==active){active=i;$("count").textContent=pad(i+1)+" / "+S.length;
    dots.forEach((d,k)=>k===i?d.setAttribute("aria-current","step"):d.removeAttribute("aria-current"));}
  $("bar").style.transform=`scaleX(${(t/T.total).toFixed(4)})`;
  $("cue").style.opacity=t<.12?1:0;
}
function frame(now){
  raf=0;
  const dt=Math.min(.05,(now-last)/1000);last=now;
  const goal=target();
  if(reduced||Math.abs(goal-current)>4)current=goal;
  else{current+=(goal-current)*(1-Math.exp(-dt*8));if(Math.abs(goal-current)<.0004)current=goal;}
  overlays(current);
  if(video)scrubVideo(current);
  else if(engine&&engine.render(current,reduced?4:now/1000))stage.classList.add("ready");
  if(visible&&!document.hidden&&!$("static").childElementCount)schedule();
}
function schedule(){if(!raf)raf=requestAnimationFrame(frame);}

function scrubVideo(t){
  const f=CFG.film,l=T.locate(t),i=l.i,end=i===S.length-1?f.duration:f.marks[i+1];
  const len=i===S.length-1?T.LAST:T.HOLD+T.TRANS,k=clamp((t-T.starts[i])/len,0,1);
  const time=f.marks[i]+(end-f.marks[i])*k;
  if(video.readyState>1&&!video.seeking&&Math.abs(video.currentTime-time)>.03)video.currentTime=time;
}
function staticTour(){ /* no WebGL, or images cannot be read: present the rooms as a still sequence */
  if($("static").childElementCount)return;
  stage.hidden=true;walk.style.height="auto";$("static").hidden=false;
  S.forEach(s=>{const f=document.createElement("figure"),im=new Image();im.src=`img/scene/${s.id}.jpg`;im.alt=s.title;im.loading="lazy";
    const c=document.createElement("figcaption"),h=document.createElement("h2"),p=document.createElement("p");
    h.textContent=s.title;p.textContent=s.text;c.append(h,p);f.append(im,c);$("static").appendChild(f);});
}
function start(){
  const film=CFG.film;
  if(film&&film.src){
    video=document.createElement("video");video.muted=true;video.playsInline=true;video.preload="auto";
    video.src=(innerWidth<800&&film.mobileSrc)||film.src;
    video.addEventListener("loadeddata",()=>stage.classList.add("ready"));
    stage.insertBefore(video,$("film"));$("film").remove();
  }else{
    let failures=0;
    engine=window.VillaEngine($("film"),{onError:e=>{console.warn(e);if(++failures>1)staticTour();}});
    if(!engine){staticTour();return;}
    $("film").addEventListener("webglcontextlost",e=>{e.preventDefault();staticTour();});
  }
  sizeWalk();current=target();schedule();
}
let lastWidth=innerWidth,lastHeight=0;
addEventListener("resize",()=>{
  if($("static").childElementCount)return;
  if(innerWidth!==lastWidth||Math.abs(stage.clientHeight-lastHeight)>1){
    const keep=target(),inside=walk.getBoundingClientRect().bottom>stage.clientHeight&&walk.getBoundingClientRect().top<=0;
    lastWidth=innerWidth;lastHeight=stage.clientHeight;sizeWalk();
    if(inside)scrollTo(0,walk.getBoundingClientRect().top+scrollY+keep/T.total*span());
  }
  schedule();
});
new IntersectionObserver(es=>{visible=es[0].isIntersecting;if(visible){last=performance.now();schedule();}}).observe(walk);
document.addEventListener("visibilitychange",()=>{if(!document.hidden)schedule();});

/* ---------- navigation ---------- */
function setMenu(open){nav.classList.toggle("open",open);$("burger").setAttribute("aria-expanded",open);}
$("burger").onclick=()=>setMenu(!nav.classList.contains("open"));
document.addEventListener("click",e=>{
  const a=e.target.closest('a[href^="#"]');if(!a)return;
  const id=a.getAttribute("href").slice(1),el=$(id);if(!el)return;
  e.preventDefault();setMenu(false);
  if(id==="home")scrollTo({top:0,behavior:behaviour});
  else if(id==="walkthrough"&&!$("static").childElementCount)goTime(T.starts[1]+.3);
  else{el.scrollIntoView({behavior:behaviour});el.setAttribute("tabindex","-1");el.focus({preventScroll:true});}
});
function spy(){
  nav.classList.toggle("solid",walk.getBoundingClientRect().bottom<90);
  let on=scrollY<innerHeight*.4?"home":"walkthrough";
  ["about","gallery","amenities","contact"].forEach(id=>{if($(id).getBoundingClientRect().top<innerHeight*.45)on=id;});
  if(innerHeight+scrollY>=document.documentElement.scrollHeight-4)on="contact";
  nav.querySelectorAll("nav a").forEach(a=>a.classList.toggle("on",a.dataset.nav===on));
}
addEventListener("scroll",()=>{spy();schedule();},{passive:true});spy();

/* ---------- gallery preview ---------- */
const cards=[...document.querySelectorAll(".card")],box=$("box");let shown=0,opener=null;
function show(i){shown=(i+cards.length)%cards.length;const im=cards[shown].querySelector("img");
  $("b-img").src=im.getAttribute("src");$("b-img").alt=im.alt;
  $("b-cap").textContent=S[shown].title+"  ·  "+(shown+1)+" of "+cards.length;}
function open(i){opener=cards[i];show(i);box.hidden=false;document.body.classList.add("locked");$("b-close").focus();}
function close(){box.hidden=true;document.body.classList.remove("locked");opener&&opener.focus({preventScroll:true});}
cards.forEach((c,i)=>c.onclick=()=>open(i));
$("b-close").onclick=close;$("b-prev").onclick=()=>show(shown-1);$("b-next").onclick=()=>show(shown+1);
box.addEventListener("click",e=>{if(e.target===box||e.target.tagName==="FIGURE")close();});
addEventListener("keydown",e=>{
  if(e.key==="Escape"&&nav.classList.contains("open"))setMenu(false);
  if(box.hidden)return;
  if(e.key==="Escape")close();else if(e.key==="ArrowLeft")show(shown-1);else if(e.key==="ArrowRight")show(shown+1);
  else if(e.key==="Tab"){const f=[...box.querySelectorAll("button")];const k=f.indexOf(document.activeElement);
    e.preventDefault();f[(k+(e.shiftKey?-1:1)+f.length)%f.length].focus();}
});
let sx=null;box.addEventListener("touchstart",e=>sx=e.touches[0].clientX,{passive:true});
box.addEventListener("touchend",e=>{if(sx===null)return;const d=e.changedTouches[0].clientX-sx;sx=null;if(Math.abs(d)>45)show(shown+(d<0?1:-1));},{passive:true});

/* ---------- enquiry ---------- */
const form=$("enquiry"),status=$("status");
const rules={
  name:v=>v.length>=2?"":"Enter your full name.",
  phone:v=>/^\+?[\d\s().-]+$/.test(v)&&v.replace(/\D/g,"").length>=7&&v.replace(/\D/g,"").length<=15?"":"Enter a phone number with 7 to 15 digits.",
  email:v=>/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)?"":"Enter an email address such as name@example.com.",
  interest:v=>v?"":"Choose what you are interested in.",
  message:v=>v.length>=10?"":"Write a message of at least 10 characters."};
function check(name){const el=form.elements[name],msg=rules[name](el.value.trim());
  el.setAttribute("aria-invalid",msg?"true":"false");el.parentElement.querySelector("em").textContent=msg;return !msg;}
Object.keys(rules).forEach(n=>{const el=form.elements[n];el.addEventListener("blur",()=>{if(el.value)check(n);});
  el.addEventListener("input",()=>{if(el.getAttribute("aria-invalid")==="true")check(n);});});
function say(text,kind){status.textContent=text;status.className=kind||"";}
const platform=window.claude&&window.claude.use?Promise.all([window.claude.use("db"),window.claude.use("user")]).catch(()=>[null,null]):Promise.resolve([null,null]);
function fail(code){const e=new Error(code);e.code=code;return e;}
async function deliver(data){
  const [db,user]=await platform;
  if(db&&user){
    const id=await user.id();if(!id)throw fail("signin");
    const ref=db.doc("enquiries/"+id),snap=await ref.get();
    const items=snap.exists&&Array.isArray(snap.data().items)?[...snap.data().items]:[];
    items.push(data);
    await ref.set({items:items.slice(-20),updated:data.sentAt});
    return;
  }
  const f=CFG.form||{};
  if(!f.endpoint)throw fail("unconnected");
  const body=Object.assign({subject:"New villa enquiry: "+data.interest},data);
  if(f.accessKey)body.access_key=f.accessKey;
  const res=await fetch(f.endpoint,{method:"POST",headers:{"Content-Type":"application/json",Accept:"application/json"},body:JSON.stringify(body)});
  const json=await res.json().catch(()=>null);
  if(!res.ok||!json||json.success===false||json.ok===false)throw fail("rejected");
}
form.addEventListener("submit",async e=>{
  e.preventDefault();
  const bad=Object.keys(rules).filter(n=>!check(n));
  if(bad.length){say("Please correct the highlighted fields.","bad");form.elements[bad[0]].focus();return;}
  if(form.elements.company.value)return;
  const data={sentAt:new Date().toISOString()};Object.keys(rules).forEach(n=>data[n]=form.elements[n].value.trim());
  $("send").disabled=true;say("Sending your enquiry…");
  try{await deliver(data);form.reset();say("Thank you. Your enquiry has been received.","ok");}
  catch(err){console.warn(err);
    say(err.code==="unconnected"?"Not sent. This form is not connected to an enquiry service yet. Your details are still here.":
        err.code==="signin"?"Not sent. Please sign in to submit an enquiry. Your details are still here.":
        "Not sent. The enquiry service did not accept the message. Your details are still here, so please try again.","bad");}
  finally{$("send").disabled=false;}
});
platform.then(async([db,user])=>{
  if(!db||!user||!(await user.isOwner()))return;
  $("inbox").hidden=false;const list=$("inbox-list");list.textContent="No enquiries yet.";
  db.collection("enquiries").onSnapshot(snap=>{
    const all=[];snap.docs.forEach(d=>{const x=d.data();if(x&&Array.isArray(x.items))all.push(...x.items);});
    all.sort((a,b)=>String(b.sentAt).localeCompare(String(a.sentAt)));
    list.textContent=all.length?"":"No enquiries yet.";
    all.forEach(q=>{const d=document.createElement("div");d.className="entry";
      const add=(tag,text)=>{const el=document.createElement(tag);el.textContent=text;d.appendChild(el);};
      add("h3",String(q.name||""));add("p",[q.interest,q.email,q.phone].join("  ·  "));add("p",String(q.message||""));
      add("small",new Date(q.sentAt).toLocaleString());list.appendChild(d);});
  },()=>{list.textContent="The list could not be loaded. Reload the page to try again.";});
});

start();
})();
