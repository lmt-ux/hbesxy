import { useEffect, useMemo } from 'react'
import { BufferGeometry, Float32BufferAttribute, DoubleSide } from 'three'
import { Kit, SiteKit } from '../../../engine/components/SiteKit'
import { Streetscape } from '../../../engine/components/Streetscape'
import { CampusSign } from '../../../engine/components/CampusSign'
import { type XYZ, local } from '../../../config/planScale'
import { aisleY, innerAisle } from '../../../config/marketPlan'

// Video 95a1b7... 00:17–00:40.  The internal storefront survey locates
// the west/east ground floor faces at x222.1/229.4; keep the contiguous
// west footway, the east shop threshold and the central cross route open.
// Table counts away from the foreground are photo-derived estimates.
const aisle=aisleY+.004, westFloor=innerAisle.westFloor, eastFloor=innerAisle.eastFloor, threshold=aisleY+.30
const sage='#668257', darkGreen='#526b48', burgundy='#76504e', iron='#2c3030'
export const boxGroundTableGroups = [
  {x:226.95,z:-144.15,green:true, yaw:0},
  {x:226.95,z:-141.55,green:true, yaw:0},
  {x:226.95,z:-138.95,green:true, yaw:0},
  {x:226.95,z:-136.35,green:true, yaw:0},
  // 00:34: the tables are on the southern side of the E–W opening;
  // the stair approach at z−130.5 and the transverse route stay clear.
  {x:233.35,z:-127.18,green:false,yaw:0},
  {x:236.05,z:-127.18,green:false,yaw:0},
  // 00:38: the two distant tables under the southern roof, offset to east.
  {x:226.95,z:-122.3,green:false,yaw:0},
  {x:226.95,z:-119.5,green:false,yaw:0},
] as const
export const boxGroundBin = { x:229.65,z:-132.15,y:aisle,yaw:-Math.PI/2 } as const
type Point=[number,number,number]

