import { useMemo } from 'react'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { CanvasTexture, CylinderGeometry, DoubleSide, SRGBColorSpace } from 'three'
import type { XYZ } from '../../../config/planScale'
import { sceneDorms, type Point } from '../../../config/sitePlan'
import { lawnBack, lawnEnd, lawnHeight, lawnMap, lawnStart, lawnTrees, mall } from '../../../config/residenceGrade'
import { lawnPath, shopBays, shopBikes, shopLine } from '../../../config/shopLawn'
import type { Parking } from '../../../engine/components/StreetParking'
import type { Streetscape } from '../../../engine/components/Streetscape'
import { CampusSign } from '../../../engine/components/CampusSign'
import { CampusSurface } from '../../../engine/components/CampusSurface'
import { surface } from '../../../service/landscapeGeometry'
import { scooterHoods } from './CourtyardVehicles'

const { west, east, apron, face, y } = shopLine
const middle = (west+east)/2, span = east-west
const hoods = scooterHoods(shopBikes)

// Street end of the connector follows the curved pavement. Share the
// two side edges with the lawn so no grassy triangles cross the tiles.
function edge(a: number, b: number): Point[] {
  const n = Math.ceil((b-a)*4)
  return Array.from({length:n+1}, (_,i) => {
    const x=a+(b-a)*i/n
    return [x, lawnBack(x)]
  })
}
const { shopX, streetX, half } = lawnPath
const left:Point = [shopX-half, apron], right:Point = [shopX+half, apron]
export const shopWalkMesh = surface([[[left, ...edge(streetX-half,streetX+half), right, left]]], lawnHeight, .42)
const grass = surface([
  [[[lawnStart,apron], ...edge(lawnStart,streetX-half), left, [lawnStart,apron]]],
  [[right, ...edge(streetX+half,lawnEnd), [lawnEnd,-98.7], [east,-98.7], [east,apron], right]],
], (x,z)=>lawnHeight(x,z)-.012, .6)
// Align rectangular paver joints with the diagonal.
const uv = shopWalkMesh.attributes.uv
const angle = Math.atan2(shopX-streetX, lawnBack(streetX)-apron)
for(let i=0;i<uv.count;i++){
  const x=uv.getX(i), v=uv.getY(i)
  uv.setXY(i,x*Math.cos(angle)-v*Math.sin(angle),x*Math.sin(angle)+v*Math.cos(angle))
}

const trunks=mergeGeometries(lawnTrees.map(({x,z})=>{
  const r=.155+.021*Math.cos(x*3)
  const stem=new CylinderGeometry(r*.88,r*1.22,2.55,18)
  stem.rotateY(Math.sin(x)*.3)
  return stem.translate(x,lawnHeight(x,z)+1.25,z)
}))

function trunkTexture(){
  const canvas=document.createElement('canvas')
  canvas.width=512
  canvas.height=1024
  const ctx=canvas.getContext('2d')!
  let seed=109
  function rand(){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    return seed/4294967296
  }
  ctx.fillStyle='#9f9182'
  ctx.fillRect(0,0,512,1024)
  for(let i=0;i<950;i++){
    const x=rand()*512,y=rand()*1024,r=3+rand()**3*32
    ctx.fillStyle=['#807565','#c6beaa','#a69c8b','#75695b','#d2cdbf'][i%5]
    ctx.beginPath()
    for(let n=0;n<15;n++){
      const a=n*Math.PI*2/15,d=r*(.55+.6*rand())
      ctx.lineTo(x+d*Math.cos(a),y+d*1.68*Math.sin(a))
    }
    ctx.closePath()
    ctx.fill()
  }
  ctx.fillStyle='#f4f1e8f0'
  ctx.fillRect(0,545,512,479)
  ctx.fillStyle='#e5c431'
  ctx.fillRect(0,494,512,54)
  ctx.fillStyle='#474921'
  ctx.font='bold 20px "Microsoft YaHei",sans-serif'
  for(let j=0;j<3;j++) ctx.fillText('园林防虫胶带',j*171+23,526)
  const texture=new CanvasTexture(canvas)
  texture.colorSpace=SRGBColorSpace
  texture.anisotropy=4
  return texture
}

