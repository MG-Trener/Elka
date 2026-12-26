import * as T from 'three'
import {GLTFLoader} from './vendor/loaders/GLTFLoader.js'
import {grow} from './pine.js'
const $=id=>document.getElementById(id)
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
let seed=116
const r=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
const scene=new T.Scene(),camera=new T.OrthographicCamera(-10,10,6,-6,.1,100),clock={value:0}
const stage=$('stage'),renderer=new T.WebGLRenderer({canvas:stage,antialias:true,alpha:true})
const tree=new T.Group();tree.name='ChristmasTreeGroup';scene.add(tree)
const loader=new GLTFLoader()
const [paths,spruce,ruby,parcel,lid,lamp,bg,portraitArt]=await Promise.all([fetch('assets/anchors.json').then(v=>v.json()),...['spruce','ruby','parcel','lid','lamp'].map(n=>loader.loadAsync('assets/'+n+'.glb').then(o=>o.scene)),new T.TextureLoader().loadAsync('assets/village.png'),new T.TextureLoader().loadAsync('assets/portrait.png')])
tree.add(spruce)
const tops=grow(tree,paths,r,clock)
portraitArt.colorSpace=bg.colorSpace=T.SRGBColorSpace;scene.background=bg
const hemi=new T.HemisphereLight(0xfff4e6,0xb4cfff,1.4);scene.add(hemi)
const sun=new T.DirectionalLight(0xffdcac,2.3);sun.position.set(-6,9,4);scene.add(sun)


