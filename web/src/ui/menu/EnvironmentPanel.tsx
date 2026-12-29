import { useState, type PointerEvent } from 'react'
import { ChevronLeft, RotateCcw, Save, Trash2 } from 'lucide-react'
import { useShaderPackStore } from '../../engine/shaderPack/shaderPackStore'
import {
  lightingPresets, presetLighting, lightFields, lightKeys, loadLights, saveLights, limitLight, type LightKey, type LightPreset,
} from '../../engine/shaderPack/lightingModel'
import './environment.css'

function DirectionDial() {
  const angle = useShaderPackStore(s => s.lighting.azimuth)
  const setLight = useShaderPackStore(s => s.setLight)
  function drag(e: PointerEvent<HTMLDivElement>) {
    const rect = e.currentTarget.getBoundingClientRect()
    const x = e.clientX - rect.left - rect.width / 2
    const y = e.clientY - rect.top - rect.height / 2
    if (Math.hypot(x,y) > 8) setLight('azimuth', (Math.atan2(x,-y)*180/Math.PI + 360) % 360)
  }
  return <div className="light-dial" role="slider" tabIndex={0} aria-label="太阳方向盘"
    aria-valuemin={0} aria-valuemax={360} aria-valuenow={angle} aria-valuetext={angle+'°'}
    onKeyDown={e => {
      const step = e.shiftKey ? 10 : 1
      const moves: Record<string,number> = {
        ArrowLeft: angle-step, ArrowDown: angle-step, ArrowRight: angle+step, ArrowUp: angle+step,
        Home: 0, End: 360,
      }
      if (e.key in moves) { e.preventDefault(); setLight('azimuth', moves[e.key]) }
    }}
    onPointerDown={e => {
      e.currentTarget.focus({preventScroll:true})
      e.currentTarget.setPointerCapture(e.pointerId)
      drag(e)
    }}
    onPointerMove={e => { if(e.currentTarget.hasPointerCapture(e.pointerId)) drag(e) }}>
    <svg viewBox="0 0 144 144" aria-hidden="true">
      <circle cx="72" cy="72" r="52" fill="#ffffff07" stroke="#ffffff24"/>
      {Array.from({length:36},(_,i)=><path key={i} d={i%9 ? 'M72 21v4':'M72 21v9'}
        stroke="#ffffff80" transform={'rotate('+i*10+' 72 72)'}/>)}
      <g textAnchor="middle" fill="currentColor" fontSize="12">
        <text x="72" y="14">北</text><text x="135" y="76">东</text>
        <text x="72" y="140">南</text><text x="9" y="76">西</text>
      </g>
      <g transform={'rotate('+angle+' 72 72)'}>
        <path d="M72 72v33" stroke="#8898ad" strokeWidth="4" strokeLinecap="round"/>
        <path d="M72 72V29" stroke="#ffd38a" strokeWidth="2"/>
        <circle cx="72" cy="72" r="4" fill="#fff"/>
        <circle cx="72" cy="26" r="14" fill="#ffbf4a38"/>
        <circle cx="72" cy="26" r="8" fill="#ffcf75"/>
      </g>
    </svg>
  </div>
}

function LightField({ field }: {field:LightKey}) {
  const value = useShaderPackStore(s => s.lighting[field])
  const change = useShaderPackStore(s => s.setLight)
  const [label,min,max,step,unit] = lightFields[field]
  const [draft,setDraft] = useState<string|null>(null)
  const progress = (value-min)/(max-min)*100
  return <div className="light-field">
    <label htmlFor={'solar-'+field}>{label}</label>
    <input type="range" id={'solar-'+field} min={min} max={max} step={step}
      value={value} aria-valuetext={value+unit} style={{backgroundSize: progress+'% 100%'}}
      onChange={e=>change(field,e.currentTarget.valueAsNumber)}/>
    <div className="light-number">
      <input type="number" aria-label={label+'数值'} min={min} max={max} step={step}
        inputMode={step===1?'numeric':'decimal'} value={draft ?? value}
        onFocus={e=>e.currentTarget.select()}
        onChange={e=>{
          setDraft(e.target.value)
          const n=e.target.valueAsNumber
          if(n>=min && n<=max) change(field,n)
        }}
        onKeyDown={e=>{ if(e.key==='Enter') e.currentTarget.blur() }}
        onBlur={e=>{
          const n=e.target.valueAsNumber
          if(Number.isFinite(n)) change(field,limitLight(field,n))
          setDraft(null)
        }}/>
      <span>{unit}</span>
    </div>
  </div>
}

