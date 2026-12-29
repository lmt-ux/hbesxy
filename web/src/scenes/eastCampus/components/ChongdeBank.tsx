import { BufferGeometry, Color, DoubleSide, Float32BufferAttribute } from 'three'
import { bankY, courtBank, northWallTop } from '../../../config/northCurve'

// Staggered perforated concrete blocks. All four returns descend to a shaded
// soil pocket. Share one indexed mesh for the whole stretch next to the gate.
const { start, end, toe, crest } = courtBank
const pos:number[]=[], rgb:number[]=[], indices:number[]=[]
const stone = new Color('#a79b85'), dirt = new Color('#776e50'), moss = new Color('#74864b')
function point(x:number,y:number,z:number,color:Color,t:number) {
  rgb.push(color.r*t,color.g*t,color.b*t)
  return pos.push(x,y,z)/3-1
}
function quad(a:number,b:number,c:number,d:number) {
  indices.push(a,b,c,a,c,d)
}
const rows=18, cols=93
for(let j=0;j<rows;j++){
  const shift=(j%2)*.5
  for(let i=0;i<cols+shift;i++){
    const lo=start+Math.max(0,i-shift)*(end-start)/cols
    const hi=start+Math.min(cols,i+1-shift)*(end-start)/cols
    const shade=.85+.10*Math.sin(i*2.31+j*12)+.09*Math.sin(i*.38+j*.51)
    function ring(inset:number, depth:number, color:Color, light:number){
      const at=(u:number,v:number)=>{
        const x=lo+(hi-lo)*u,z=toe+(crest-toe)*(j+v)/rows
        return point(x,bankY(x,z)-depth,z,color,light)
      }
      const a=1-inset
      return [at(inset,inset),at(inset,a),at(a,a),at(a,inset)]
    }
    const edge=ring(0,0,stone,shade)
    const lip=ring(.15,0,stone,shade*1.06)
    const inner=ring(.16,.014,stone,shade*.62)
    const soil=ring(.22,.050,Math.sin(i*4.33+j*2.76)+Math.cos(i*.34+j*.51)>.13?moss:dirt,shade*.86)
    for(let k=0;k<4;k++){
      const m=(k+1)%4
      quad(edge[k],edge[m],lip[m],lip[k])
      quad(lip[k],lip[m],inner[m],inner[k])
      quad(inner[k],inner[m],soil[m],soil[k])
    }
    quad(soil[0],soil[1],soil[2],soil[3])
  }
}
// Return at the cut stone wall and at the stair stringer.
const corner=(x:number,z:number,y:number)=>point(x,y,z,stone,.75)
{
  const x=end
  quad(corner(x,toe,.56),corner(x,toe,bankY(x,toe)),corner(x,crest,3.72),corner(x,crest,.56))
}
quad(corner(start,toe,.56),corner(start,toe,northWallTop),corner(start,crest,northWallTop),corner(start,crest,.56))
quad(corner(start,crest,3.72),corner(start,crest+.21,3.72),corner(end,crest+.21,3.72),corner(end,crest,3.72))
const mesh=new BufferGeometry()
mesh.setAttribute('position',new Float32BufferAttribute(pos,3))
mesh.setAttribute('color',new Float32BufferAttribute(rgb,3))
mesh.setIndex(indices)
mesh.computeVertexNormals()
export function ChongdeBank(){
  return <mesh name="north-court-grass-blocks" geometry={mesh} receiveShadow castShadow>
    <meshStandardMaterial vertexColors side={DoubleSide} roughness={.98}/>
  </mesh>
}
