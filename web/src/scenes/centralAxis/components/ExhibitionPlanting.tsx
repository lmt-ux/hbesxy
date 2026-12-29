import { useMemo } from 'react'
import { BufferGeometry, Color, DoubleSide, Float32BufferAttribute } from 'three'

// Compact clipped hedges with real silhouettes and thousands of small leaf tips.
function clippedPlanting() {
  const vertices: number[] = [], colors: number[] = [], indices: number[] = []
  const color = new Color()
  let seed = 473912
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
  const point = (x:number,y:number,z:number,hex:string,light:number) => {
    color.set(hex)
    vertices.push(x,y,z)
    colors.push(color.r*light,color.g*light,color.b*light)
  }
  const leaf=(x:number,y:number,z:number,hex:string,scale:number,shade:number)=>{
    const a=rand()*Math.PI*2, dx=Math.cos(a)*scale, dz=Math.sin(a)*scale
    const at=vertices.length/3
    point(x-dx,y-.018,z-dz,hex,shade*.78)
    point(x-dz*.60,y+.012,z+dx*.60,hex,shade*.97)
    point(x+dx,y+.022+rand()*.016,z+dz,hex,shade*1.19)
    point(x+dz*.55,y-.006,z-dx*.55,hex,shade*.88)
    indices.push(at,at+1,at+2,at,at+2,at+3)
  }
  const round=(v:number)=>Math.sign(v)*Math.abs(v)**.57
  const hedge=(x:number,z0:number,z1:number,width:number,height:number)=>{
    const bottom=.145, rows=18, spans=Math.ceil((z1-z0)/.085), start=vertices.length/3
    const taper=(t:number)=>.76+.24*Math.min(1,Math.min(t,1-t)*(z1-z0)/.34)
    for(let i=0;i<=spans;i++){
      const t=i/spans,z=z0+(z1-z0)*t
      for(let j=0;j<rows;j++){
        const a=j*Math.PI*2/rows,u=round(Math.cos(a)),v=round(Math.sin(a)),n=(rand()-.5)*.045
        point(x+u*(width*.5*taper(t)+n),bottom+height*.5*(1+v*taper(t))+v*n,z,'#4d3437',.71+v*.16+rand()*.45)
        if(i<spans){
          const at=start+i*rows+j,next=start+i*rows+(j+1)%rows
          indices.push(at,next,at+rows,next,next+rows,at+rows)
        }else if(j>0&&j<rows-1){const at=start+i*rows;indices.push(at,at+j+1,at+j)}
        if(i===0&&j>0&&j<rows-1)indices.push(start,start+j,start+j+1)
      }
    }
    for(let i=0;i<Math.ceil((z1-z0)*740);i++){
      const t=rand(),z=z0+(z1-z0)*t,a=Math.PI*(rand()*1.55-.275),u=round(Math.cos(a)),v=round(Math.sin(a)),r=.015+rand()*.045
      leaf(x+u*(width*.5*taper(t)+r),bottom+height*.5*(1+v*taper(t))+v*r,z,rand()<.32?'#6b4b4a':rand()<.30?'#57383b':'#49353a',.016+rand()*.023,.8+rand()*.52)
    }
  }
  const dome=(x:number,z:number,rx:number,rz:number,h:number)=>{
    const rows=22,spans=36,start=vertices.length/3,bottom=.16
    for(let i=0;i<=rows;i++){
      const phi=Math.PI*i/rows,v=Math.cos(phi),u=Math.sin(phi)
      for(let j=0;j<=spans;j++){
        const theta=2*Math.PI*j/spans,n=1+.038*Math.sin(theta*5+phi*4)+.026*Math.sin(theta*8-phi*3)
        point(x+Math.cos(theta)*u*rx*n,bottom+h*.5*(1+v*n),z+Math.sin(theta)*u*rz*n,'#35572c',.64+rand()*.42+v*.19)
        const a=start+i*(spans+1)+j
        if(i<rows&&j<spans)indices.push(a,a+1,a+spans+1,a+1,a+spans+2,a+spans+1)
      }
    }
    for(let i=0;i<2150;i++){
      const v=rand()*1.65-.65,u=Math.sqrt(1-v*v),a=rand()*Math.PI*2,n=1.015+.047*Math.sin(a*5+v*3)+rand()*.035
      leaf(x+Math.cos(a)*u*rx*n,bottom+h*.5*(1+v*n),z+Math.sin(a)*u*rz*n,rand()<.45?'#5a783f':'#36582f',.025+rand()*.030,.76+rand()*.52+v*.13)
    }
  }
  // Keep the full 2.65-plan-unit path clear; the red skirt hugs its eastern brick edge.
  hedge(225.84,-56.3,-45.2,1.05,.56)
  hedge(225.84,-44.95,-39.0,1.03,.55)
  hedge(225.84,-34.7,-30.0,1.03,.52)
  for(const [x,z,rx,rz,h] of [
    [227.38,-54.8,1.22,1.40,1.30],[228.63,-53.6,1.38,1.35,1.42],
    [227.75,-50.6,1.31,1.43,1.38],[228.80,-47.8,1.10,1.24,1.15],
    [227.48,-42.0,1.00,1.04,1.13],
  ])dome(x,z,rx,rz,h)
  const geo=new BufferGeometry()
  geo.setAttribute('position',new Float32BufferAttribute(vertices,3))
  geo.setAttribute('color',new Float32BufferAttribute(colors,3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return geo
}
export function ExhibitionPlanting(){
  const geometry=useMemo(clippedPlanting,[])
  return <mesh geometry={geometry} castShadow receiveShadow><meshStandardMaterial vertexColors side={DoubleSide} roughness={.94}/></mesh>
}