// Build once, in world plan coordinates; all furniture shares two batches.
// Thin rounded tubes retain their actual shapes, with one explicit body
// collision per chair/table instead of imprecise whole seating-zone boxes.
export function buildBoxPlazaGroundFloorDetail(){
  const k=new Kit(), tubes=new Streetscape(k)
  const place=(x:number,y:number,z:number,yaw=0)=>{
    const c=Math.cos(yaw),s=Math.sin(yaw)
    return ([u,v,w]:Point):XYZ=>[x+c*u+s*w,y+v,z-s*u+c*w]
  }
  function rod(toW:(p:Point)=>XYZ, a:Point,b:Point,r:number,color:string){
    tubes.stem(toW(a),toW(b),r,r,color,8)
  }
  function path(toW:(p:Point)=>XYZ, coords:Point[],r:number,color:string){
    for(let i=1;i<coords.length;i++)rod(toW,coords[i-1],coords[i],r,color)
  }
  function block(toW:(p:Point)=>XYZ, at:Point,w:number,h:number,d:number,color:string,yaw=0,parts=k.boxes){
    const [x,y,z]=toW(at);parts.push([x,y,z,w,h,d,color,yaw])
  }
  function chair(x:number,z:number,yaw:number,green:boolean,seed:number){
    const c=green?sage:iron,seat=green?burgundy:'#333635'
    const p=place(x,aisle,z,yaw)
    const w=.405,d=.42
    k.solid([x,z,w,d,yaw],aisle,.9)
    // Continuous rounded back U, six individually modelled metal slats.
    path(p,[[-.177,.46,-.175],[-.177,.78,-.208],[-.17,.84,-.217],[-.145,.877,-.22],
      [-.105,.89,-.22],[.105,.89,-.22],[.145,.877,-.22],[.17,.84,-.217],
      [.177,.78,-.208],[.177,.46,-.175]],.012,c)
    for(let j=-2;j<=2;j++)
      rod(p,[j*.058,.48,-.178],[j*.058,.865,-.22],.009,c)
    // Slightly eased red-brown cushion visible through the sage frame.
    block(p,[0,.447,0],.352,.034,.36,seat,yaw)
    block(p,[0,.466,0],.346,.012,.35,green?'#855b55':'#404240',yaw)
    for(const q of [-1,1]){
      // Raked tubular legs, rounded armrest return, and seat edge.
      rod(p,[q*.17,.01,.185],[q*.163,.44,.145],.0115,c)
      rod(p,[q*.193,.01,-.215],[q*.166,.44,-.158],.0115,c)
      rod(p,[q*.182,.44,-.184],[q*.182,.44,.184],.012,c)
      path(p,[[q*.185,.46,-.17],[q*.19,.645,-.17],[q*.195,.662,-.1],
        [q*.195,.662,.125],[q*.188,.642,.16],[q*.183,.49,.163]],.012,c)
      // Dark rubber caps. The apparent little white ties on some chair
      // armrests were present in the recording, not a texture artifact.
      for(const v of [-.212,.185])
        block(p,[q*.18,.016,v],.031,.026,.031,'#394239',yaw)
      if(green&&seed%3===0){
        block(p,[q*.183,.46,.08],.039,.023,.047,'#deded3',yaw)
        block(p,[q*.187,.42,.085],.01,.07,.017,'#d5d6cf',yaw,k.steel)
      }
    }
    rod(p,[-.164,.439,.166],[.164,.439,.166],.011,c)
    rod(p,[-.164,.439,-.166],[.164,.439,-.166],.011,c)
  }
  function table(x:number,z:number,yaw:number,green:boolean,seed:number){
    const c=green?sage:iron,top=green?darkGreen:'#4e504b'
    const p=place(x,aisle,z,yaw)
    const w=green?1.36:1.16, d=green?.75:.68
    k.solid([x,z,w,d,yaw],aisle,.755)
    block(p,[0,.728,0],w,.047,d,top,yaw)
    // Tubular apron and eased metal perimeter instead of a thick slab.
    const u=w/2-.018,v=d/2-.018,r=.045
    const edge:Point[]=[[-u+r,.748,-v],[u-r,.748,-v],[u-.014,.747,-v+.014],[u,.746,-v+r],
      [u,.746,v-r],[u-.014,.747,v-.014],[u-r,.748,v],[-u+r,.748,v],
      [-u+.014,.747,v-.014],[-u,.746,v-r],[-u,.746,-v+r],[-u+.014,.747,-v+.014],[-u+r,.748,-v]]
    path(p,edge,.011,c)
    for(const a of [-1,1])for(const b of [-1,1]){
      const dx=a*(w/2-.075),dz=b*(d/2-.065)
      path(p,[[dx,.01,dz],[dx,.61,dz],[dx-a*.018,.685,dz-b*.018]],.016,c)
      block(p,[dx,.014,dz],.038,.025,.038,'#393e36',yaw)
    }
    for(const a of [-1,1]){
      rod(p,[a*(w/2-.075),.654,-d/2+.07],[a*(w/2-.075),.654,d/2-.07],.013,c)
      rod(p,[-w/2+.075,.654,a*(d/2-.07)],[w/2-.075,.654,a*(d/2-.07)],.013,c)
    }
    // Four seats per visible table; individual support and height-aware solid.
    let i=0
    for(const a of [-1,1])for(const b of [-1,1]){
      const [sx,,sz]=p([a*(green?.355:.31),0,b*(d/2+.23)])
      chair(sx,sz,yaw+(b>0?Math.PI:0),green,seed*4+i++)
    }
    // A few small bowls and takeaway cups in the photographed dining area;
    // leave most tables bare rather than add fictional food stalls.
    if(green&&seed<3){
      const [bx,by,bz]=p([-.22,.765,-.075])
      k.cylinders.push([bx,by+.045,bz,local(.155),.075,local(.155),'#c9c8b8'])
      k.cylinders.push([bx,by+.083,bz,local(.184),.012,local(.184),'#e8e3d2'])
      const [cx,cy,cz]=p([.28,.765,.06])
      k.cylinders.push([cx,cy+.061,cz,local(.067),.12,local(.067),seed===1?'#b43531':'#d4c6a5'])
      k.cylinders.push([cx,cy+.123,cz,local(.073),.01,local(.073),'#e9e1d3'])
    }
  }
  boxGroundTableGroups.forEach(({x,z,yaw,green},i)=>table(x,z,yaw,green,i))

  // Grey/white twin-stream bin beside the east column at 00:32–00:35.
  // The two front door panels, inset openings and sloping lid read separately.
  {
    const {x,y,z,yaw}=boxGroundBin,p=place(x,y,z,yaw)
    k.solid([x,z,.78,.52,yaw],y,.91)
    block(p,[0,.44,0],.76,.88,.50,'#555d62',yaw)
    block(p,[0,.035,0],.79,.07,.53,'#444a4c',yaw)
    for(const side of [-1,1]){
      block(p,[side*.19,.447,.258],.348,.79,.022,side<0?'#b4b9bb':'#d4d7d4',yaw)
      block(p,[side*.19,.595,.276],.025,.135,.012,'#4b5154',yaw,k.metal)
      block(p,[side*.19,.859,.095],.27,.024,.17,'#252b2d',yaw)
      block(p,[side*.19,.875,.179],.285,.027,.035,'#a1a5a4',yaw)
      block(p,[side*.19,.875,.008],.285,.027,.035,'#a1a5a4',yaw)
    }
    for(const side of [-1,1]){
      block(p,[side*.365,.877,0],.05,.064,.50,'#929899',yaw)
    }
    block(p,[0,.88,0],.042,.06,.50,'#798080',yaw)
    block(p,[0,.899,-.17],.76,.045,.16,'#5a6064',yaw)
  }
  function redBox(x:number,y:number,z:number,yaw=0){
    const p=place(x,y,z,yaw)
    k.solid([x,z,.31,.28,yaw],y,.62)
    block(p,[0,.305,0],.31,.61,.28,'#ba302b',yaw)
    block(p,[0,.61,0],.322,.036,.29,'#cf4338',yaw)
    block(p,[0,.445,.145],.12,.035,.012,'#372824',yaw)
  }
  redBox(229.86,aisle,-132.97,-Math.PI/2)
  redBox(222.55,threshold,-124.30,Math.PI/2)

  function woodenStool(x:number,y:number,z:number,color='#9f7b48'){
    const p=place(x,y,z)
    k.solid([x,z,.298,.285],y,.37)
    block(p,[0,.355,0],.298,.035,.285,color)
    for(const a of [-1,1])for(const b of [-1,1])
      rod(p,[a*.127,.009,b*.12],[a*.10,.337,b*.10],.0195,color)
    for(const a of [-1,1]){
      rod(p,[a*.116,.132,-.10],[a*.116,.132,.10],.016,color)
      rod(p,[-.11,.132,a*.107],[.11,.132,a*.107],.016,color)
    }
  }
  function plasticStool(x:number,y:number,z:number,color:string){
    const p=place(x,y,z)
    k.solid([x,z,.285,.285],y,.36)
    block(p,[0,.344,0],.285,.032,.285,color)
    for(const side of [-1,1])for(const end of [-1,1]){
      rod(p,[side*.126,.007,end*.126],[side*.10,.332,end*.10],.029,color)
    }
    block(p,[0,.36,0],.105,.006,.038,'#4b4446')
  }
  function bottle(x:number,z:number,y:number){
    k.solid([x,z,.21,.21],y,.46)
    k.cylinders.push([x,y+.205,z,.21,.38,.21,'#286189'])
    for(const h of [.07,.15,.25,.33])
      k.cylinders.push([x,y+h,z,.219,.025,.219,'#356e93'])
    k.cylinders.push([x,y+.415,z,.10,.065,.10,'#24547b'])
    k.cylinders.push([x,y+.461,z,.108,.025,.108,'#276184'])
  }
  // 00:18: visible furniture in the open noodle shop and two blue water jugs.
  // These pieces sit behind or on the threshold, not in the public aisle.
  const noodleX=230.38,noodleZ=-142.66
  plasticStool(noodleX,eastFloor,noodleZ-.55,'#923b39')
  plasticStool(noodleX,eastFloor,noodleZ+.56,'#b4a0b7')
  {
    const x=230.68,z=noodleZ,p=place(x,eastFloor,z)
    k.solid([x,z,.48,1.18],eastFloor,.76)
    block(p,[0,.742,0],.48,.038,1.18,'#b0b6b5',0,k.metal)
    for(const a of [-1,1])for(const b of [-1,1])
      rod(p,[a*.188,.012,b*.48],[a*.188,.72,b*.48],.018,'#9b9d98')
  }
  bottle(229.16,-144.07,threshold)
  bottle(229.16,-143.80,threshold)

  // 00:20–00:24: the honey-coloured service counter with its open hinged
  // side panel, warmed glass display, low wooden stool, and red bin.
  // Counter body starts inside the x222.1 west facade; the swing panel
  // terminates at x222.79, before the outer step at x222.98.
  const counterX=221.755,counterZ=-137.05, counterHeight=.90
  k.solid([counterX,counterZ,.69,1.45],westFloor,counterHeight)
  k.boxes.push([counterX,westFloor+.435,counterZ,.67,.87,1.42,'#b67b2d'])
  k.boxes.push([222.098,westFloor+.50,counterZ,.018,.44,1.20,'#ece5d6'])
  k.metal.push([counterX,westFloor+.895,counterZ,.72,.045,1.48,'#b7b3a5'])
  k.boxes.push([222.098,westFloor+.07,counterZ,.036,.10,1.46,'#4a3930'])
  const panelZ=counterZ-.72
  k.solid([222.445,panelZ,.69,.043],threshold+.08,.74)
  k.boxes.push([222.445,threshold+.45,panelZ,.69,.74,.043,'#e2b97c'])
  for(const x of [222.12,222.695])for(const h of [.19,.56]){
    k.metal.push([x,threshold+h,panelZ-.026,.055,.049,.02,'#7d7669'])
  }
  k.metal.push([222.72,threshold+.47,panelZ+.036,.06,.036,.012,'#80796a'])
  woodenStool(222.48,threshold,counterZ+.84,'#c6a46d')
  {
    const x=222.22,z=counterZ-.83
    k.solid([x,z,.24,.26],threshold,.31)
    k.cylinders.push([x,threshold+.15,z,.24,.30,.24,'#b7342d'])
    k.cylinders.push([x,threshold+.307,z,.25,.025,.25,'#882724'])
  }
  // A compact heated display with actual tray rails. Its curved sheet
  // is emitted as a single translucent geometry below, not an opaque box.
  const displayBase=westFloor+counterHeight
  k.metal.push([221.71,displayBase+.025,counterZ,.49,.052,1.35,'#b6ad97'])
  for(const end of [-1,1]){
    k.steel.push([221.49,displayBase+.26,counterZ+end*.645,.035,.48,.035,'#827662'])
    k.steel.push([221.69,displayBase+.52,counterZ+end*.645,.36,.035,.035,'#9b8d74'])
  }
  k.lit.push([221.69,displayBase+.49,counterZ,.05,.025,1.25,'#ffdb8c'])
  for(let j=0;j<3;j++){
    const z=counterZ+(j-1)*.36
    k.metal.push([221.74,displayBase+.085,z,.36,.035,.325,'#b7b1a0'])
    for(let i=0;i<7;i++){
      const px=221.62+(i%3)*.105, pz=z-.10+Math.floor(i/3)*.092
      k.cylinders.push([px,displayBase+.12+(i%2)*.012,pz,.066,.048,.062,i%3?'#c18a37':'#d5a94c'])
    }
  }
  // Adjacent service window: steel worktop with a blue flask, red
  // containers and stacked bowls observed at 00:26.
  {
    const x=221.76,z=-134.84,p=place(x,westFloor,z)
    k.solid([x,z,.55,.92],westFloor,.88)
    block(p,[0,.424,0],.54,.848,.9,'#514744')
    block(p,[0,.871,0],.59,.044,.95,'#a3a39c',0,k.metal)
    k.cylinders.push([x+.03,westFloor+1.10,z-.26,.115,.44,.115,'#286cab'])
    k.boxes.push([x+.02,westFloor+1.025,z+.02,.145,.26,.14,'#b6372d'])
    k.cylinders.push([x+.06,westFloor+.95,z+.23,.15,.12,.15,'#d1c8aa'])
  }
  // Zhang Liang's open serving window: real shallow stainless counter
  // set back from the storefront and a few bowls/utensils only.
  {
    const x=229.79,z=-139.40,p=place(x,eastFloor,z)
    k.solid([x,z,.65,1.50],eastFloor,.89)
    block(p,[0,.43,0],.64,.86,1.49,'#797b77')
    block(p,[0,.874,0],.68,.042,1.53,'#c1c3bd',0,k.metal)
    for(let j=0;j<4;j++){
      const sz=z-.5+j*.33
      k.cylinders.push([x-.14,eastFloor+.935,sz,.18,.09,.18,'#a2a7a3'])
      k.cylinders.push([x-.14,eastFloor+.983,sz,.195,.015,.195,'#d2d4cc'])
    }
  }

  const verts:number[]=[],indices:number[]=[]
  const profile:Point[]=[[221.96,displayBase+.048,0],[221.967,displayBase+.20,0],
    [221.93,displayBase+.34,0],[221.82,displayBase+.465,0],
    [221.67,displayBase+.52,0],[221.48,displayBase+.52,0]]
  for(const [x,y] of profile){
    verts.push(x,y,counterZ-.655,x,y,counterZ+.655)
  }
  for(let j=0;j<profile.length-1;j++){const a=2*j;indices.push(a,a+1,a+2,a+2,a+1,a+3)}
  for(const side of [-1,1]){
    const n=verts.length/3
    for(const [x,y] of profile)verts.push(x,y,counterZ+side*.655)
    verts.push(221.48,displayBase+.048,counterZ+side*.655)
    for(let i=1;i<profile.length;i++)indices.push(n+profile.length,n+i-1,n+i)
  }
  const displayGlass=new BufferGeometry()
  displayGlass.setAttribute('position',new Float32BufferAttribute(verts,3));displayGlass.setIndex(indices);displayGlass.computeVertexNormals()
  return {kit:k,rods:tubes.geometry(),displayGlass, counterSign:[222.110,westFloor+.50,counterZ] as XYZ}
}
export function BoxPlazaGroundFloorDetail(){
  const detail=useMemo(buildBoxPlazaGroundFloorDetail,[])
  useEffect(()=>()=>{detail.rods.dispose();detail.displayGlass.dispose()},[detail])
  return <group name="BOX PLAZA ground floor filmed furniture and stalls">
    <SiteKit kit={detail.kit}/>
    <mesh geometry={detail.rods} castShadow receiveShadow><meshStandardMaterial vertexColors roughness={.67} metalness={.18}/></mesh>
    <mesh geometry={detail.displayGlass} castShadow>
      <meshPhysicalMaterial color="#eee3c6" roughness={.1} transparent opacity={.23} side={DoubleSide} depthWrite={false} clearcoat={.6}/>
    </mesh>
    <CampusSign position={detail.counterSign} rotation={[0,Math.PI/2,0]} color="#282521" fontSize={.16} maxWidth={1.12}>香酥味美</CampusSign>
  </group>
}