function planeTree(streets:Streetscape, x:number, z:number){
  const base = lawnHeight(x,z)-.025
  const at = (h:number):XYZ => [x,base+h,z]

  // Upright pollarded plane trees, with individual forks above eye level.
  function branch(a:XYZ, heading:number, len:number, radius:number, depth:number){
    const spread = .29+.22*Math.sin(heading*4+x)+.075*(4-depth)
    const b:XYZ = [a[0]+Math.cos(heading)*len*spread, a[1]+len*(1-spread*.28), a[2]+Math.sin(heading)*len*spread]
    streets.stem(a,b,radius,radius*.64,depth>2?'#776e63':'#55483b',depth>2?8:5)
    if(depth>0){
      branch(b,heading+.54,len*.78,radius*.67,depth-1)
      branch(b,heading-1.06,len*.62,radius*.5,depth-1)
    }
  }
  for(let i=0;i<6;i++) branch(at(2.45+i*.015),i*1.047+x,1.5+.37*Math.cos(i*4+x),.088,4)
}

export function addSouthShops(parking:Parking, streets:Streetscape) {
  const k=parking.pieces
  k.pave([middle, (apron-104.89)/2, span, apron+104.89], '#b2afaa',y,.15)
  k.slab([middle,-104.82,span,1.06], '#505557',mall.deck,.35)
  k.boxes.push([middle,3.5,face-.15,span,1.6,.44,'#8f4635'])
  // Shared zinc apron with a folded lip, seams and fascia brackets.
  k.boxes.push([middle,4.39,face+.3,span, .09,1.66,'#87938a',0,.15])
  k.boxes.push([middle,4.22,face+1.12,span,.135,.066,'#6b746f'])
  for(let x=west+.08;x<east;x+=.17)
    k.boxes.push([x,4.45,face+.3,.034,.034,1.66,'#a3aca4',0,.15])
  k.boxes.push([west+.07,1.43,face,.14,2.58,.32,'#d8d6ca'])
  for(const [i,{x,width:w,color,name}] of shopBays.entries()){
    const end=x+w/2, open=w-.16, mart=name==='7-ELEVEN'
    const trim=i%3===1?'#403b37':'#e3ded0'
    const warm=i%3!==0
    k.boxes.push([end-.07,1.43,face-.28,.14,2.58,1.04,'#e4e0d4'])
    k.boxes.push([end-.07,4.08,face+.47,.08,.085,1.05,'#4c5352'])
    k.boxes.push([x,2.64,face+.09,w,.21,.4,trim])
    const fascia = mart || i===6 || i===9 || i===0 || i===3 || i===5 ? k.lit : k.boxes
    fascia.push([x,3.41,face+.17,w-.038,1.34,.2,color])
    k.boxes.push([x,2.775,face+.284,w-.07,.045,.028,'#462c27'])
    if(mart){
      for(const [n,tint] of ['#dc5524','#008654','#ad1e28'].entries())
        for(const side of [-1,1])
          k.boxes.push([x+side*(w+.7)/4,3.74-n*.315,face+.29,(w-.82)/2,.17,.035,tint])
    } else if([1,2,10,12].includes(i)){
      k.lit.push([x,4,face+.29,w-.19,.038,.035,'#fff0c9'])
      k.lit.push([x,2.82,face+.29,w-.15,.052,.035,i===1?'#fdb23b':'#fff1d2'])
    } else if(name){
      k.boxes.push([x,3.02,face+.29,open*.56,.175,.03,i===6?'#f3f2d7':'#8b3432'])
    }
    // Recesses, displays and sliding door tracks sit behind the column line.
    k.boxes.push([x,1.41,face-.48,open,2.53,.13,mart?'#c2c7b9':warm?'#554539':'#374144'])
    k.boxes.push([x,2.44,face-.19,open,.14,.6,trim])
    k.lit.push([x,2.36,face-.09,open*.79,.034,.07,warm?'#ffe0a1':'#e8faff'])
    if(!name){
      for(let j=0;j<15;j++)
        k.boxes.push([x, .222+j*.148,face+.026,open,.142,.052,'#897f74'])
      continue
    }
    const side=i%2?1:-1
    const center=x+side*w*.185, display=w*.48
    for(const u of [-1,1]) k.boxes.push([x+u*open*.43,1.26,face+.035,.055,2.21,.06,trim])
    k.boxes.push([x-side*w*.09,1.26,face+.04,.043,2.21,.055,trim])
    k.boxes.push([center,.595,face-.136,display,.89,.47,mart?'#e0e3da':i%4===1?'#a33d32':'#c2aa83'])
    k.boxes.push([center,1.055,face-.135,display+.036,.055,.51,'#e4e1ce'])
    for(let j=0;j<(mart?5:2);j++){
      const h=1.12+j*.232
      k.boxes.push([center,h,face-.19,display,.036,.23,trim])
      for(let n=0;n<5;n++)
        (mart||i===1||i===10||i===5?k.lit:k.boxes).push([center+display*(n-2)/5,h+.087,face-.22,display*.16,.14,.15,
          ['#e1a84e','#ebe4c6','#a84638','#759083','#d6b189'][(i+j+n)%5]])
    }
    if([0,1,2,4,5,7,10,12].includes(i)){
      const signX=x-side*w*.235
      k.lit.push([signX,2.116,face-.39,open*.33,.288,.016,mart?'#e6eee3':warm?'#e4b470':'#c6a89a'])
      for(let j=0;j<4;j++) k.boxes.push([signX,2.025+j*.058,face-.374,open*(.23+.03*Math.sin(i+j)),.027,.012,'#4c322a'])
      k.lit.push([center,1.58,face-.045,display,.029,.055,warm?'#ffe4bb':'#fffff4'])
      if(i===2||i===5||i===12){
        const stool=x-side*w*.244
        k.boxes.push([stool,.548,face+.195,.295,.06,.295,'#ba2b1e'])
        for(const dx of [-.114,.114])for(const dz of [-.11,.11])
          k.boxes.push([stool+dx,.33,face+.195+dz,.045,.373,.045,'#ac211a'])
      }
    }
    if([1,2,5,10,12].includes(i)){
      const a=x-w*.38
      k.boxes.push([a,.628,face+.59,.46,.97,.083,'#402d29',0,-.15])
      for(let j=0;j<4;j++) k.boxes.push([a,.33+j*.197,face+.694-j*.03,.4,.17,.021,j%2?'#ce5430':'#edd1a2',0,-.15])
      k.boxes.push([a,.63,face+.42,.42,.97,.045,'#694133',0,.19])
    }
  }
  for (const b of shopBikes) parking.scooter(b.x,b.y,b.z,b.yaw,b.seed,'#283833')
  streets.hydrant(403.5,y,-100.83)
  for(const t of lawnTrees) planeTree(streets,t.x,t.z)
  const post=lawnMap.x+1.01
  streets.stem([post,.18,lawnMap.z],[post,3.49,lawnMap.z],.052,.049,'#b2babd',10)
  const pole=417.65, pz=lawnBack(pole)-.48
  streets.stem([pole,.17,pz],[pole,7.4,pz],.078,.052,'#e0ded8',10)
  const slabY=lawnHeight(420.36,-97.38)
  k.slab([420.36,-97.38,1.48,.88], '#c6bc9e',slabY+.076,.106)
  k.slab([420.36,-97.38,1.29,.7], '#7e7664',slabY+.09,.014)
}

