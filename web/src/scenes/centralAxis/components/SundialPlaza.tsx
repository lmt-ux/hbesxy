import { routeNetwork, surface } from '../../../service/landscapeGeometry'
import { clipPolygons2D as clip } from '../../../service/planarGeometry'
import type { Point } from '../../../config/sitePlan'
import { useMemo } from 'react'
import { CanvasTexture, SRGBColorSpace } from 'three'
import { CampusSurface } from '../../../engine/components/CampusSurface'
import { Kit, SiteKit } from '../../../engine/components/SiteKit'
import { TreeStand, type Plant } from '../../../engine/components/TreeStand'
import { terrainService } from '../../../service/terrainService'
import { SundialPaving } from './SundialPaving'
import { WestPlazaSteps } from './WestPlazaSteps'
import { MottoStone } from './MottoStone'
import {
 dialRadius,dialDeckY,dialGrassY,dialPathY,sundialLawn,sundialSpokes,sundialTrees,sundialLamps,sundialTreeBeds
} from '../sundialPlazaPlan'

const k=new Kit(),lampGlazing=new Kit(),lampNight=new Kit()
const trees:Plant[]=[]
const {west,east,north,south,r}=sundialLawn
function rounded(inset=0){
 const out:Point[]=[]
 for(const [x,z,start] of [[east-r,south-r,0],[west+r,south-r,Math.PI/2],[west+r,north+r,Math.PI],[east-r,north+r,Math.PI*1.5]]){
  for(let i=0;i<=10;i++){
   const a=start+i*Math.PI/20
   out.push([x+(r-inset)*Math.cos(a),z+(r-inset)*Math.sin(a)])
  }
 }
 out.push(out[0]);return out
}
const circle=Array.from({length:129},(_,i):Point=>[136+dialRadius*Math.cos(i*Math.PI/64),dialRadius*Math.sin(i*Math.PI/64)])
const [routes]=routeNetwork(sundialSpokes.map(({points,width})=>({points,width,color:'#c8c8c0',lift:dialPathY})),()=>0)
const paths=surface(clip('difference',routes.plan,[circle]),()=>dialPathY,1.1)
const turf=surface(clip('difference',[rounded(.075)],routes.plan,[circle]),()=>dialGrassY,1.6)
const border=surface(clip('difference',[rounded()],[rounded(.075)],routes.plan,[circle]),()=>dialGrassY+.003,.28)
routes.geometry.dispose()

