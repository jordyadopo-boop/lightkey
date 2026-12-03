/* LightKey · Monde d'automne partagé (même décor que le jeu Avion) : ciel pastel, forêts, lacs, nuages, brume.
   Rendu en fond plein écran derrière les jeux. API : LKWorld.speed(k) / LKWorld.hit() / LKWorld.pulse() */
(()=>{
'use strict';
if(window.LKWorld)return;
const W={k:.35,tk:.35,hitv:0,pulsev:0,speed(k){W.tk=k},hit(){W.hitv=1},pulse(){W.pulsev=Math.min(1,W.pulsev+.35)}};
window.LKWorld=W;
function boot(){
  if(!window.THREE)return;
  const T=THREE,cv=document.createElement('canvas');cv.id='world';cv.setAttribute('aria-hidden','true');document.body.prepend(cv);
  let R;try{R=new T.WebGLRenderer({canvas:cv,antialias:false,powerPreference:'low-power'})}catch(e){cv.remove();return}
  document.documentElement.classList.add('world');
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(58,1,.5,3000);
  const FOG=new T.Color(1.08,.82,.76);scene.fog=new T.FogExp2(FOG,.0008);
  const VS='varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }';
  const rt=new T.WebGLRenderTarget(4,4,{minFilter:T.LinearFilter,magFilter:T.LinearFilter,format:T.RGBAFormat});
  const comp=new T.ShaderMaterial({uniforms:{t:{value:rt.texture},time:{value:0},aspect:{value:1},hit:{value:0}},vertexShader:VS,depthTest:false,
    fragmentShader:`uniform sampler2D t; uniform float time,aspect,hit; varying vec2 vUv;
    vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
    float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
    void main(){ vec2 uv=vUv,o=(uv-.5)*hit*.012;
      vec3 c=vec3(texture2D(t,uv+o).r,texture2D(t,uv).g,texture2D(t,uv-o).b);
      c=aces(c*.95); float l=dot(c,vec3(.299,.587,.114)); c=mix(vec3(l),c,1.1);
      c+=vec3(.05,.018,-.02)*(1.-l); c*=mix(vec3(1.),vec3(1.04,.98,.9),smoothstep(.4,1.,l));
      c=mix(c,vec3(1.,.25,.2),hit*.18);
      vec2 q=(uv-.5)*vec2(aspect,1.); c*=1.-.42*smoothstep(.35,1.05,length(q));
      c+=(h(uv*813.+time)-.5)*.018; gl_FragColor=vec4(max(c,0.),1.); }`});
  const quad=new T.Mesh(new T.PlaneBufferGeometry(2,2),comp),qs=new T.Scene(),qc=new T.OrthographicCamera(-1,1,1,-1,0,1);quad.frustumCulled=false;qs.add(quad);
  function resize(){const w=innerWidth,h=innerHeight,pr=Math.min(1.25,devicePixelRatio||1);R.setPixelRatio(pr);R.setSize(w,h,false);
    rt.setSize(Math.floor(w*pr),Math.floor(h*pr));cam.aspect=w/h;cam.updateProjectionMatrix();comp.uniforms.aspect.value=w/h}
  addEventListener('resize',resize);resize();

  const S1=new T.Vector3(-.3,.06,-1).normalize();
  const sky=new T.Mesh(new T.SphereBufferGeometry(1500,48,24),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,uniforms:{S1:{value:S1}},
    vertexShader:'varying vec3 vD; void main(){ vD=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader:`uniform vec3 S1; varying vec3 vD;
    void main(){ vec3 d=normalize(vD); float y=d.y; vec3 hor=vec3(1.08,.82,.76),mid=vec3(1.,.7,.72),top=vec3(.6,.58,.82);
      vec3 c= y>0. ? mix(hor,mix(mid,top,smoothstep(.2,.85,y)),smoothstep(0.,.3,y)) : hor;
      float a=max(dot(d,S1),0.); c+=vec3(1.,.82,.62)*(pow(a,5.)*.3+pow(a,60.)*.5);
      vec2 p=d.xz/(y+.12); float st=(sin(p.x*1.1+sin(p.y*.5)*2.3)*.5+.5)*(sin(p.y*3.2+p.x*.4+sin(p.x*.7))*.5+.5);
      c=mix(c,vec3(1.18,1.04,1.02),smoothstep(.45,1.,st)*smoothstep(.03,.14,y)*(1.-smoothstep(.3,.65,y))*.45);
      gl_FragColor=vec4(c,1.); }`}));
  scene.add(sky);

  const TER_Y=-120;
  const NOISE=`float hs(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1.,0.)),f.x),mix(hs(i+vec2(0.,1.)),hs(i+vec2(1.,1.)),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*vn(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return s;}
float elev(vec2 q){return fbm(q*.0032)-.47+(fbm(q*.02)-.5)*.06;}`;
  const terrain=new T.Mesh(new T.PlaneBufferGeometry(3000,3000,160,160).rotateX(-Math.PI/2),new T.ShaderMaterial({fog:false,
    uniforms:{uOff:{value:Math.random()*5000},fogC:{value:FOG}},
    vertexShader:NOISE+`uniform float uOff; varying vec3 vW; varying vec2 vQ; varying vec3 vN;
      float ht(vec2 q){return max(elev(q),0.)*140.;}
      void main(){ vec4 wp=modelMatrix*vec4(position,1.); vec2 q=vec2(wp.x,wp.z-uOff); float h=ht(q);
        vN=normalize(vec3(h-ht(q+vec2(4.,0.)),4.,h-ht(q+vec2(0.,4.)))); wp.y+=h; vW=wp.xyz; vQ=q; gl_Position=projectionMatrix*viewMatrix*wp; }`,
    fragmentShader:NOISE+`uniform vec3 fogC; varying vec3 vW; varying vec2 vQ; varying vec3 vN;
      void main(){ vec2 q=vQ; float e=elev(q)+(fbm(q*.08)-.5)*.012; vec3 n=normalize(vN); vec3 c;
        if(e<0.){ c=mix(vec3(.25,.82,.82),vec3(.1,.36,.68),smoothstep(-.004,-.07,e));
          c=mix(c,vec3(1.,1.,.98),smoothstep(-.013,-.002,e)*(.5+.5*vn(q*.35))*.85); }
        else { float p=fbm(q*.009+3.);
          c=mix(vec3(.95,.45,.12),vec3(1.,.78,.22),smoothstep(.38,.48,p));
          c=mix(c,vec3(.82,.2,.12),smoothstep(.52,.6,p));
          c=mix(c,vec3(.34,.56,.2),smoothstep(.6,.66,fbm(q*.013-7.)));
          c=mix(c,vec3(.52,.25,.46),smoothstep(.62,.7,fbm(q*.02+11.)));
          c*=.62+.6*fbm(q*.11);
          c=mix(vec3(.96,.86,.62),c,smoothstep(0.,.008,e));
          c*=.55+.6*max(dot(n,normalize(vec3(-.4,.8,-.4))),0.); }
        float d=length(vW.xz-cameraPosition.xz); c=mix(c,fogC,1.-exp(-pow(d*.0011,1.5)));
        gl_FragColor=vec4(c,1.); }`}));
  terrain.position.y=TER_Y;scene.add(terrain);

  const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d'),g=x.createRadialGradient(52,46,4,64,64,62);
  g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.5,'rgba(255,244,246,.92)');g.addColorStop(.78,'rgba(235,190,205,.55)');g.addColorStop(1,'rgba(225,175,195,0)');x.fillStyle=g;x.fillRect(0,0,128,128);
  const puffTex=new T.CanvasTexture(c),clouds=[];
  const place=(o,z)=>{if(o.userData.low)o.position.set((Math.random()-.5)*1300,TER_Y+25+Math.random()*25,z);
    else o.position.set((Math.random()<.5?-1:1)*(25+Math.random()*260),-25+Math.random()*40,z)};
  for(let i=0;i<30;i++){const o=new T.Group(),n=6+Math.floor(Math.random()*6),w=16+Math.random()*28;o.userData.low=i>=22;
    for(let k=0;k<n;k++){const m=new T.Sprite(new T.SpriteMaterial({map:puffTex,transparent:true,depthWrite:false,fog:true,opacity:.95}));
      const sz=w*(.5+Math.random()*.6);m.scale.set(sz,sz,1);m.position.set((Math.random()-.5)*w*1.7,(Math.random()-.3)*w*.45,(Math.random()-.5)*w*.8);o.add(m)}
    if(o.userData.low)o.scale.setScalar(1.7);place(o,-Math.random()*1450);scene.add(o);clouds.push(o)}

  let last=performance.now(),tt=0;
  function frame(now){
    requestAnimationFrame(frame);
    if(document.hidden)return;
    const dt=Math.min(.05,(now-last)/1000);last=now;tt+=dt;
    W.k+=(W.tk-W.k)*Math.min(1,dt*1.5);W.pulsev=Math.max(0,W.pulsev-dt*1.2);W.hitv=Math.max(0,W.hitv-dt*2.2);
    const v=(40+W.k*90)*(1+W.pulsev*.6);
    terrain.material.uniforms.uOff.value+=v*dt;
    for(const o of clouds){o.position.z+=v*dt*(o.userData.low?1:1.25);if(o.position.z>40)place(o,-1400-Math.random()*80)
      const z=o.position.z;if(!o.userData.low)o.children.forEach(m=>m.material.opacity=.95*Math.min(1,Math.max(0,(20-z)/50)))}
    cam.position.set(Math.sin(tt*.13)*14,6+Math.sin(tt*.21)*4,20);
    cam.lookAt(Math.sin(tt*.13+.6)*10,-14+Math.sin(tt*.17)*3,-60);cam.rotateZ(Math.sin(tt*.13)*-.05);
    const u=comp.uniforms;u.time.value=(u.time.value+.61)%100;u.hit.value=W.hitv;
    R.setRenderTarget(rt);R.render(scene,cam);R.setRenderTarget(null);R.render(qs,qc);
  }
  requestAnimationFrame(frame);
}
if(window.THREE)boot();
else{const s=document.createElement('script');s.src='https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';s.onload=boot;document.head.appendChild(s)}
})();