const V=T.Vector3,PI=Math.PI,tau=2*PI,{sin,cos,exp}=Math
const qa=new URLSearchParams(location.search).has('qa')
let auto=!reduced,quality=innerWidth<650?1:2,mode=0,amount=reduced?0:2,festive=false,focus=null,hover=null,velocity=0,lastMove=-10,time=0
const bgEnv=bg.clone();bgEnv.mapping=T.EquirectangularReflectionMapping;bgEnv.needsUpdate=true
scene.environment=bgEnv;scene.environmentIntensity=1.35
const rim=new T.DirectionalLight(0xbbdbff,2.5);rim.position.set(3,6,-6);scene.add(rim)
function radial(stops){
 let c=document.createElement('canvas');c.width=c.height=128
 let x=c.getContext('2d'),g=x.createRadialGradient(64,64,0,64,64,64)
 for(const [n,a] of stops)g.addColorStop(n,'rgba(255,255,255,'+a+')')
 x.fillStyle=g;x.fillRect(0,0,128,128);return new T.CanvasTexture(c)
}
const haze=radial([[0,1],[.16,.57],[.4,.19],[.75,.038],[1,0]]),soft=radial([[0,1],[.52,.71],[1,0]])
function glow(parent,p,w,h,color,alpha,shadow=false){
 const b=new T.Sprite(new T.SpriteMaterial({color,map:shadow?soft:haze,transparent:true,opacity:alpha,depthWrite:false,blending:shadow?T.NormalBlending:T.AdditiveBlending}))
 b.scale.set(w,h,1);b.position.copy(p);parent.add(b);return b
}
glow(scene,new V(0,.012,0),9.7,1.58,0x0b162e,.86,true)
glow(scene,new V(0,.14,1),11,2.1,0xff9a39,.69)
// Snow clings to the outer needles, thick at the joint, tapering at the end.
let dummy=new T.Object3D(),drift=[],powder=[],faces=[]
for(let i=6;i<tops.length;i+=7){
 if(r()>.73)continue
 let p=tops[i],d=p.clone().setY(0).normalize(),u=d.clone().cross(new V(0,1,0)),w=.44+.55*Math.min(1,p.distanceTo(new V(0,p.y,0))/1.6)
 const base=drift.length/3,normal=new V(0,1,0)
 for(let k=0;k<12;k++){
  const t=k/11
  const mid=p.clone().addScaledVector(d,(t-.91)*.57*w).addScaledVector(u,(r()-.5)*.061*w)
  mid.y+=w*(.036-.16*(1-t)**2+r()*.024)
  const amp=w*(.7+r()*.58)*(1-t*.38)*Math.pow(.001+sin(t*PI),.34)
  const twist=r()*.32
  for(let j=0;j<10;j++){
   let a=j*tau/10+twist
   let bump=1+.17*sin(j*5.37+k*24.29)
   let pt=mid.clone().addScaledVector(u,cos(a)*amp*.124*bump).addScaledVector(normal,sin(a)*amp*.077*bump)
   drift.push(...pt.toArray())
   const f=.87+.13*cos(7*j+3*k)
   powder.push(f,f,f)
   if(k){
    let ix=base+k*10+j,other=base+k*10+(j+1)%10
    faces.push(ix-10,ix,other,ix-10,other,other-10)
   }
  }
 }
}
const capGeo=new T.BufferGeometry()
capGeo.setAttribute('position',new T.Float32BufferAttribute(drift,3))
capGeo.setAttribute('color',new T.Float32BufferAttribute(powder,3))
capGeo.setIndex(faces);capGeo.computeVertexNormals()
tree.add(new T.Mesh(capGeo,new T.MeshStandardMaterial({color:0x99a5bb,roughness:.95,vertexColors:true,side:T.DoubleSide})))
// Choose suspension points from actual tips and keep a buffer between adjacent pendulums.
const baubles=[],targets=[],giftList=[],lamps=[],shade=new T.Color()
const palette=[0xb60815,0x98051c,0xe21d0e,0xffb040,0xffd584,0xffecc5,0x008477,0xbdd8df]
for(let j=0;j<3600 && baubles.length<232;j++){
 const p=tops[Math.floor(r()*tops.length)],dist=Math.hypot(p.x,p.z)
 if(p.y<1.02||p.y>8.55||dist<(8.92-p.y)*.35+.06)continue
 const size=(.082+r()*.076)*Math.min(1.03,(9.6-p.y)*.25+.45)
 const pos=p.clone();pos.y-=size*1.66
 if(baubles.some(o=>o.pos.distanceTo(pos)<(size+o.size)*1.48))continue
 const type=j%12===2?1:j%14===4?2:0
 baubles.push({p,pos,size,type,color:palette[Math.floor(r()*palette.length)],phase:r()*tau,angle:0,v:0,speed:3+r()*2})
}
console.log('Подвесы',baubles.length)
function part(model,name){
 let found;model.traverse(m=>{if(m.material?.name===name)found=m});if(!found)throw Error(name);return found.geometry
}
const batch=(geom,mat,count,parent=tree)=>{
 let b=new T.InstancedMesh(geom,mat,count);b.frustumCulled=false;parent.add(b);return b
}
const spheres=batch(part(ruby,'Ruby'),new T.MeshStandardMaterial({metalness:.52,roughness:.155,envMapIntensity:2.2}),baubles.length)
// Small warm reflections and a row of hand-painted gold dots on selected globes.
spheres.material.onBeforeCompile=s=>{
 s.vertexShader='varying vec2 enamel; varying float motif;\n'+s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nenamel=uv;motif=mod(float(gl_InstanceID),5.);')
 s.fragmentShader='varying vec2 enamel; varying float motif;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
  vec2 v=normal.xy;
  float glint=pow(max(0.,1.-length(v-vec2(-.36,.43))),26.);
  float lamp=pow(max(0.,1.-length(v-vec2(.46,-.4))),16.);
  outgoingLight+=glint*vec3(2.,1.65,1.15)+lamp*vec3(1.,.41,.07);
  if(motif<.5){
   float a=abs(enamel.y-.5);
   float wave=abs(a-.056-.034*sin(enamel.x*75.4));
   outgoingLight+=vec3(.86,.47,.1)*(1.-smoothstep(.005,.014,wave));
  }
  #include <opaque_fragment>`)
}
const hooks=batch(part(ruby,'Gold'),new T.MeshStandardMaterial({color:0xffc462,metalness:.63,roughness:.24}),baubles.length)
const drop=batch(new T.OctahedronGeometry(1,1),new T.MeshStandardMaterial({color:0xffefdf,roughness:.1,metalness:.48,flatShading:true}),baubles.length)
const pinecone=batch(new T.SphereGeometry(1,10,10),new T.MeshStandardMaterial({color:0xd88c2d,roughness:.32,metalness:.65,flatShading:true}),baubles.length)
for(let obj of [spheres,drop,pinecone])targets.push(obj)
const idMaps=[[],[],[]]
function swing(dt,kick){
 let counts=[0,0,0]
 baubles.forEach((o,i)=>{
  let {p,phase,speed,size,type}=o,active=hover===o||focus===o
  o.v+=(.23*sin(time*speed*.57+phase)-(speed*speed)*o.angle-2.1*o.v)*dt+kick*.13
  o.angle=T.MathUtils.clamp(o.angle+o.v*dt,-.24,.24)
  dummy.rotation.set(0,Math.atan2(p.x,p.z),o.angle+(active?.08*sin(time*5):0))
  const k=size*(active?1.12:1)
  dummy.position.set(0,-k*1.66,0).applyQuaternion(dummy.quaternion).add(p);o.pos.copy(dummy.position)
  dummy.scale.setScalar(k);dummy.updateMatrix();hooks.setMatrixAt(i,dummy.matrix)
  const j=counts[type]++,mesh=targets[type];idMaps[type][j]=o
  if(type){dummy.scale.set(k*(type===1?.5:.78),k*1.19,k*.71);dummy.position.y-=.19*k;dummy.updateMatrix()}
  mesh.setMatrixAt(j,dummy.matrix)
  if(!type)mesh.setColorAt(j,shade.set(o.color).multiplyScalar(active?2.3:1))
 })
 counts.forEach((n,i)=>{targets[i].count=n;targets[i].instanceMatrix.needsUpdate=true})
 spheres.instanceColor.needsUpdate=true;hooks.instanceMatrix.needsUpdate=true
}
swing(0,0)
const highlight=glow(tree,new V(),.83,.83,0xffac39,.6);highlight.visible=false
// Eight bevelled rays, duplicated at right angles for the edge-on view.
const star=new T.Group();star.position.y=9.02;tree.add(star)
for(let side=0;side<2;side++){
 let pos=[],col=[]
 for(let i=0;i<16;i++){
  const v=j=>{let a=j*PI/8,w=j%2?.117:j%4?.296:.468;return [w*sin(a),w*cos(a),0]}
  for(let sign of [-1,1]){
   pos.push(0,0,sign*.147,...v(i),...v(i+1))
   col.push(1,1,.87,1,i%2?.36:.89,i%2?.033:.44,1,i%2?.23:.74,.09)
  }
 }
 let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('color',new T.Float32BufferAttribute(col,3))
 let m=new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}));m.rotation.y=side*PI/2;star.add(m)
}
const halo=glow(star,new V(),2.05,2.05,0xffab36,.88)
glow(star,new V(),.61,.61,0xffeea7,1)
const lights=[],strand=new T.Group();tree.add(strand)
for(let loop=0;loop<16;loop++){
 const n=185-loop*10,wire=[]
 for(let i=0;i<=n;i++){
  let a=tau*i/n+loop*1.9
  let y=.86+.486*loop+.118*sin((4+loop%4)*a+loop)+.028*r()+.089*cos(4*a+loop)+.063*sin(a)
  let radius=(8.93-y)*.36+.078+.15*sin(a*9+loop)+.023*r()
  const pt=new V(sin(a)*radius,y,cos(a)*radius)
  wire.push(pt)
  lights.push(...pt.toArray())
 }
 strand.add(new T.Line(new T.BufferGeometry().setFromPoints(wire),new T.LineBasicMaterial({color:0x685433,transparent:true,opacity:.44})))
}
for(let i=0;i<520;i++)lights.push(...tops[Math.floor(r()*tops.length)].toArray())
const lightGeo=new T.BufferGeometry();lightGeo.setAttribute('position',new T.Float32BufferAttribute(lights,3))
const bulbs=new T.Points(lightGeo,new T.ShaderMaterial({
 transparent:true,depthWrite:false,blending:T.AdditiveBlending,
 uniforms:{t:clock,style:{value:0},unit:{value:42},gain:{value:.84}},
 vertexShader:`
 uniform float t,unit,gain;uniform int style;varying vec3 light;varying float power;
 void main(){
 float a=float(gl_VertexID);float n=fract(sin(a*62.21)*346.98);
 power=.72+.28*sin(n*8.+t*(1.+n*3.));
 light=vec3(1.,.41+.24*n,.095+n*.21);
 if(style==2||(style==1&&n<.32))light=.55+.45*cos(6.28*n*4.+vec3(0.,2.,4.));
 if(style==3)power=.18+.82*pow(.5+.5*sin(a*.13-t*4.),3.);
 if(style==4)power=.25+1.35*pow(.5+.5*cos(t*3.+n*92.),16.);
 if(style==5)power=.65+.35*cos(t*1.5);
 if(style==6)power=.83;
 power*=gain;gl_PointSize=unit*(.29+.21*n);
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec3 light;varying float power;void main(){
 float d=length(gl_PointCoord-.5)*2.;
 float h=exp(-d*5.)*.69+exp(-d*d*48.)*.45;
 gl_FragColor=vec4((light*h+vec3(1.,.83,.47)*(1.-smoothstep(.034,.129,d))*1.67)*power,1.);}`
}));tree.add(bulbs)
function resize(){
 let ratio=innerWidth/innerHeight,H=Math.max(11.78,7.7/ratio,innerHeight<690?12.38:innerHeight<860?11.96:0);stationary.scale.x=Math.min(1,(H*ratio-0.54)/9.8)
 camera.left=-H*ratio/2;camera.right=-camera.left;camera.top=H/2;camera.bottom=-H/2
 camera.position.set(0,7.58,25);camera.lookAt(0,4.32,0);camera.updateProjectionMatrix()
 renderer.setPixelRatio(Math.min(devicePixelRatio,[.76,1,1.45,2][quality]))
 renderer.setSize(innerWidth,innerHeight)
 bulbs.material.uniforms.unit.value=stage.height/H
  const u=world.material.uniforms
 u.art.value=ratio<.85?portraitArt:bg
 u.phone.value=ratio<.85?1:0
 u.crop.value=ratio/(ratio<.85?852/1846:1672/941)
snow.material.uniforms.dpi.value=renderer.getPixelRatio()
}


