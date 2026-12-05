import { places } from './locations'
import eastAsiaLand from './eastAsiaLand.json'

export type Coord = [number,number]
export const streams:{name:string;points:Coord[]}[]=[
  {name:'长江',points:[[100.2,26.9],[101.1,27.9],[102.1,26.1],[103.3,26.5],[103.9,28.6],[104.63,28.76],[105.44,28.88],[106.56,29.56],[107.40,29.72],[108.36,30.82],[109.58,31.04],[110.04,31.02],[110.7,30.98],[111.30,30.70],[112.2,30.33],[112.54,29.78],[113.1,29.45],[113.78,29.98],[114.30,30.54],[114.85,30.45],[115.2,30.16],[115.98,29.72],[116.22,29.75],[116.60,30.03],[117.05,30.50],[117.81,30.91],[118.36,31.35],[118.76,32.12],[119.44,32.25],[120.01,31.95],[121.1,31.78],[121.83,31.47]]},
  {name:'黄河',points:[[98.1,35],[100.50,34.1],[102.08,33.66],[102.1,35.93],[103.83,36.06],[104.70,36.6],[105.60,37.54],[106.40,38.50],[106.80,39.6],[107.4,40.7],[109.90,40.55],[111.1,39.95],[110.7,38.9],[110.50,37.5],[110.42,36.2],[110.30,34.62],[111.19,34.78],[112.44,34.91],[113.65,34.92],[114.31,34.81],[115.11,35.25],[116.05,35.95],[116.99,36.70],[117.6,37.25],[119.18,37.80]]},
  {name:'汉水',points:[[106.70,33.08],[107.03,33.07],[108.11,32.94],[109.02,32.69],[110.8,32.67],[111.48,32.54],[112.14,32.06],[112.39,31.70],[112.65,30.81],[113.48,30.45],[114.27,30.57]]},
  {name:'湘江',points:[[110.80,25.61],[111.62,26.44],[112.57,26.90],[112.96,27.84],[112.95,28.18],[112.96,28.82],[112.88,29.34],[113.10,29.45]]},
  {name:'赣江',points:[[114.92,25.85],[114.98,27.1],[115.13,27.58],[115.79,28.3],[115.91,28.67],[116.10,29.10],[116.22,29.75]]},
  {name:'运河',points:[[116.46,39.9],[117.18,39.12],[116.33,37.45],[115.99,36.46],[116.58,35.43],[117.22,34.27],[118.56,34.12],[119.02,33.61],[119.42,32.39],[119.44,32.25],[119.97,31.78],[120.61,31.31],[120.76,30.77],[120.16,30.25]]},
]
export const ridges:{name:string;pos:Coord;rotation:number}[]=[
  {name:'秦 岭',pos:[108.2,33.73],rotation:4},{name:'大 巴 山',pos:[107.50,31.92],rotation:17},{name:'巫 山',pos:[110.20,31.68],rotation:-35},
  {name:'南 岭',pos:[112.9,25.23],rotation:2},{name:'武 夷 山',pos:[117.65,27.61],rotation:-40},{name:'太 行 山',pos:[113.3,37.05],rotation:-45},
]
export const priority=['长安','洛阳','黄鹤楼','庐山','洞庭湖','扬州','杭州','三峡','泰山']
export const px=(ll:Coord):Coord=>[(ll[0]-102.1)*32.4+16,(37.5-ll[1])*40.4+24]
const coords=new Map(places.map(p=>[p.id,px([p.lng,p.lat])]))
export const coord=(name:string)=>coords.get(name)!
export const path=(points:Coord[])=>points.map((p,i)=>(i?'L':'M')+p.map(v=>v.toFixed(2)).join(' ')).join(' ')
export const landPath=eastAsiaLand.map(ring=>path(ring.map(([lng,lat])=>px([lng,lat])))+'Z').join(' ')

export interface MapCamera { x:number; y:number; width:number }

export function fitPlaces(ids: string[], ratio: number, minimum=225): MapCamera {
  const points = ids.map(coord)
  const xs = points.map(([x])=>x), ys = points.map(([,y])=>y)
  const left=Math.min(...xs),right=Math.max(...xs),top=Math.min(...ys),bottom=Math.max(...ys)
  return { x:(left+right)/2,y:(top+bottom)/2,width:Math.max(minimum,right-left+120,(bottom-top+100)*ratio) }
}

export function zoomAt(camera: MapCamera, factor: number, anchorX=camera.x, anchorY=camera.y): MapCamera {
  const width=Math.min(2200,Math.max(36,camera.width*factor)), scale=width/camera.width
  return {width,x:anchorX+(camera.x-anchorX)*scale,y:anchorY+(camera.y-anchorY)*scale}
}