export function EnvironmentPanel({ onBack }: {onBack:()=>void}) {
  const {lighting, timeOfDay, applyLighting, atmosphere} = useShaderPackStore()
  const [saved,setSaved] = useState(loadLights)
  const [name,setName] = useState('')
  const [status,setStatus] = useState('')
  const [remove,setRemove] = useState('')
  const title = name.trim()
  const duplicate = saved.some(p=>p.name===title)
  const elevation = lighting.elevation*Math.PI/180
  const shadow = (10/Math.tan(elevation)).toFixed(1)
  function persist(list:LightPreset[],message:string) {
    if(!saveLights(list)) { setStatus('无法保存，请检查浏览器的本地存储权限。'); return }
    setSaved(list)
    setStatus(message)
    setRemove('')
    setName('')
  }
  return <div className="light-panel" aria-label="环境与光照" role="region">
    <div className="light-header">
      <button onClick={onBack} aria-label="返回画质设置"><ChevronLeft size={17}/>画质</button>
      <h2>环境与光照</h2>
      <button onClick={()=>{applyLighting(timeOfDay);setStatus('已恢复当前时段的默认光照');setRemove('')}}>
        <RotateCcw size={14}/>恢复默认</button>
    </div>
    <div className="light-scroll apple-scroll">
      <div className="light-sun">
        <DirectionDial/>
        <div className="light-summary">
          <div className="light-modes">
            {lightingPresets.map(p=>{
              const values = presetLighting(p,lighting)
              const active = timeOfDay===p.timeOfDay && lightKeys.every(k=>lighting[k]===values[k])
              const recommended = p.name==='下午'
              return <button key={p.name} aria-pressed={active}
                title={p.name==='阴天'?'柔和漫射光，保留当前角度':
                  (recommended?'推荐 · ':'')+values.azimuth+'° / '+values.elevation+'°'}
                onClick={()=>{
                  applyLighting(p.timeOfDay,values)
                  setStatus(p.name==='阴天'?'已应用阴天，保留当前太阳角度。':'')
                  setRemove('')
                }}>{p.name}{recommended && <span aria-label="推荐"/>}</button>
            })}
          </div>
          <strong><i style={{background:atmosphere.sunColor}}/>{lighting.azimuth}° · 仰角 {lighting.elevation}°</strong>
          <small>10 米高物体的平地影长约 {shadow} 米</small>
        </div>
      </div>
      {lightKeys.map(field=><LightField key={field} field={field}/>)}
      <form onSubmit={e=>{
        e.preventDefault()
        if(!title) return
        const entry = {name:title,timeOfDay,lighting}
        persist([entry,...saved.filter(p=>p.name!==title)], '已保存「'+title+'」')
      }}>
        <input aria-label="预设名称" placeholder="输入预设名称" value={name} maxLength={32}
          onChange={e=>{setName(e.target.value);setStatus('');setRemove('')}}/>
        <button type="submit" disabled={!title}><Save size={15}/>{duplicate?'更新同名预设':'保存预设'}</button>
      </form>
      <div className="light-status" role="status">{status || '预设保存在本机，点击名称即可应用。'}</div>
      {saved.map(p=><div className="light-saved" key={p.name}>
        <button onClick={()=>{applyLighting(p.timeOfDay,p.lighting);setStatus('已应用「'+p.name+'」');setRemove('')}}>
          <span>{p.name}</span><small>{p.timeOfDay==='day'?'白天':'黄昏'} · {p.lighting.azimuth}° / {p.lighting.elevation}°</small>
        </button>
        {remove===p.name ? <>
          <button onClick={()=>setRemove('')}>取消</button>
          <button onClick={()=>persist(saved.filter(v=>v.name!==p.name),'已删除「'+p.name+'」')}>确认删除</button>
        </> : <button aria-label={'删除预设 '+p.name} onClick={()=>setRemove(p.name)}><Trash2 size={15}/></button>}
      </div>)}
    </div>
  </div>
}