function signTexture(){
  const canvas=document.createElement('canvas')
  canvas.width=1024
  canvas.height=896
  const ctx=canvas.getContext('2d')!
  ctx.fillStyle='#ece8df'
  ctx.fillRect(0,0,1024,896)
  ctx.fillStyle='#1a293a'
  ctx.font='bold 53px "Microsoft YaHei", sans-serif'
  ctx.fillText('校园总览',55,78)
  ctx.font='26px sans-serif'
  ctx.fillText('College Landscape',56,114)
  ctx.fillStyle='#b6c2cb'
  ctx.fillRect(48,148,928,676)
  ctx.fillStyle='#fffdf7'
  ctx.fillRect(60,160,904,652)
  ctx.fillStyle='#686969'
  for(const z of [-186,-82]) ctx.fillRect(64,190+(z+211)*2.35,890,10)
  ctx.fillRect(426,198,11,610)
  ctx.fillStyle='#92b363'
  ctx.fillRect(451,515,480,278)
  ctx.fillStyle='#cd613d'
  ctx.beginPath()
  ctx.roundRect(564,523,228,253,100)
  ctx.fill()
  ctx.fillStyle='#94b46d'
  ctx.beginPath()
  ctx.roundRect(598,556,160,188,76)
  ctx.fill()
  ctx.textAlign='center'
  ctx.font='bold 19px "Microsoft YaHei", sans-serif'
  ctx.fillStyle='#3f3c36'
  ctx.fillText('田径场',678,658)
  for(const [id,[x,z,w,d]] of Object.entries(sceneDorms)){
    const a=115+(x-335)*2.76,b=190+(z+211)*2.35
    ctx.fillStyle='#eaca48'
    ctx.fillRect(a-w*1.38,b-d*1.175,w*2.76,d*2.35)
    ctx.fillStyle='#463919'
    ctx.fillText(id+' 栋',a,b+6)
  }
  ctx.fillStyle='#bc292a'
  ctx.beginPath()
  ctx.arc(372,474,13,0,Math.PI*2)
  ctx.fill()
  ctx.fillText('您在这里',309,481)
  const map=new CanvasTexture(canvas)
  map.colorSpace=SRGBColorSpace
  map.anisotropy=4
  return map
}

