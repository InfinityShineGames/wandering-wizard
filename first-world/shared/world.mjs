// SI units. The floor is the plane y=0. No rendering or material names here.
export const HZ = 120
export const limit = 10
export const mass = b => b.size[0] * b.size[1] * b.size[2] * b.density
const within = (n,lo,hi) => Number.isFinite(n) && n>=lo && n<=hi
const triple = (v,lo,hi) => Array.isArray(v) && v.length===3 && v.every(n=>within(n,lo,hi))

export function validate({bodies,gravity}) {
  if (!within(gravity,0,25) || !Array.isArray(bodies) || !within(bodies.length,1,limit))
    throw new RangeError('수량 또는 중력 범위 초과')
  for (const [i,b] of bodies.entries()) {
    if (!triple(b.p,-15,15) || !triple(b.v,-12,12) || !triple(b.size,.25,3) ||
        !within(b.density,1,20000) || !within(b.bounce,0,1) || !within(b.friction,0,1))
      throw new RangeError('물성 또는 위치 범위 초과')
    if (b.p[1]<b.size[1]/2) throw new RangeError('지면 아래에 놓을 수 없어요')
    for (let j=0;j<i;j++) if (contact(b,bodies[j])?.depth>1e-7)
      throw new RangeError('상자가 겹쳐요. 위치나 높이를 바꿔 보세요')
  }
}

// Axis-aligned boxes. Choose the shortest direction out of overlap.
function contact(a,b) {
  let axis=0,depth=Infinity
  for (let i=0;i<3;i++) {
    const d=(a.size[i]+b.size[i])/2 - Math.abs(a.p[i]-b.p[i])
    if (d<0) return null
    if (d<depth) { depth=d; axis=i }
  }
  return {axis,depth,sign:a.p[axis]>=b.p[axis]?1:-1}
}

const floor = {inv:0, v:[0,0,0], bounce:1, friction:1}
function resolve(a,b,{axis,depth,sign}) {
  const sum=a.inv+b.inv
  a.p[axis]+=sign*depth*a.inv/sum
  if (b.inv) b.p[axis]-=sign*depth*b.inv/sum
  const closing=(b.v[axis]-a.v[axis])*sign
  if (closing<=0) return 0
  // Suppress tiny rebounds at resting contacts.
  const e=closing<.3?0:Math.min(a.bounce,b.bounce)
  const J=(1+e)*closing/sum
  function apply(k,j) {
    a.v[k]+=j*a.inv
    if (b.inv) b.v[k]-=j*b.inv
  }
  apply(axis,sign*J)
  const u=(axis+1)%3, v=(axis+2)%3
  const du=b.v[u]-a.v[u], dv=b.v[v]-a.v[v]
  const speed=Math.hypot(du,dv)
  if (speed>0) {
    const f=Math.min(1/sum,Math.min(a.friction,b.friction)*J/speed)
    apply(u,du*f)
    apply(v,dv*f)
  }
  return J
}

export function simulate(scene,ticks=4*HZ) {
  validate(scene)
  if (!Number.isInteger(ticks) || !within(ticks,1,4*HZ)) throw new RangeError('실행 시간 초과')
  const bodies=scene.bodies.map(b=>({...b,p:[...b.p],v:[...b.v],inv:1/mass(b)}))
  const dt=1/HZ, frames=[], events=[]
  const capture=tick=>frames.push({tick,state:bodies.map(b=>[...b.p,...b.v])})
  capture(0)
  // Initial support balances gravity, it is not a new impact.
  let previous=new Set()
  bodies.forEach((b,i)=>{
    if(b.p[1]===b.size[1]/2 && b.v[1]===0) previous.add(i*(limit+1))
    for(let j=0;j<i;j++) {
      const c=contact(b,bodies[j])
      if(c && b.v[c.axis]===bodies[j].v[c.axis]) previous.add(i*(limit+1)+j+1)
    }
  })
  for (let tick=1;tick<=ticks;tick++) {
    for (const b of bodies) {
      for (let k=0;k<3;k++) b.p[k]+=b.v[k]*dt
      b.p[1]-=.5*scene.gravity*dt*dt
      b.v[1]-=scene.gravity*dt
    }
    const hits=new Map()
    function solve(i,j,c) {
      const impulse=resolve(bodies[i],j<0?floor:bodies[j],c)
      const key=i*(limit+1)+j+1
      if (hits.has(key)) hits.get(key).impulse+=impulse
      else hits.set(key,{tick,a:i,b:j,axis:c.axis,impulse})
    }
    // Several passes propagate impulses through a stack in the same tick.
    for (let pass=0;pass<16;pass++) {
      for (let i=0;i<bodies.length;i++) {
        const a=bodies[i], penetration=a.size[1]/2-a.p[1]
        if (penetration>=0) solve(i,-1,{axis:1,depth:penetration,sign:1})
        for (let j=0;j<i;j++) {
          const c=contact(a,bodies[j])
          if (c) solve(i,j,c)
        }
      }
    }
    let impact=false
    for (const [key,hit] of hits) {
      if (!previous.has(key) && hit.impulse>0) {
        events.push(hit)
        impact=true
      }
    }
    previous=hits
    if (impact || tick%4===0 || tick===ticks) capture(tick)
  }
  return {frames,events}
}