// Existing side strips are retained. Give each mature avenue tree the
// shallow oval soil/groundcover bed observed at the teaching facade, with no
// stiff support tripods jutting into the adjacent granite walkway.
const bedR=sundialTreeBeds
for(const s of [-1,1]){
 k.turf.push([136,.102,s*22,76,.10,4.4,'#658643'])
}
sundialTrees.forEach(([x,z],i)=>{
 const ground=terrainService.getHeight(x,z),base=Math.max(.155,ground+.14)
 trees.push([x,base,z,6.9+.7*Math.sin(i*1.91),3.6+.35*Math.cos(i*2.07),i*2.37])
 k.disk(x,z,bedR.rx,base+.068,'#9c9b8e',bedR.rz)
 k.disk(x,z,bedR.rx-.105,base+.082,'#4b5132',bedR.rz-.105)
 for(let j=0;j<28;j++){
  const a=j*Math.PI*2/28,ux=x+(bedR.rx-.29)*Math.cos(a),uz=z+(bedR.rz-.26)*Math.sin(a)
  k.foliage.push([ux,base+.19,uz,.55,.25+.075*Math.sin(i+j*2.14),.47,j%3?'#435d32':'#52653d',j*1.91+i])
 }
  // Fill around the central soil collar so the bed reads as low green
 // groundcover, not an exposed decorative disc or a mass of bare earth.
 for(let j=0;j<21;j++){
  const a=j*2.399963,rad=.41+.41*Math.sqrt((j+.5)/21)
  k.foliage.push([x+(bedR.rx-.38)*rad*Math.cos(a),base+.169,z+(bedR.rz-.31)*rad*Math.sin(a),.54,.20+.07*Math.sin(j),.53,j%4?'#425c32':'#526c3e',j*1.63+i])
 }
 k.disk(x,z,.56,base+.085,'#726a50',.44)
})
for(const s of [-1,1])for(const x of [118,154]){
 k.disk(x,s*28,5.90,.158,'#758353',1.08)
 for(let j=-16;j<=16;j++)k.foliage.push([x+j*.35,.31,s*28,.72,.37+.04*Math.sin(j),1.77,j%2?'#4c6336':'#536c3e',j*1.3])
}
// Short charcoal garden bollards with a translucent band and a weather cap.
for(const [x,z] of sundialLamps){
 const base=dialGrassY,w=.151
 k.boxes.push([x,base+.013,z,.198,.026,.198,'#747970'])
 k.boxes.push([x,base+.223,z,w,.426,w,'#303e38'])
 k.boxes.push([x,base+.462,z,w,.05,w,'#39473c'])
 for(const s of [-1,1]){
  lampGlazing.boxes.push([x+s*.081,base+.473,z,.014,.096,.093,'#d8dbb6'])
  lampGlazing.boxes.push([x,base+.473,z+s*.081,.093,.096,.014,'#d8dbb6'])
  lampNight.lit.push([x+s*.083,base+.473,z,.018,.087,.09,'#eddfaf'])
  lampNight.lit.push([x,base+.473,z+s*.083,.09,.087,.018,'#eddfaf'])
 }
 k.boxes.push([x,base+.534,z,.171,.036,.171,'#38423d'])
}
// One inlaid circular dial, cut gray stone rather than reflective bronze.
// The top image carries the original terrestrial-branch hour labels and
// realistic scale of the engraved stone rings; no raised cosmetic tick bars.
function dialTexture(){
 const c=document.createElement('canvas');c.width=c.height=1536
 const ctx=c.getContext('2d')!,size=1536, half=768
 let seed=761
 const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 const grain=ctx.createImageData(size,size)
 for(let j=0;j<size;j++)for(let i=0;i<size;i++){
  const q=4*(j*size+i),v=178+14*(random()-.5)+3*Math.sin(i*.07)*Math.cos(j*.06)+3*Math.sin(i*.014+j*.018)
  grain.data[q]=v+3;grain.data[q+1]=v+3;grain.data[q+2]=v;grain.data[q+3]=255
 }
 ctx.putImageData(grain,0,0);ctx.translate(half,half)
 const line=(radius:number,stroke:string,w:number)=>{
  ctx.beginPath();ctx.arc(0,0,radius,0,Math.PI*2);ctx.strokeStyle=stroke;ctx.lineWidth=w;ctx.stroke()
 }
 for(let row=-8;row<=8;row++){
  const y=row*92
  ctx.strokeStyle='rgba(94,97,92,.44)';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(-768,y);ctx.lineTo(768,y);ctx.stroke()
  for(let x=-850+(row%2)*65;x<=850;x+=130){ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x,y+92);ctx.stroke()}
 }
 // Wider dark-gray stone bands sit among light flagstones as in the site photos.
 for(const [rad,col,w] of [[246,'#8b8d85',12],[316,'#93968e',10],[454,'#969790',25],[681,'#92948d',19],[753,'#777b73',17],[765,'#d0d0c7',3]] as const)line(rad,col,w)
 for(let i=0;i<72;i++){
  ctx.save();ctx.rotate(i*Math.PI/36);ctx.fillStyle=i%6?'#94958d':'#72776f';ctx.fillRect(-1.3,697,2.6,i%6?23:48);ctx.restore()
 }
 for(const [i,char] of Array.from('子丑寅卯辰巳午未申酉戌亥').entries()){
  ctx.save();ctx.rotate(i*Math.PI/6);ctx.translate(0,-559)
  ctx.beginPath();ctx.arc(0,0,76,0,Math.PI*2);ctx.fillStyle='#b8bab1';ctx.fill();line(76,'#858a80',6);line(66,'#a4a99c',3)
  ctx.font='bold 77px KaiTi,serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#727970';ctx.fillText(char,0,2);ctx.restore()
 }
 const map=new CanvasTexture(c);map.colorSpace=SRGBColorSpace;map.anisotropy=8;return map
}
function SundialObelisk() {
  return (
    <group position={[0, 0.18, 0]}>
      <mesh position={[0, 0.24, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[3.15, 3.4, 0.48, 64]} />
        <meshStandardMaterial color="#b9b2a5" roughness={0.86} />
      </mesh>
      <mesh position={[0, 0.68, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[2.55, 2.72, 0.4, 64]} />
        <meshStandardMaterial color="#c0bac2" roughness={0.82} />
      </mesh>
      <mesh position={[0, 1.15, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.6, 0.55, 2.6]} />
        <meshStandardMaterial color="#b5ada1" roughness={0.82} />
      </mesh>
      <mesh position={[0, 8.6, 0]} rotation={[0, Math.PI / 4, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.64, 1.02, 14.1, 4]} />
        <meshStandardMaterial color="#c6bdb0" roughness={0.76} />
      </mesh>
      <mesh position={[0, 16.63, 0]} rotation={[0, Math.PI / 4, 0]} castShadow receiveShadow>
        <coneGeometry args={[0.64, 1.95, 4]} />
        <meshStandardMaterial color="#c6bdb0" roughness={0.76} />
      </mesh>
    </group>
  )
}

export function SundialPlaza({night=false}:{night?:boolean}){
 const map=useMemo(dialTexture,[])
 return <group name="sundial-surveyed-plaza">
  <WestPlazaSteps/><SundialPaving night={night}/><MottoStone/>
  <mesh geometry={turf} receiveShadow><CampusSurface id="grass_ground" repeat={[.53,.57]} color="#739745"/></mesh>
  <mesh geometry={border} receiveShadow><CampusSurface id="concrete_pavement" repeat={[.47,.47]} color="#a8aa9e"/></mesh>
  <mesh geometry={paths} receiveShadow><CampusSurface id="concrete_pavement" repeat={[.43,.43]} color="#d1d0c6"/></mesh>
  <SiteKit kit={k}/><SiteKit kit={night?lampNight:lampGlazing}/>
  <TreeStand plants={trees} species="Ash Small" limewash/>
  <group position={[136,0,0]}>
   <mesh rotation={[-Math.PI/2,0,0]} position={[0,dialDeckY,0]} receiveShadow>
    <circleGeometry args={[dialRadius,128]}/><meshStandardMaterial map={map} roughness={.94}/>
   </mesh>
   <SundialObelisk/>
  </group>
 </group>
}