export function ShopLawn(){
  const map=useMemo(signTexture,[])
  const bark=useMemo(trunkTexture,[])
  const {x,z,yaw}=lawnMap
  return <group name="dorm-1-shop-lawn">
    <mesh geometry={trunks} castShadow receiveShadow>
      <meshStandardMaterial map={bark} emissiveMap={bark} emissive="#505050" roughness={1}/>
    </mesh>
    <mesh geometry={grass} receiveShadow><CampusSurface id="grass_worn" color="#e4cf90" repeat={[.43,.43]} double/></mesh>
    <mesh geometry={shopWalkMesh} receiveShadow><CampusSurface id="precast_stone_paving" color="#c3bfb6" repeat={[.82,.82]} double/></mesh>
    <mesh geometry={hoods} receiveShadow castShadow><meshStandardMaterial vertexColors side={DoubleSide}/></mesh>
    {shopBays.map(({name,width,x,ink})=>name==='7-ELEVEN'?
      <group key={x}>
        <CampusSign position={[x,3.55,face+.31]} color="#c62a1c" fontSize={.81}>7</CampusSign>
        <CampusSign position={[x,3.33,face+.335]} color={ink} fontSize={.126}>ELEVEN</CampusSign>
      </group>:name&&<CampusSign key={x} position={[x,3.47,face+.32]} color={ink} fontSize={Math.min(.51,width*.86/name.length)} maxWidth={width-.24}>{name}</CampusSign>)}
    <group position={[x,lawnHeight(x,z),z]} rotation={[0,yaw,0]}>
      <mesh position={[0,1.15,0]} castShadow receiveShadow>
        <boxGeometry args={[1.68,2.35,.145]}/><meshStandardMaterial color="#d8d4c9"/>
      </mesh>
      <mesh position={[0,2.26,0]}>
        <boxGeometry args={[1.7,.16,.158]}/><meshStandardMaterial color="#2f3c56"/>
      </mesh>
      <mesh position={[0,.067,0]}>
        <boxGeometry args={[1.74,.16,.27]}/><meshStandardMaterial color="#555655"/>
      </mesh>
      <mesh position={[0,1.32,.075]}>
        <planeGeometry args={[1.66,1.75]}/><meshStandardMaterial map={map} emissiveMap={map} emissive="#737373"/>
      </mesh>
    </group>
  </group>
}
