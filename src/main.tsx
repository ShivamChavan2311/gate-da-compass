import { useState, useEffect, useRef } from 'react'
import { createRoot } from 'react-dom/client'
import { ArrowRight, BookOpen, ChartNoAxesColumnIncreasing, ClipboardCheck, Compass, House, Menu, Search, Settings2, Sigma, TrendingUp, X, Bookmark } from 'lucide-react'
import { fresh, storageKey, readBackup, ranked, topics, questions, topicById, type Store, type Attempt } from './model'
import { Home, Syllabus, TopicPage, Formulas } from './study'
import { Analysis, Forecast } from './analysis'
import { Practice, Results, QuestionDetails, makeAttempt } from './practice'
import { Progress, Settings } from './progress'
import { Heading } from './ui'
import 'katex/dist/katex.min.css'
import './styles.css'

const navigation=[
  ['','Home',House],['syllabus','Syllabus',BookOpen],['analysis','PYQ Analysis',ChartNoAxesColumnIncreasing],
  ['forecast','2027 Forecast',TrendingUp],['formulas','Formula Book',Sigma],['practice','Practice',ClipboardCheck],
  ['progress','My Progress',Bookmark],['settings','Settings & Backup',Settings2],
] as const
const path=()=>window.location.hash.replace(/^#\/?/,'').split('/')
function initial():{store:Store;failed:boolean} {
  try { const value=localStorage.getItem(storageKey);return {store:value?readBackup(JSON.parse(value)):fresh(),failed:false} }
  catch { return {store:fresh(),failed:true} }
}
function SearchDialog({close}:{close:()=>void}) {
  const [query,Q]=useState('')
  const dialog=useRef<HTMLDialogElement>(null)
  useEffect(()=>{dialog.current?.showModal()},[])
  const synonyms:Record<string,string>={prob:'probability',stats:'statistics',lda:'linear discriminant',clt:'central limit',svd:'singular value',ds:'data structures',ml:'machine learning',dbms:'database',ga:'general aptitude'}
  const terms=query.toLowerCase().trim().split(/\s+/).filter(Boolean).map(t=>synonyms[t]||t)
  const match=(text:string)=>terms.every(t=>text.toLowerCase().includes(t))
  const entries=[
    ...topics.map(t=>({title:t.title,kind:'Lesson & formula',url:'#/topic/'+t.id,text:[t.title,t.summary,t.scope,t.formula,t.example,t.trap].join(' ')})),
    ...questions.map(q=>{const title=q.year?`${q.year} Q${q.number}`:q.prompt||q.id;return {title,kind:q.year?'Past question':'Original practice',url:'#/question/'+q.id,text:[title,q.type,topicById.get(q.topic||'')?.title,topicById.get(q.topic||'')?.scope,q.year?'GATE DA PYQ':'',q.explanation].join(' ')}}),
  ]
  const results=terms.length?entries.filter(e=>match(e.text)).slice(0,30):[]
  return <dialog ref={dialog} className="search-dialog" onCancel={e=>{e.preventDefault();close()}}><div className="search-input"><Search size={20}/><input autoFocus aria-label="Search study material" placeholder="Search topics, formulas and questions…" value={query} onChange={e=>Q(e.target.value)}/><button className="icon-button" aria-label="Close search" onClick={close}><X size={20}/></button></div><div className="search-results">{results.length?results.map(r=><a key={r.url} href={r.url} onClick={close}><div><small>{r.kind}</small><b>{r.title}</b></div><ArrowRight size={16}/></a>):<p>{terms.length?'No matches. Try a topic name, abbreviation, or a year and question number.':'Try “PCA”, “Bayes”, or “2026 Q14”.'}</p>}</div></dialog>
}
function App() {
  const [saved]=useState(initial)
  const [store,update]=useState(saved.store),[storageError,ErrorState]=useState(saved.failed)
  const [route,Route]=useState(path),[mobile,Mobile]=useState(false),[search,SearchDialogState]=useState(false)
  const mounted=useRef(false)
  const [page,id]=route
  useEffect(()=>{
    const change=()=>{Route(path());Mobile(false);window.scrollTo(0,0)}
    window.addEventListener('hashchange',change)
    const shortcut=(e:KeyboardEvent)=>{if((e.key==='/'||e.key.toLowerCase()==='k'&&(e.ctrlKey||e.metaKey))&&!(e.target instanceof HTMLElement&&e.target.closest('input, textarea, select, [contenteditable]'))){e.preventDefault();SearchDialogState(true)}}
    window.addEventListener('keydown',shortcut)
    return ()=>{window.removeEventListener('hashchange',change);window.removeEventListener('keydown',shortcut)}
  },[])
  useEffect(()=>{
    if(!mounted.current){mounted.current=true;if(saved.failed)return}
    try{localStorage.setItem(storageKey,JSON.stringify(store));ErrorState(false)}catch{ErrorState(true)}
  },[store,saved.failed])
  useEffect(()=>{if(page==='topic'&&topicById.has(id))update(s=>s.last===id?s:{...s,last:id})},[page,id])
  const start=(ids:string[],mode:Attempt['mode'],duration:number)=>{const attempt=makeAttempt(ids,mode,duration);update(s=>s.attempt?s:{...s,attempt});location.hash='/practice'}
  const single=(id:string)=>start([id],'study',10)
  const quick=()=>start(ranked(store).slice(0,6).map(r=>'original-'+r.topic.id),'timed',10)
  const lesson=topicById.get(id)
  const active=page==='topic'?'syllabus':page==='question'?'analysis':page==='results'?'practice':page
  let content
  switch(page) {
    case '': content=<Home store={store} update={update} start={quick} search={()=>SearchDialogState(true)}/>;break
    case 'syllabus':content=<Syllabus subject={id||''} store={store}/>;break
    case 'topic':content=lesson?<TopicPage key={id} topic={lesson} store={store} update={update} start={single}/>:<Heading title="Topic unavailable"/>;break
    case 'analysis':content=<Analysis key={id} initialTopic={id}/>;break
    case 'forecast':content=<Forecast/>;break
    case 'formulas':content=<Formulas/>;break
    case 'practice':content=<Practice store={store} update={update} start={start} quickStart={quick}/>;break
    case 'question':content=<QuestionDetails key={id} id={id} start={single}/>;break
    case 'results':content=<Results store={store}/>;break
    case 'progress':content=<Progress store={store} update={update}/>;break
    case 'settings':content=<Settings store={store} update={update}/>;break
    default:content=<Heading title="Page unavailable"><a href="#/">Return home</a></Heading>
  }
  return <div className="app">
    <a className="skip-link" href="#main-content" onClick={e=>{e.preventDefault();document.querySelector<HTMLElement>('main')?.focus()}}>Skip to content</a>
    <aside className={'sidebar '+(mobile?'sidebar-open':'')}>
      <a className="brand" href="#/"><span className="brand-mark"><Compass size={24} strokeWidth={1.8}/></span><div><strong>GATE DA Compass</strong><small>2027 STUDY WORKSPACE</small></div></a>
      <div className="sidebar-label">WORKSPACE</div>
      <nav aria-label="Study navigation">{navigation.map(([route,label,Icon])=><a key={label} className={route===active?'current':''} aria-current={route===active?'page':undefined} href={'#/'+route}><Icon size={18} strokeWidth={1.75}/>{label}</a>)}</nav>
      <div className="sidebar-foot"><span className="live-dot"/> Progress saved on this device</div>
    </aside>
    {mobile&&<button className="scrim" aria-label="Close navigation" onClick={()=>Mobile(false)}/>}
    <div className="workspace">
      <header className="topbar"><div className="top-title"><button className="icon-button mobile-menu" aria-label="Toggle navigation" aria-expanded={mobile} onClick={()=>Mobile(!mobile)}><Menu size={23}/></button><span>{navigation.find(n=>n[0]===active)?.[1]||'Workspace'}</span></div><button className="top-search" onClick={()=>SearchDialogState(true)}><Search size={17}/> <span>Search</span> <kbd>/</kbd></button></header>
      <main id="main-content" tabIndex={-1}>{storageError&&<div className="notice" role="status">Saved progress could not be loaded or written. This session can continue. Export a backup in Settings if storage is unavailable.</div>}{content}</main>
    </div>
    {search&&<SearchDialog close={()=>SearchDialogState(false)}/>}
  </div>
}
createRoot(document.getElementById('root')!).render(<App/>)
