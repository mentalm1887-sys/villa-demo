/* Real-time cinematic renderer: moves a camera through the original photographs.
   Everything on screen is a function of the scroll position (plus a clock for
   ambient motion), so scrolling back reverses the journey exactly. */
(function(){
"use strict";
const VS="attribute vec2 a;varying vec2 v;void main(){v=a*.5+.5;gl_Position=vec4(a,0.,1.);}";
const NOISE=`
float hash(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*noise(p);p=p*2.03+17.1;a*=.5;}return s;}
float inRect(vec2 p,vec4 r,float f){vec2 a=smoothstep(r.xy-f,r.xy+f,p),b=1.-smoothstep(r.zw-f,r.zw+f,p);return a.x*a.y*b.x*b.y;}`;
const SCENE=`precision highp float;varying vec2 v;
uniform sampler2D img,mask;uniform vec2 centre,view,par;uniform float dolly,tilt,time;
uniform vec2 sway;uniform float water,sky,glow,sun,sheen,sunset;uniform vec4 fire,screen,sparkle;
${NOISE}
void main(){
 vec2 p=vec2(v.x,1.-v.y);
 vec2 q=p-.5; q.x*=1.+tilt*q.y; q.y*=1.-abs(tilt)*.25;
 vec2 uv=centre+q*view;
 float d=texture2D(mask,uv).r-.4;
 uv=centre+(uv-centre)/(1.+dolly*d)+par*d;
 vec3 m=texture2D(mask,uv).rgb;
 float sw=m.b;
 if(sway.x>.5&&sway.x<1.5){
  vec2 n=vec2(noise(uv*38.+vec2(time*1.1,0.)),noise(uv*38.+vec2(7.,time*.9)))-.5;
  float gust=.6+.4*sin(time*.55+uv.x*5.);
  uv+=n*sway.y*2.1*gust*sw;
 } else if(sway.x>1.5){
  float s=sin(uv.y*13.-time*1.15+uv.x*21.)*.7+sin(uv.y*29.-time*1.7+uv.x*8.)*.3;
  uv.x+=s*sway.y*sw*(.35+.65*smoothstep(.15,.85,uv.y));
 }
 float w=water*m.g;
 if(w>0.){
  vec2 k=uv*vec2(70.,150.);
  uv+=vec2(sin(k.y*.55+time*1.6+noise(k*.2+time*.3)*5.),cos(k.x*.5-time*1.25+noise(k*.15-time*.25)*5.))*.0021*w;
 }
 float inF=inRect(uv,fire,.006);
 if(inF>0.){float up=1.-clamp((uv.y-fire.y)/(fire.w-fire.y),0.,1.);
  uv+=vec2(noise(uv*140.+vec2(0.,time*6.))-.5,noise(uv*110.+vec2(3.,time*7.))-.5)*.006*inF*(.4+up);}
 float inS=inRect(uv,screen,.001);
 if(inS>0.){vec2 sc=(screen.xy+screen.zw)*.5;
  uv=mix(uv,sc+(uv-sc)/(1.05+.04*sin(time*.23))+vec2(sin(time*.17)*.004,0.),inS);}
 vec3 c=texture2D(img,uv).rgb;
 float L=dot(c,vec3(.299,.587,.114));
 float warm=smoothstep(.55,.95,L)*smoothstep(0.,.18,c.r-c.b);
 c+=c*warm*glow*(sin(time*2.1+uv.x*31.)*.5+sin(time*3.7+uv.y*43.)*.5);
 if(w>0.){float g=noise(uv*vec2(120.,260.)+vec2(time*.9,-time*.6))*noise(uv*vec2(90.,180.)-vec2(time*.7,time*.4));
  c+=vec3(.5,.75,.95)*smoothstep(.45,.8,g)*.28*w;}
 if(inF>0.){float f=.85+.3*noise(vec2(uv.x*90.,time*9.));c+=vec3(.25,.11,.02)*smoothstep(.35,.8,c.r)*(f-.8)*2.*inF;c+=vec3(.05,.02,0.)*noise(vec2(time*7.,2.))*inF;}
 if(inS>0.){c*=1.+inS*(.10*(noise(vec2(time*3.1,1.))-.5)+.05*sin(time*1.3));
  float e=noise(uv*190.+vec2(-time*1.6,time*2.3));c+=vec3(1.,.55,.2)*smoothstep(.82,.95,e)*.35*inS*smoothstep(.2,.7,L);}
 if(screen.z>0.){float spill=exp(-length((uv-(screen.xy+screen.zw)*.5)*vec2(1.,1.6))*3.2)*(1.-inS);
  c*=1.+spill*.22*(noise(vec2(time*2.4,5.))-.5);}
 if(sparkle.z>0.){vec2 cell=floor(uv*vec2(230.,160.));float h=hash(cell);
  float tw=pow(max(0.,sin(time*(1.2+h*2.)+h*40.)),14.);
  vec2 f=fract(uv*vec2(230.,160.))-.5;
  c+=vec3(1.,.93,.78)*tw*smoothstep(.45,0.,length(f))*smoothstep(.74,.95,L)*step(.62,h)*inRect(uv,sparkle,.02);}
 if(sun>0.){float band=fbm(vec2((uv.x+uv.y*.55)*3.4-time*.055,uv.y*1.3+time*.012));
  c*=1.+(band-.48)*sun*2.2*smoothstep(.15,.85,L);}
 if(sheen>0.){float fl=smoothstep(sheen,sheen+.12,uv.y);
  float s=exp(-pow((uv.x-.5-.42*sin(time*.19+centre.x*7.))*4.5+(uv.y-.8)*2.,2.));
  c+=vec3(1.,.95,.86)*s*fl*smoothstep(.45,.9,L)*.075;}
 if(sky>0.&&m.g>.01){
  float cl=fbm(vec2(uv.x*3.-time*.018,uv.y*7.));
  c=mix(c,c*(.92+.2*cl),m.g);
  vec3 dusk=mix(vec3(.38,.42,.62),vec3(1.,.63,.36),smoothstep(0.,.42,uv.y));
  c=mix(c,dusk*(.55+.7*L)+vec3(.12,.07,.03)*cl,m.g*sunset*.82);}
 if(sunset>0.){
  vec3 g=c*vec3(1.10,.94,.76);g+=vec3(.16,.07,0.)*exp(-length((uv-vec2(.96,.34))*vec2(1.,1.5))*2.3);
  c=mix(c,g,sunset*(1.-m.g*.7));
 }
 gl_FragColor=vec4(c,1.);
}`;
const COMP=`precision highp float;varying vec2 v;
uniform sampler2D A,B;uniform float tau,type,zoom,time,aspect,cloud,cloudOpen;
uniform vec2 c0,c1,half1;uniform vec4 door;
${NOISE}
vec3 texA(vec2 p){return texture2D(A,vec2(p.x,1.-p.y)).rgb;}
vec3 texB(vec2 p){return texture2D(B,vec2(p.x,1.-p.y)).rgb;}
vec3 zoomA(vec2 p,float blur){
 vec2 s=c0+(p-c1)/zoom;vec3 c=vec3(0.);
 float j=hash(p*917.+3.);
 for(int i=0;i<14;i++){float k=((float(i)+j)/14.-.5)*blur;c+=texA(s+(s-c0)*k);}
 return c/14.;
}
void main(){
 vec2 p=vec2(v.x,1.-v.y);vec3 col;
 if(tau<=0.){col=texA(p);}
 else{
  float blur=sin(tau*3.14159)*.07;
  if(type<1.5){
   /* walk through a doorway (type 0) or swing the front doors open (type 1) */
   vec2 d=abs(p-c1)-half1;
   float f=.004+.05*tau;
   float inside=(1.-smoothstep(-f,.002,d.x))*(1.-smoothstep(-f,.002,d.y));
   float s=max(max(half1.x,half1.y)*2.,.001);
   float k=smoothstep(.45,1.,tau);
   vec2 q=(p-mix(c1,vec2(.5),k))/mix(clamp(mix(s,1.,.45),0.,1.),1.,k)+.5;
   vec3 inner=texB(clamp(q,0.,1.));
   vec3 outer=zoomA(p,blur);
   float edge=exp(-pow(max(d.x/(half1.x+.02),d.y/(half1.y+.02))*9.,2.));
   if(type<.5){
    float show=inside*smoothstep(0.,.22,tau);
    col=mix(outer,inner,show);
    col+=vec3(1.,.82,.55)*edge*.10*sin(tau*3.14159);
   }else{
    float open=smoothstep(0.,.56,tau);
    float hard=step(d.x,0.)*step(d.y,0.);
    col=outer;
    if(hard>0.){
     vec3 beyond=inner*(1.+.35*(1.-open));
     float W=half1.x;float x=p.x-c1.x;
     float side=sign(x);float u=1.-abs(x)/W;         /* 0 at hinge, 1 at meeting edge */
     float th=open*1.52,P=.34;
     float den=cos(th)-u*P*sin(th);
     float sL=den>.001?u/den:2.;
     if(sL<=1.&&sL>=0.){
      float depthS=1.+P*sL*sin(th);
      float y=(p.y-c1.y)*depthS;
      if(abs(y)<=half1.y){
       vec2 src=vec2(c1.x+side*W*(1.-sL),c1.y+y);
       vec3 leaf=texA(c0+(src-c1)/zoom)*(1.-.42*sin(th));
       leaf+=vec3(.9,.7,.4)*pow(sL,6.)*.25*sin(th);
       beyond=leaf;
      }
     }
     col=mix(beyond,inner,smoothstep(.62,.9,tau));
    }
    col+=vec3(1.,.8,.5)*exp(-pow((p.x-c1.x)/(half1.x*.18+.004),2.))*step(d.y,0.)*.35*sin(clamp(tau*2.4,0.,1.)*3.14159);
   }
   col=mix(col,texB(p),smoothstep(.9,1.,tau));
  }else{
   /* fly into a window or opening and emerge in the next place */
   vec3 a=zoomA(p,blur*1.5);
   float s=mix(1.16,1.,smoothstep(.35,1.,tau));
   vec3 b=vec3(0.);float j=hash(p*531.);for(int i=0;i<12;i++){float k=((float(i)+j)/12.-.5)*blur;vec2 q=(p-.5)/s+.5;b+=texB(q+(q-.5)*k);}b/=12.;
   float n=fbm(p*vec2(aspect,1.)*2.6);
   float reach=length((p-mix(c1,vec2(.5),tau))*vec2(aspect,1.));
   float m=smoothstep(0.,1.,clamp((tau-.30)*2.5-reach*.35+(n-.5)*.35,0.,1.));
   col=mix(a,b,m);
   if(type<2.5){float bl=pow(sin(tau*3.14159),2.);
    col=mix(col,vec3(1.,.955,.87),bl*clamp(.78-reach*.42,0.,.8));}
  }
 }
 if(cloud>.001){
  vec2 q=(p-.5)*vec2(aspect,1.);
  float r=length(q);
  vec2 sp=q*(1.-cloudOpen*.55);
  float n1=fbm(sp*2.3+vec2(time*.021,time*.008));
  float n2=fbm(sp*4.7-vec2(time*.034,0.)+n1*1.4);
  float dens=smoothstep(.40,.74,n1*.62+n2*.48+r*.20-cloudOpen*.30);
  float a=clamp(dens*cloud*1.25,0.,.97);
  vec3 cc=mix(vec3(.74,.78,.84),vec3(1.,.985,.96),smoothstep(.35,.8,n2));
  col=mix(col,cc,a);
 }
 float vg=smoothstep(1.15,.35,length((p-.5)*vec2(1.,1.05)));
 col*=.84+.16*vg;
 col+=(hash(p*vec2(913.,517.)+fract(time))-.5)/255.*2.;
 gl_FragColor=vec4(col,1.);
}`;

const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x);};
const lerp=(a,b,t)=>a+(b-a)*t;
function spline(a,b,c,u){ /* smooth path through three keys */
  const m0=b-a,m1=(c-a)/2,m2=c-b;
  const seg=u<.5?[a,b,m0,m1,u*2]:[b,c,m1,m2,u*2-1];
  const [p0,p1,t0,t1,t]=seg,t2=t*t,t3=t2*t;
  return (2*t3-3*t2+1)*p0+(t3-2*t2+t)*t0+(-2*t3+3*t2)*p1+(t3-t2)*t1;
}
const HOLD=1,TRANS=.7,LAST=1.5;
const starts=[];let acc=0;
window.VILLA_SCENES.forEach((s,i,all)=>{starts.push(acc);acc+=i===all.length-1?LAST:HOLD+TRANS;});
window.VillaTimeline={HOLD,TRANS,LAST,starts,total:acc,
  locate(t){
    const S=window.VILLA_SCENES;let i=S.length-1;
    while(i>0&&t<starts[i])i--;
    const hold=i===S.length-1?LAST:HOLD,local=t-starts[i];
    if(local<=hold)return {i,u:clamp(local/hold,0,1),tau:0};
    return {i,u:1,tau:clamp((local-hold)/TRANS,0,1)};
  }};

