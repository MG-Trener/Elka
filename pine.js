import * as T from 'three'
const V=T.Vector3
// Draw forked side shoots with individual needles into a mipmapped atlas.
function shoot(r,snow){
 const c=document.createElement('canvas');c.width=384;c.height=512
 const ctx=c.getContext('2d')
 function stroke(x,y,X,Y,color,w){
  ctx.strokeStyle=color;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(X,Y);ctx.stroke()
 }
 function sprig(x,y,X,Y){
  stroke(x,y,X,Y,'#635339',5)
  for(let i=0;i<260;i++){
   let t=i/260,px=x+t*(X-x),py=y+t*(Y-y)
   let a=Math.atan2(Y-y,X-x)+(i%2?1:-1)*(.19+r()*1.23)
   let l=(11+r()*23)*(1.1-.25*t)
   let col=18+24*t+r()*28
   stroke(px,py,px+Math.cos(a)*l,py+Math.sin(a)*l,'hsl('+(86+r()*75)+',42%,'+col+'%)',1.5+2*r())
  }
 }
 stroke(192,512,192,44,'#7a6339',10)
 for(let j=0;j<14;j++){
  const s=j%2?1:-1,t=j/14
  sprig(192,505-334*t,192+s*(130-83*t)*(r()*.24+.82),344-277*t+r()*23)
 }
 sprig(192,256,198,36)
 if(snow){
  for(let i=0;i<600;i++){
   let t=r(),x=194+Math.sin(t*14)*11+(r()-.5)*(120-85*t),y=450-377*t
   let radius=(6+22*r())*(1-.48*t)
   ctx.fillStyle='hsl(217,45%,'+(58+18*t+16*r()-((x-192)*.13))+'%)'
   ctx.beginPath();ctx.arc(x,y,radius,0,7);ctx.fill()
  }
 }
 let tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;return tex
}
export function grow(tree,paths,r,clock){
 const positions=[[],[]],colors=[[],[]],uv=[[],[]],indices=[[],[]],tops=[]
 const up=new V(0,1,0)
 function frond(a,b,w,tilt,light,snow){
  let axis=b.clone().sub(a).normalize(),side=axis.clone().cross(up).normalize().applyAxisAngle(axis,tilt).multiplyScalar(w)
  const k=+snow,P=positions[k],I=indices[k],C=colors[k],U=uv[k],base=P.length/3
  for(let j=0;j<3;j++){
   let p=a.clone().lerp(b,j/2);p.y+=j===1?.037:0
   let f=light*(.54+j*.29)
   for(let s of [-1,1]){
    P.push(...p.clone().addScaledVector(side,s).toArray());U.push((s+1)/2,j/2)
    C.push(f*(snow?1.13:.224),f*(snow?1.16:.19),f*(snow?1.28:.16))
   }
   if(j){let n=base+j*2;I.push(n-2,n-1,n,n,n-1,n+1)}
  }
 }
 for(let points of paths){
  let line=points.map(a=>new V(...a)),end=line[10],dir=end.clone().setY(0).normalize(),right=dir.clone().cross(up)
  let len=end.clone().setY(0).length(),size=Math.min(1,.25+len*.56),frost=r()<.58
  for(let i=2;i<=10;i++){
   let center=line[i],strength=(.16+i*i*.007)*(.65+r()*.55)
   for(let s of [-1,1]){
    let span=(.22+r()*.34)*size*(1.34-i*.059)
    let tip=center.clone().addScaledVector(dir,(.19+r()*.32)*size).addScaledVector(right,s*span)
    tip.y+=(r()*.28-.29)*size
    frond(center,tip,.21*size,s*(.34+r()*.9),strength,false)
    let low=tip.clone().addScaledVector(dir,.09*size).addScaledVector(up,-.19*size)
    frond(center,low,.17*size,-s*.7,strength*.7,false)
    if(i>=8)tops.push(tip)
   }
   let tip=center.clone().addScaledVector(dir,.52*size)
   tip.y+=size*(.04+r()*.26)
   frond(center,tip,.208*size,(r()-.5)*2.7,strength,false)
   if(i>=6&&frost&&r()<.79){
    tip.y+=.064;frond(center.clone().addScaledVector(up,.047),tip,.235*size,(r()-.5)*2.7,.9+r()*.34,true)
   }
   if(i===10)tops.push(tip)
  }
 }
 for(let k=0;k<2;k++){
  const geo=new T.BufferGeometry()
  for(const [n,a,count] of [['position',positions,3],['uv',uv,2],['color',colors,3]])geo.setAttribute(n,new T.Float32BufferAttribute(a[k],count))
  geo.setIndex(indices[k])
  const m=new T.MeshBasicMaterial({map:shoot(r,k),vertexColors:true,alphaTest:.44,side:T.DoubleSide})
  m.onBeforeCompile=s=>{
   s.uniforms.time=clock;s.vertexShader='uniform float time;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   vec3 transformed=position;
   float wind=sin(time*1.6+position.y*2.+position.z)*.014+sin(time*2.7+position.x)*.008;
   transformed.x+=wind*uv.y;transformed.y+=wind*.5*uv.y;`)
  }
  const mesh=new T.Mesh(geo,m);mesh.name=k?'Иней':'Побеги';tree.add(mesh)
 }
 return tops
}