// Parcels stay in world space. Each lid has its own hinge and local light.
// Printed wrapping paper with tiny foiled stars and fine grain.
function paperMap(){
 const c=document.createElement('canvas');c.width=c.height=256
 const x=c.getContext('2d');x.fillStyle='#d9cbbb';x.fillRect(0,0,256,256)
 for(let j=0;j<24;j++)for(let i=0;i<12;i++){
  let a=(i+.25+(j%2)*.5)*256/12,b=(j+.5)*256/24
  x.fillStyle='#fffceb';x.beginPath()
  for(let k=0;k<8;k++){let l=k%2?1:4;x.lineTo(a+cos(k*PI/4)*l,b+sin(k*PI/4)*l)}
  x.fill()
 }
 const m=new T.CanvasTexture(c);m.colorSpace=T.SRGBColorSpace;return m
}
const foil=paperMap(),stationary=new T.Group();scene.add(stationary)
const wraps=[0x910b1c,0x045043,0xcb853f,0xb11b20,0xf0d09b,0x581628,0x28666a]
function gift(x,z,w,h,i){
 const root=new T.Group(),box=parcel.clone(),top=lid.clone()
 root.add(box,top);stationary.add(root)
 root.position.set(x,0,z);root.rotation.y=(r()-.5)*.78;root.scale.set(w,h,w*.84)
 let item={root,top,open:0,goal:0,id:giftList.length+1}
 root.traverse(m=>{
  if(!m.isMesh)return
  m.material=m.material.clone()
  if(m.material.name==='Paper'){m.material.color.set(wraps[i]);m.material.roughness=.64;m.material.color.multiplyScalar(.76);if(i%2===0)m.material.map=foil}
  else{m.material.color.set(i===4||i===2?0xac0d23:0xffc578);m.material.metalness=.64}
  m.userData.item=item;targets.push(m)
 })
 item.aura=glow(stationary,new V(x,h,z+.16),2*w,2*h,0xffaa3b,0)
 glow(stationary,new V(x,-.016,z),w*2.14,h*.46,0x160d1b,.86,true)
 giftList.push(item)
}
const rows=[
 [-4.56,1.52,.56,.43,1],[-3.4,1.42,1,.93,0],[-2.48,1.84,.72,.64,4],[-1.67,2.05,.67,.97,1],[-.91,2.17,.72,.76,2],[.01,2.22,.83,.76,5],[.87,2.18,.68,.62,1],[1.77,1.98,.77,.87,0],[2.65,1.85,.84,.64,4],[3.63,1.4,.94,1.08,0],[4.48,1.36,.56,.54,1],
 [-3.75,2.31,.59,.42,2],[-3.04,2.56,.57,.56,3],[-2.4,2.64,.53,.39,1],[-1.16,3.16,.76,.61,0],[-.42,3.27,.57,.48,4],[.32,3.32,.77,.54,1],[1.03,3.16,.52,.48,3],[2.36,2.8,.65,.6,5],[3.12,2.49,.62,.48,1],[3.86,2.25,.61,.64,2]
]
rows.forEach(a=>gift(...a))
for(const [x,z,h] of [[-4.17,2.04,.88],[-1.88,3.02,.66],[.03,1.65,1.03],[1.75,2.93,.74],[4.34,2.17,.91]]){
 let m=lamp.clone();m.scale.setScalar(h);m.position.set(x,0,z);stationary.add(m)
 let p=new V(x,h*.46,z+.36),light=new T.PointLight(0xff9e3e,2.1,2.55)
 light.position.copy(p);stationary.add(light)
 const aura=glow(stationary,p,1.89,2.31,0xff9522,.96)
 glow(stationary,new V(x,0,z),3.88,.91,0xffb257,.84)
 glow(stationary,new V(x,0,z),1.64,.27,0xffffb0,.78)
 lamps.push({aura,light})
}
function presents(dt){
 giftList.forEach(g=>{
  g.open=T.MathUtils.damp(g.open,g.goal,6.5,dt)
  g.root.position.y=T.MathUtils.damp(g.root.position.y,hover===g?.078:0,10,dt)
  g.top.position.y=g.open*.56;g.top.rotation.z=g.open*-.24
  g.top.rotation.y=g.open*.18+(hover===g?.032*sin(time*6):0)
  g.aura.material.opacity=g.open*.91+(hover===g?.34:0)
 })
 lamps.forEach(({aura,light},i)=>{
  let f=.87+.074*sin(i*3+time*8)+.045*cos(i+time*16)
  light.intensity=f*1.39;aura.material.opacity=f
 })
}
// The distant village is a separate layer, so zoom does not rotate the horizon.
const world=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
 depthWrite:false,depthTest:false,uniforms:{art:{value:bg},phone:{value:0},crop:{value:1},t:clock,flash:{value:0},shift:{value:0}},
 vertexShader:`varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,.9999,1.);}`,
 fragmentShader:`uniform sampler2D art;uniform float t,phone,crop,flash,shift;varying vec2 st;
 void main(){
 vec2 p=(st-.5)*vec2(min(1.,crop),min(1.,1./crop))+.5;
 p.x+=shift*(1.-p.y)*(.5-abs(st.x-.5));
 float x=p.x,y=p.y;
 float sy=y+phone*.107;
 float smoke=exp(-pow(abs(x-.824-.062*phone-(sy-.66)*.33)*33.,2.))*smoothstep(.66,.731,sy)*(1.-smoothstep(.77,.86,sy));
 vec2 uv=p+smoke*vec2(sin(57.*y-t*1.2)*.009,sin(25.*y-t*.48)*.021);
 vec3 c=texture2D(art,uv).rgb;
  float streak=mod(t+4.,27.);
 vec2 meteor=vec2(.25+.14*streak,.93-.115*streak);
 vec2 delta=p-meteor;
 float tangent=dot(delta,vec2(.77,-.63));
 float across=abs(dot(delta,vec2(.63,.77)));
 if(streak<1.47)c+=vec3(.66,.79,1.)*exp(-across*1100.-abs(tangent)*44.)*sin(streak*2.137)*step(tangent,.003);
 float band=.737+.045*sin(10.*x+t*.22)+.022*sin(x*21.-t*.3);
 float veil=exp(-abs(y-band)*18.)*(.62+.29*sin(x*65.+sin(32.*x+t)*2.+t*.72)+.09*sin(x*331.+t*2.));
 c+=vec3(.002,.065,.059)*veil*(.55+.35*sin(x*8.+t*.39));
 c+=smoke*vec3(.052,.066,.09)*(.5+.5*sin(y*98.-t*1.7));
 if(y>.69&&c.r>.23&&c.r<c.b*.81&&smoke<.001)c*=1.+.31*sin(2.*t+floor(x*812.)+floor(y*531.));
 if(y<.56&&c.r>c.b*2.)c*=1.+.128*sin(t*2.+x*149.);
 c+=vec3(.122,.03,.004)*exp(-9.*abs(st.x-.5)-18.*abs(st.y-.14));c*=1.-.34*pow(length(st-.5)*1.42,3.);
 c+=vec3(.083,.044,.022)*flash*(smoothstep(.53,.88,y)+.46*(1.-smoothstep(.11,.39,y)));
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`
}))
world.frustumCulled=false;world.renderOrder=-999;scene.background=null;scene.add(world)
const field=new T.BufferGeometry()
field.setAttribute('position',new T.Float32BufferAttribute(Array.from({length:15300},()=>r()),3))
const snow=new T.Points(field,new T.ShaderMaterial({
 transparent:true,depthWrite:false,uniforms:{t:clock,dpi:{value:1}},
 vertexShader:`uniform float t,dpi;varying float a;void main(){
 float z=position.z;float speed=.024+.07*z;
 float x=position.x+.016*sin(t*1.2+position.y*12.)+.031*sin(.39*t+position.z*2.)+speed*t*.18;
 float y=position.y-speed*t*(.66+.55*position.x);
 gl_Position=vec4(fract(vec2(x,y))*2.06-1.03,z>.71?-.8:.66,1.);
 gl_PointSize=dpi*(1.3+z*z*4.3+pow(z,28.)*8.);
 a=.34+.56*z-.75*pow(z,12.);}`,
 fragmentShader:`varying float a;void main(){float r=length(gl_PointCoord-.5);gl_FragColor=vec4(.9,.95,1.,a*(1.-smoothstep(.03,.5,r)));}`
}));snow.frustumCulled=false;snow.renderOrder=20;scene.add(snow)
const rockets=[]
let nextShow=10,burst=0
function launch(){
 const x=(r()>.5?1:-1)*camera.right*(.49+r()*.3),y=6.37+1.45*r()
 const color=[0xffba64,0xff7483,0x75eaff,0xffe5aa][Math.floor(r()*4)]
 let dots=new T.BufferGeometry(),v=[],count=105
 dots.setAttribute('position',new T.Float32BufferAttribute(new Float32Array(count*5*3),3))
 for(let i=0;i<count;i++){
  let a=r()*tau,k=.38+r()*1.58;v.push([cos(a)*k,sin(a)*k])
 }
 const obj=new T.Points(dots,new T.PointsMaterial({color,size:Math.max(5,innerHeight*.012),map:haze,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
 obj.frustumCulled=false;scene.add(obj);rockets.push({obj,x,y,v,age:0})
}
function show(dt){
 if(festive&&time>nextShow){launch();nextShow=time+1.35+r()*2}
 burst*=exp(-dt*4.7)
 for(let i=rockets.length-1;i>=0;i--){
  let o=rockets[i];o.age+=dt;let t=o.age-.8
  if(t>=0&&!o.lit){o.lit=true;burst=1;sfx('boom')}
  let p=o.obj.geometry.attributes.position
  o.v.forEach(([u,v],j)=>{
   for(let k=0;k<5;k++){
    let d=t-k*.018,b=1-exp(-2.5*d)
    p.setXYZ(j*5+k,d<0?o.x+.012*u:o.x+b*u,d<0?o.y+d*3.6-.004*j:o.y+b*v-d*d*.86,-6)
   }
  });p.needsUpdate=true;o.obj.geometry.setDrawRange(0,t<0?18:525);o.obj.material.opacity=t<0?.27:Math.max(0,1-t*.72)
  if(t>1.5){scene.remove(o.obj);o.obj.geometry.dispose();o.obj.material.dispose();rockets.splice(i,1)}
 }
 world.material.uniforms.flash.value=burst
}




// The soundtrack and short interactive effects share the user-controlled mix.
let audio,master,muted=true,noise,loadingScore=false,stopTimer
const volume=document.createElement('input')
volume.type='range'
volume.min=0
volume.max=100
volume.value=73
volume.setAttribute('aria-label','Громкость')
volume.hidden=true
function setVolume(){
 if(!audio)return
 master.gain.setTargetAtTime(muted?0:Math.pow(volume.value/100,1.5)*.94,audio.currentTime,.06)
}
volume.oninput=()=>{setVolume();wake()}
let score=null
// A short equal-power splice preserves the opening downbeat on each repeat.
async function loadRecording(){
 if(score||loadingScore)return
 loadingScore=true
 const path='assets/winter-01.mp3'
 const wait=setTimeout(()=>{if(!muted)toast('Загружаем музыку…')},900)
 try{
  const result=await fetch(path)
  if(!result.ok)throw Error('audio')
  const data=await audio.decodeAudioData(await result.arrayBuffer())
  const overlap=Math.min(Math.round(data.sampleRate*.31),Math.floor(data.length/8))
  const end=data.length-overlap
  for(let ch=0;ch<data.numberOfChannels;ch++){
   const a=data.getChannelData(ch)
   for(let i=0;i<overlap;i++){
    const angle=i/(overlap-1)*Math.PI/2
    a[end+i]=a[end+i]*Math.cos(angle)+a[i]*Math.sin(angle)
   }
  }
  const source=audio.createBufferSource()
  source.buffer=data
  source.loop=true
  source.loopStart=overlap/data.sampleRate
  source.loopEnd=data.duration
  const mix=audio.createGain()
  mix.gain.setValueAtTime(0,audio.currentTime)
  source.connect(mix).connect(master)
  mix.gain.linearRampToValueAtTime(.94,audio.currentTime+.18)
  source.start()
  score=source
  if(!muted)toast('♫  Сияние зимней ночи')
 }catch{
  muted=true
  volume.hidden=true
  setVolume()
  sync()
  toast('Не удалось загрузить музыку. Нажмите на звук ещё раз.')
 }finally{loadingScore=false;clearTimeout(wait)}
}
function tone(freq,len,level,delay=0,kind='sine'){
 if(muted)return
 let n=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime+delay
 n.type=kind;n.frequency.value=freq;g.gain.setValueAtTime(.00001,t);g.gain.exponentialRampToValueAtTime(level,t+.018);g.gain.exponentialRampToValueAtTime(.00001,t+len)
 n.connect(g).connect(master);n.start(t);n.stop(t+len+.05)
}
function hiss(cut,level,len,loop=false){
 const n=audio.createBufferSource(),filter=audio.createBiquadFilter(),g=audio.createGain()
 n.buffer=noise;n.loop=loop;filter.frequency.value=cut;g.gain.value=level
 if(!loop){g.gain.exponentialRampToValueAtTime(.00001,audio.currentTime+len);}
 n.connect(filter).connect(g).connect(master);n.start();if(!loop)n.stop(audio.currentTime+len)
}
function sfx(name){
 if(muted)return
 if(name==='boom'){hiss(180,.72,2);tone(55,.84,.089);return}
 ;(name==='open'?[660,831,988,1319]:[1046,1568]).forEach((n,i)=>tone(n,1.35,.045,i*.103))
}
function sound(){
 if(!audio){
  audio=new AudioContext();master=audio.createGain();master.connect(audio.destination)
  noise=audio.createBuffer(1,audio.sampleRate*3,audio.sampleRate)
  const a=noise.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=r()*2-1
  master.gain.value=0
  hiss(410,.012,0,true)
 }
 clearTimeout(stopTimer)
 muted=!muted
 volume.hidden=muted
 if(!muted){audio.resume();loadRecording()}
 else stopTimer=setTimeout(()=>{if(muted)audio.suspend()},350)
 setVolume()
 sync()
}
const icons={
 sound:'M3 9h4l5-4v14l-5-4H3z M16 8q4 4 0 8 M19 5q7 7 0 14',
 mute:'M3 9h4l5-4v14l-5-4H3z M16 10l5 5m0-5-5 5',
 full:'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5',
 back:'M3 11a9 9 0 1 1 3 8M3 5v6h6',
 play:'M7 4v16l13-8z',pause:'M8 5v14M16 5v14',
 snow:'M12 2v20M9 4l3 3 3-3M9 20l3-3 3 3M3 7l18 10M3 10l4-1-1-4m12 14-1-4 4-1M3 17 21 7M3 14l4 1-1 4M18 5l-1 4 4 1',
 light:'M2 5q10 7 20 0M6 8v3m-2 2a2 2 0 1 0 4 0 2 2 0 1 0-4 0M18 8v3m-2 2a2 2 0 1 0 4 0 2 2 0 1 0-4 0M12 9v6m-2 2a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
 fire:'M11 14q-4 1-5 8m7-8q3 3 2 7M12 2v5M5 4l4 4m-7 3h5m10 0h5M19 4l-4 4M3 17l5-3m9 0 4 3M12 10v1',
 tune:'M3 6h10m4 0h4M3 12h4m4 0h10M3 18h9m4 0h5M13 6a2 2 0 1 0 4 0 2 2 0 1 0-4 0M7 12a2 2 0 1 0 4 0 2 2 0 1 0-4 0M12 18a2 2 0 1 0 4 0 2 2 0 1 0-4 0'
}
const bar=document.querySelector('nav'),panel=$('panel'),hud=$('hud')
let timeout,fade,menu='',zoom=1,oldZoom=1,pan=new V(),panGoal=new V()
function wake(){
 hud.classList.remove('off');clearTimeout(fade)
 if(!menu&&!reduced)fade=setTimeout(()=>{if(!bar.matches(':hover')&&!panel.matches(':hover'))hud.classList.add('off')},5000)
}
function toast(s){$('toast').textContent=s;$('toast').classList.add('visible');clearTimeout(timeout);timeout=setTimeout(()=>$('toast').classList.remove('visible'),2800);wake()}
function button(id,fn,host=bar){
 let b=document.createElement('button');host.append(b);b.id=id;b.onclick=()=>{if(!['light','snow','tune','fire'].includes(id))close();fn();wake()}
}
function label(id,svg,name,on=false){
 let b=$(id);b.innerHTML='<svg viewBox="0 0 24 24"><path d="'+icons[svg]+'"/></svg>'
 b.setAttribute('aria-label',name);b.classList.toggle('on',on)
}
function sync(){
 label('sound',muted?'mute':'sound',muted?'Включить музыку':'Выключить музыку',!muted)
 label('full','full',document.fullscreenElement?'Выйти из полного экрана':'На весь экран')
 label('spin',auto?'pause':'play',auto?'Остановить вращение':'Включить вращение',auto)
 label('light','light','Гирлянды',menu==='light')
 label('snow','snow','Снегопад',menu==='snow')
 label('fire','fire','Салют',festive||menu==='fire')
 label('tune','tune','Качество графики',menu==='tune')
 label('home','back','Общий вид')
}
function close(){panel.hidden=true;menu='';sync();wake()}
function choose(id,title,options,chosen,fn){
 if(menu===id)return close()
 menu=id;sync();panel.hidden=false;panel.innerHTML='<h2>'+title+'</h2>'
 options.forEach((s,i)=>{
  const b=document.createElement('button');b.textContent=s;b.classList.toggle('on',i===chosen);b.onclick=()=>{fn(i);close()};panel.append(b)
 })
}
function home(){focus=null;panGoal.set(0,0,0);zoom=1;velocity=0;lastMove=-10;highlight.visible=false}
function toggle(){if(focus)home();auto=!auto;velocity=0;lastMove=-10;sync()}
button('sound',sound,$('left'))
$('left').append(volume)
button('full',async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{toast('Полный экран недоступен в этом браузере')}},$('right'))
document.onfullscreenchange=sync
button('spin',toggle)
button('home',home)
bar.append(document.createElement('i'))
button('light',()=>choose('light','Гирлянды',['Тёплое золото','Новогодняя классика','Разноцветная','Бегущие огни','Звёздное мерцание','Мягкое дыхание','Постоянный свет'],mode,i=>mode=i))
button('snow',()=>choose('snow','Снегопад',['Без снега','Лёгкий','Обычный','Сильный'],amount,i=>amount=i))
button('fire',()=>choose('fire','Салют',['Запустить залп',festive?'Остановить праздник':'Праздничный режим'],-1,i=>{
 if(i){festive=!festive;nextShow=time+.82}
 if(!i||festive){launch();if(!i){setTimeout(launch,530);setTimeout(launch,1090)}}
}))
button('tune',()=>choose('tune','Качество графики',['Низкое','Среднее','Высокое','Ультра'],quality,i=>{quality=i;resize()}))
sync();wake()
const ray=new T.Raycaster(),mouse=new T.Vector2(),pointers=new Map()
let origin,drag=false,oldDist=0,prevX=0,prevT=0
function pick(e){
 mouse.set(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2)
 ray.setFromCamera(mouse,camera)
 const hits=ray.intersectObjects(targets,false)
 for(let h of hits){
  if(h.object.userData.item)return h.object.userData.item
  if(h.point.z>-.01)return idMaps[targets.indexOf(h.object)][h.instanceId]
 }
 return null
}
const wishes=['Пусть дома всегда ждут хорошие новости.','Пусть в новом году сбудется давняя мечта!','Больше тёплых вечеров с близкими.','Пусть на любимое дело всегда хватает времени.','Пусть этот год запомнится путешествиями.','Здоровья и радости всей семье!','Пусть каждый день приносит повод улыбнуться.']
function activate(o){
 if(o?.root){
  o.goal=1-o.goal
  if(o.goal){sfx('open');toast(wishes[(o.id-1)%wishes.length])}
  stage.dispatchEvent(new CustomEvent('gift',{detail:{index:o.id,opened:!!o.goal}}))
 }else if(o&&focus!==o){
  if(!focus)oldZoom=zoom
  focus=o;velocity=0;zoom=3.45;sfx('glass')
  panGoal.copy(tree.localToWorld(o.pos.clone()));panGoal.y-=4.32;panGoal.y-=.13*panGoal.z;panGoal.z=0
  stage.dispatchEvent(new CustomEvent('ornament',{detail:{index:baubles.indexOf(o)}}))
 }else if(focus){focus=null;zoom=oldZoom;panGoal.set(0,0,0);lastMove=time}
}
function scale(f){zoom=T.MathUtils.clamp(zoom*f,1,4.6);if(zoom<=1)home()}
function distance(){let [a,b]=pointers.values();return Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)}
stage.onwheel=e=>{e.preventDefault();scale(exp(-e.deltaY*.0012));wake()}
stage.onpointerdown=e=>{
 if(e.button!==0)return
 if(menu){close();return}
 stage.setPointerCapture(e.pointerId);pointers.set(e.pointerId,e)
 prevX=e.clientX;prevT=e.timeStamp;origin=e;drag=pointers.size>1;velocity=0
 if(drag)oldDist=distance()
}
stage.onpointermove=e=>{
 if(!pointers.has(e.pointerId)){
  if(e.pointerType==='mouse'){hover=pick(e);stage.style.cursor=hover?'pointer':'grab'}
  return
 }
 pointers.set(e.pointerId,e)
 if(pointers.size>1){let d=distance();if(oldDist)scale(d/oldDist);oldDist=d;return}
 if(!drag&&Math.hypot(e.clientX-origin.clientX,e.clientY-origin.clientY)>5)drag=true
 if(drag){
  focus=null;hover=null;panGoal.set(0,0,0);stage.style.cursor='grabbing'
  let da=(e.clientX-prevX)*5.4/innerHeight/camera.zoom
  tree.rotation.y+=da;velocity=T.MathUtils.clamp(da*1000/Math.max(12,e.timeStamp-prevT),-3,3)
  lastMove=time;prevX=e.clientX;prevT=e.timeStamp
 }
}
stage.onpointerup=stage.onpointercancel=e=>{
 if(!pointers.delete(e.pointerId))return
 if(!drag&&e.type==='pointerup')activate(pick(e))
 if(pointers.size){prevX=pointers.values().next().value.clientX;prevT=e.timeStamp}
 else{stage.style.cursor='grab';if(drag)lastMove=time;if(e.timeStamp-prevT>110)velocity=0}
}
stage.onpointerleave=()=>hover=null
window.addEventListener('pointermove',wake);window.addEventListener('pointerdown',wake)
window.addEventListener('keydown',e=>{
 wake();if(e.key==='F3'){e.preventDefault();$('debug').hidden=!$('debug').hidden}
 if(e.key==='Escape'){close();home()}
 if(e.code==='Space'&&e.target===document.body){e.preventDefault();toggle()}
 if(e.key==='ArrowRight'||e.key==='ArrowLeft'){home();tree.rotation.y+=e.key==='ArrowRight'?.14:-.14;lastMove=time}
})
document.onvisibilitychange=()=>{if(audio){if(document.hidden)audio.suspend();else if(!muted)audio.resume()}}
let before=0,frames=0,start=0,prevVelocity=0
function render(dt){
 time+=dt;clock.value=reduced?0:time
 if(!focus&&!pointers.size){
  const goal=auto&&time-lastMove>8?tau/105:0
  velocity=T.MathUtils.damp(velocity,goal,goal?2.2:4.4,dt)
  tree.rotation.y+=velocity*dt
 }
 swing(dt,velocity-prevVelocity);prevVelocity=velocity
 const active=focus||(hover?.p?hover:null)
 highlight.visible=!!active;if(active)highlight.position.copy(active.pos).addScaledVector(active.pos.clone().setY(0).normalize(),.14)
 camera.zoom=T.MathUtils.damp(camera.zoom,zoom,7,dt)
 pan.lerp(panGoal,1-exp(-7*dt))
 camera.position.set(pan.x,7.58+pan.y,25);camera.updateProjectionMatrix()
 bulbs.material.uniforms.unit.value=stage.height/2/camera.top*camera.zoom
 bulbs.material.uniforms.style.value=festive?3:mode
 bulbs.material.uniforms.gain.value=.84+burst*.44
 halo.material.opacity=.84+.16*cos(clock.value*2.3)+burst
 world.material.uniforms.shift.value=.002*sin(tree.rotation.y)+pan.x*.013
 field.setDrawRange(0,Math.round([0,310,960,2460][amount]*[.58,.82,1,1.65][quality]))
 presents(dt);show(dt)
 renderer.render(scene,camera)
}
function frame(ms){
 if(!document.hidden){
  render(Math.min((ms-before)/1000,.07));frames++
  if(ms-start>=1000){
   const {render:d,memory:m}=renderer.info
   $('debug').textContent=(frames*1000/(ms-start)).toFixed(1)+' FPS · '+((ms-start)/frames).toFixed(1)+' мс\nВызовы '+d.calls+' · Треугольники '+d.triangles+'\nТекстуры '+m.textures+' · Геометрии '+m.geometries+'\n'+['Низкое','Среднее','Высокое','Ультра'][quality]
   start=ms;frames=0
  }
 }
 before=ms;requestAnimationFrame(frame)
}
resize();window.onresize=resize
if(qa)window.snap=(a,dt=0)=>{tree.rotation.y=a;render(dt);return {angle:tree.rotation.y,zoom:camera.zoom,open:giftList.filter(g=>g.goal).length,focus:!!focus,auto,mode,amount,quality}}
render(0);$('loading').remove()
if(!qa)requestAnimationFrame(frame)