window.VillaEngine=function(canvas,opts){
  const gl=canvas.getContext("webgl",{antialias:false,alpha:false,powerPreference:"high-performance"});
  if(!gl)return null;
  const S=window.VILLA_SCENES;
  function program(fs){
    const p=gl.createProgram();
    [[gl.VERTEX_SHADER,VS],[gl.FRAGMENT_SHADER,fs]].forEach(([type,src])=>{
      const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);
      if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(s));
      gl.attachShader(p,s);});
    gl.bindAttribLocation(p,0,"a");gl.linkProgram(p);
    if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));
    const cache={};
    return {p,u:n=>n in cache?cache[n]:(cache[n]=gl.getUniformLocation(p,n))};
  }
  let scene,comp;
  try{scene=program(SCENE);comp=program(COMP);}catch(e){console.error(e);return null;}
  const buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
  function texture(source,w,h){
    const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);
    [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T].forEach(k=>gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE));
    [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER].forEach(k=>gl.texParameteri(gl.TEXTURE_2D,k,gl.LINEAR));
    if(source)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,source);
    else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
    return t;
  }
  const loaded=[],pending=[];
  const image=src=>new Promise((ok,no)=>{const im=new Image();im.onload=()=>ok(im);im.onerror=()=>no(new Error(src));im.src=src;});
  function load(i){
    if(i<0||i>=S.length)return Promise.resolve();
    if(!pending[i])pending[i]=Promise.all([image(`img/scene/${S[i].id}.jpg`),image(`img/mask/${S[i].id}.png`)])
      .then(([a,m])=>{loaded[i]={img:texture(a),mask:texture(m)};opts.onLoad&&opts.onLoad(i);})
      .catch(e=>{pending[i]=null;opts.onError&&opts.onError(e);});
    return pending[i];
  }
  let W=0,H=0,targets=[];
  function resize(){
    const small=Math.min(innerWidth,innerHeight)<700;
    let dpr=Math.min(devicePixelRatio||1,small?1.5:1.6);
    const cw=canvas.clientWidth,ch=canvas.clientHeight;
    dpr=Math.min(dpr,Math.sqrt(2600000/Math.max(1,cw*ch)));
    const w=Math.round(cw*dpr),h=Math.round(ch*dpr);
    if(w===W&&h===H)return;W=canvas.width=w;H=canvas.height=h;
    targets.forEach(t=>{gl.deleteTexture(t.tex);gl.deleteFramebuffer(t.fb);});
    targets=[0,1].map(()=>{const tex=texture(null,W,H),fb=gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0);
      return {tex,fb};});
  }
  function pose(i,u){
    const s=S[i],A=W/H,tall=smooth((1.15-A)/.55);
    const x=[0,1,2].map(k=>lerp(s.cam[k][0],s.px[k],tall));
    const zoom=spline(s.cam[0][2],s.cam[1][2],s.cam[2][2],u);
    const view=A>s.a?[1/zoom,s.a/A/zoom]:[A/s.a/zoom,1/zoom];
    const centre=[clamp(spline(x[0],x[1],x[2],u),view[0]/2,1-view[0]/2),
                  clamp(spline(s.cam[0][1],s.cam[1][1],s.cam[2][1],u),view[1]/2,1-view[1]/2)];
    return {centre,view};
  }
  function drawScene(i,u,target,time){
    const s=S[i],t=loaded[i],{centre,view}=pose(i,u),arc=Math.sin(Math.PI*u),U=scene.u;
    gl.bindFramebuffer(gl.FRAMEBUFFER,target.fb);gl.viewport(0,0,W,H);gl.useProgram(scene.p);
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,t.img);gl.uniform1i(U("img"),0);
    gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,t.mask);gl.uniform1i(U("mask"),1);
    gl.uniform2fv(U("centre"),centre);gl.uniform2fv(U("view"),view);
    gl.uniform2f(U("par"),s.par[0]*arc*Math.cos(Math.PI*u*.6),s.par[1]*arc);
    gl.uniform1f(U("dolly"),s.dolly*arc);gl.uniform1f(U("tilt"),s.tilt*arc);gl.uniform1f(U("time"),time);
    gl.uniform2fv(U("sway"),s.sway||[0,0]);
    ["water","sky","glow","sun","sheen"].forEach(k=>gl.uniform1f(U(k),s[k]||0));
    gl.uniform1f(U("sunset"),s.sunset?smooth((u-.12)/.8):0);
    ["fire","screen","sparkle"].forEach(k=>gl.uniform4fv(U(k),s[k]||[-1,-1,-1,-1]));
    gl.drawArrays(gl.TRIANGLES,0,3);
  }
  function render(t,time){
    resize();
    let {i,u,tau}=window.VillaTimeline.locate(t);
    load(i);load(i+1);load(i+2);load(i-1);
    if(!loaded[i])return false;
    if(tau>0&&!loaded[i+1])tau=0;
    drawScene(i,u,targets[0],time);
    if(tau>0)drawScene(i+1,0,targets[1],time);
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,W,H);gl.useProgram(comp.p);const U=comp.u;
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,targets[0].tex);gl.uniform1i(U("A"),0);
    gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,targets[tau>0?1:0].tex);gl.uniform1i(U("B"),1);
    gl.uniform1f(U("tau"),tau);gl.uniform1f(U("time"),time);gl.uniform1f(U("aspect"),W/H);
    if(tau>0){
      const o=S[i].out,{centre,view}=pose(i,1),R=o.rect;
      const x0=(R[0]-centre[0])/view[0]+.5,x1=(R[2]-centre[0])/view[0]+.5;
      const y0=(R[1]-centre[1])/view[1]+.5,y1=(R[3]-centre[1])/view[1]+.5;
      const w0=Math.max(.02,x1-x0),h0=Math.max(.02,y1-y0),c0=[(x0+x1)/2,(y0+y1)/2];
      const type={portal:0,door:1,light:2,fly:3}[o.type];
      let e,end;
      if(type<2){
        e=type===1?Math.pow(clamp((tau-.12)/.88,0,1),1.7)*.96+smooth(tau/.5)*.04:Math.pow(tau,1.35);
        end=1.12/Math.min(w0,h0);
      }else{e=Math.pow(tau,1.5);end=type===3?3.4:3.0;}
      const z=Math.pow(end,e);
      const k=type<2?clamp((w0*z-w0)/(w0*end-w0),0,1):smooth(tau);
      const c1=[lerp(c0[0],.5,k),lerp(c0[1],.5,k)];
      gl.uniform1f(U("type"),type);gl.uniform1f(U("zoom"),z);
      gl.uniform2fv(U("c0"),c0);gl.uniform2fv(U("c1"),c1);gl.uniform2f(U("half1"),w0*z/2,h0*z/2);
    }
    let cloud=0,open=0;
    if(i===0){
      const d=smooth(u/.72);cloud=lerp(.92,0,d);open=d;
      if(tau>0){cloud=Math.pow(Math.sin(Math.PI*tau),2)*.9;open=tau*.6;}
    }
    gl.uniform1f(U("cloud"),cloud);gl.uniform1f(U("cloudOpen"),open);
    gl.drawArrays(gl.TRIANGLES,0,3);
    return true;
  }
  return {render,load};
};
})();
