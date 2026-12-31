// Editable demonstration data, not measured material constants.
export const materials=[
  {name:'목재',color:'#f0ad61',density:600,bounce:.24,friction:.32},
  {name:'고무',color:'#4bd7bb',density:1100,bounce:.8,friction:.65},
  {name:'강철',color:'#90aee2',density:7800,bounce:.14,friction:.19}
]
export const box=(index,x,y,z,vx=0)=>({
  ...materials[index],size:[1,1,1],p:[x,y,z],v:[vx,0,0]
})
export const scenes=[
  {name:'낙하',gravity:9.81,bodies:[box(1,0,2.5,0)]},
  {name:'쌓기',gravity:9.81,bodies:[box(2,0,.5,0),box(0,0,1.5,0),box(1,0,3.25,0)]},
  {name:'밀기',gravity:9.81,bodies:[box(0,-2,.5,0,4),box(1,.2,.5,0)]}
]

export function stackAbove(bodies,index) {
  const a=bodies[index], [x,,z]=a.p
  let y=0
  for (const b of bodies) {
    if (Math.abs(x-b.p[0])<(1+b.size[0])/2 && Math.abs(z-b.p[2])<(1+b.size[2])/2)
      y=Math.max(y,b.p[1]+b.size[1]/2)
  }
  return box(0,x,y+.5,z)
}

// Orthographic projection. Dragging keeps height fixed.
export const snap=n=>Math.max(-5,Math.min(5,Math.round(n*4)/4)) || 0
export function camera(width,height,angle,zoom) {
  const unit=Math.min(width/7.4,height/5.9)*zoom
  const s=Math.sin(angle),c=Math.cos(angle),tilt=.48,up=Math.sqrt(1-tilt**2)
  const move=(dx,dy)=>[(dx*c+dy*s/tilt)/unit,(-dx*s+dy*c/tilt)/unit]
  return {
    unit,s,c,up,tilt,
    point:([x,y,z])=>[width*.5+unit*(c*x-s*z),height*.68+unit*(tilt*(s*x+c*z)-up*y)],
    move,
    place:(x,y,altitude)=>{
      const [px,pz]=move(x-width*.5,y-height*.68)
      return [snap(px),altitude,snap(pz)]
    },
    depth:([x,y,z])=>up*(s*x+c*z)+y*tilt
  }
}

// Two rotations separated by axis scales work on native and web views alike.
export function transformFace(x,y,u,v) {
  const sum=Math.atan2(y-u,x+v), diff=Math.atan2(y+u,x-v)
  const plus=Math.hypot(x+v,y-u), minus=Math.hypot(x-v,y+u)
  return {a:(sum+diff)/2,b:(sum-diff)/2,sx:(plus+minus)/2,sy:(plus-minus)/2}
}

export function withDensity(body,density) {
  return {...body,density}
}
