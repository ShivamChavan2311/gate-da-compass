import { useEffect, useState, type ReactNode } from 'react'
import { ArrowUpRight, ArrowLeft, Bookmark, BookOpen, Sigma, ChartNoAxesColumnIncreasing, ClipboardCheck, Brain, Binary, Database, Network, Shapes, Calculator, Workflow } from 'lucide-react'
import katex from 'katex'
import { bank, topics, subjects, short } from './model'
export const icons = {ga:Shapes,prob:Sigma,la:Binary,calc:Calculator,dsa:Workflow,db:Database,ml:Brain,ai:Network}
export const useClock = () => {
  const [now,setNow] = useState(Date.now)
  useEffect(()=>{const timer=setInterval(()=>setNow(Date.now()),1000); return ()=>clearInterval(timer)},[])
  return now
}
export function MathLine({tex}:{tex:string}) {
  return <div className="equation" dangerouslySetInnerHTML={{__html:katex.renderToString(tex,{throwOnError:false,displayMode:true,trust:false})}} />
}
export function External({href,children}:{href:string; children:ReactNode}) {
  return <a className="external" href={href} target="_blank" rel="noreferrer">{children} <ArrowUpRight size={14}/></a>
}
export function Heading({title,description,children}:{title:string;description?:string;children?:ReactNode}) {
  return <header className="page-heading"><div><h1>{title}</h1>{description&&<p>{description}</p>}</div>{children}</header>
}
export function Back({to,label}:{to:string;label:string}) {
  return <a className="back" href={to}><ArrowLeft size={15}/> {label}</a>
}
export function SubjectSelect({value,onChange}:{value:string;onChange:(v:string)=>void}) {
  return <select aria-label="Subject" value={value} onChange={e=>onChange(e.target.value)}><option value="">All subjects</option>{subjects.map(s=><option key={s.id} value={s.id}>{short[s.id]}</option>)}</select>
}
export function TopicSelect({value,onChange,subject}:{value:string;onChange:(v:string)=>void;subject:string}) {
  return <select aria-label="Topic" value={value} onChange={e=>onChange(e.target.value)}><option value="">All topics</option>{topics.filter(t=>!subject||t.subject===subject).map(t=><option key={t.id} value={t.id}>{t.title}</option>)}</select>
}
export function ExamSource() { return <External href={bank.config.pattern}>Official paper pattern</External> }
export const quick = [
  ['Syllabus','All eight subjects','syllabus',BookOpen,'mint'],
  ['PYQ Analysis','2024–2026 papers','analysis',ChartNoAxesColumnIncreasing,'blue'],
  ['Practice','Study and timed tests','practice',ClipboardCheck,'peach'],
  ['Formula Book','Recall and compare','formulas',Sigma,'lavender'],
  ['My Progress','Plans and mistakes','progress',Bookmark,'mint'],
] as const
