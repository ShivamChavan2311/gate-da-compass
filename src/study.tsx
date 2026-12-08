import { useState } from 'react'
import { ArrowRight, ArrowUpRight, Bookmark, Check, ChevronRight, Clock3, Compass, CalendarDays, Zap } from 'lucide-react'
import { bank, topics, subjects, short, pyqs, originals, topicById, emptyLesson, statuses, ranked, day, targetTimestamp, countTime, type Store, type Lesson, type Topic } from './model'
import { Heading, External, Back, SubjectSelect, MathLine, useClock, quick, icons } from './ui'
type Update = (fn:(s:Store)=>Store)=>void

export function TargetInput({store,update}:{store:Store;update:Update}) {
  return <label>Personal target date<input type="date" value={store.target} onChange={e=>update(s=>({...s,target:e.target.value}))}/></label>
}
export function Home({store,update,start,search}:{store:Store;update:Update;start:()=>void;search:()=>void}) {
  const now=useClock(), target=targetTimestamp(store), parts=target===null?null:countTime(target,now)
  const next=topicById.get(store.last)||ranked(store)[0].topic
  const ready=topics.filter(t=>store.lessons[t.id]?.status===3).length
  const due=topics.filter(t=>store.lessons[t.id]?.due && store.lessons[t.id].due <= now).length
  return <>
    <header className="welcome"><div><p className="eyebrow"><span className="live-dot"/> GATE 2027 PREPARATION</p><h1>Your study compass.</h1><p>A focused workspace for Data Science and Artificial Intelligence.</p></div><button className="button secondary mobile-hide" onClick={search}>Search study material <span className="kbd">/</span></button></header>
    <div className="home-top">
      <section className="countdown">
        <div className="compass-art" aria-hidden="true"><div/><div/><div/><Compass size={170} strokeWidth={0.6}/></div>
        <div className="count-content"><div className="count-label"><CalendarDays size={16}/> EXAM COUNTDOWN</div>
        <h2>{bank.config.examTimestamp?'GATE DA 2027':target===null?'Get ready for GATE DA':'Your study target'}</h2>
        <div className="clock" aria-label="Time remaining">{['Days','Hours','Minutes','Seconds'].map((unit,i)=><div key={unit}><strong>{parts ? String(parts[i]).padStart(2,'0'):'--'}</strong><span>{unit}</span></div>)}</div>
        {target!==null && target<=now ? <p>{bank.config.examTimestamp?'The exam countdown has ended.':'Your target date has arrived.'}</p> :
          <p>{bank.config.examTimestamp && target!==null ? new Intl.DateTimeFormat('en-IN',{dateStyle:'long',...(bank.config.examDateOnly?{}:{timeStyle:'short'}),timeZone:'Asia/Kolkata'}).format(target)+(bank.config.examDateOnly?' · Session time pending':' IST') : target!==null ? new Intl.DateTimeFormat('en-IN',{dateStyle:'long',timeZone:'Asia/Kolkata'}).format(target)+' · 00:00 IST · Personal target' : 'The official DA session is pending. Set a personal target to start the clock.'}</p>}
        <div className="count-links">{!bank.config.examTimestamp&&<TargetInput store={store} update={update}/>}<External href={bank.config.schedule}>Official dates</External></div></div>
      </section>
      <section className="card resume"><div className="tile-icon peach"><Zap size={20}/></div><h2>{store.last?'Continue studying':'Start studying'}</h2><p>{store.last?'Pick up where you left off.':'Start with a high-impact topic or try a short mixed set.'}</p><a className="resume-topic" href={'#/topic/'+next.id}><div><small>{short[next.subject]}</small><strong>{next.title}</strong></div><ChevronRight size={19}/></a><button className="button primary" onClick={start}><Clock3 size={16}/> {store.attempt?'Resume practice':'Start 10-minute practice'}</button></section>
    </div>
    <div className="section-title"><h2>Study tools</h2></div>
    <div className="quick-grid">{quick.map(([name,desc,path,Icon,color])=><a className="card quick-card" key={path} href={'#/'+path}><div className={'tile-icon '+color}><Icon size={22}/></div><ArrowUpRight className="card-arrow" size={17}/><h3>{name}</h3><p>{desc}</p></a>)}</div>
    <div className="section-title"><h2>Subject roadmap</h2><a href="#/syllabus">View syllabus <ArrowRight size={16}/></a></div>
    <div className="roadmap">{subjects.map(s=>{const Icon=icons[s.id as keyof typeof icons]; const group=topics.filter(t=>t.subject===s.id);const finished=group.filter(t=>store.lessons[t.id]?.status===3).length; return <a className="card roadmap-card" key={s.id} href={'#/syllabus/'+s.id}><span className="tile-icon mint"><Icon size={18}/></span><div><strong>{short[s.id]}</strong><small>{group.length} topics · {finished} ready</small></div><ChevronRight size={16}/></a>})}</div>
    <div className="card home-progress"><strong>{ready} of {topics.length} topics exam-ready</strong><progress max={topics.length} value={ready}/><a href="#/progress">{due} reviews due <ArrowRight size={15}/></a></div>
  </>
}
export function Syllabus({subject,store}:{subject:string;store:Store}) {
  return <>
    <Heading title="Syllabus" description="Work through the verified 2027 DA syllabus and track your readiness."><External href={bank.config.syllabus}>IIT Madras syllabus</External></Heading>
    <div className="filter-bar"><SubjectSelect value={subject} onChange={s=>location.hash='/syllabus'+(s?'/'+s:'')}/><button className="button secondary" onClick={()=>print()}>Print revision sheet</button></div>
    <div className="group-grid">{subjects.filter(s=>!subject||s.id===subject).map(s=>{const group=topics.filter(t=>t.subject===s.id);const ready=group.filter(t=>store.lessons[t.id]?.status===3).length;return <section className="card padded" key={s.id}><h2>{s.title}</h2><div className="readiness"><progress max={group.length} value={ready}/><small>{ready}/{group.length} ready</small></div>{group.map(t=><div key={t.id} className="topic-row"><a href={'#/topic/'+t.id}><b>{t.title}</b><small>{t.scope}</small></a><span className="pill">{statuses[store.lessons[t.id]?.status||0]}</span><div className="print-only"><MathLine tex={t.formula}/><p>{t.summary}</p><p>{t.example}</p></div></div>)}<External href={s.source}>{s.id==='ga'?'Official aptitude syllabus':'Repository study guide'}</External></section>})}</div>
  </>
}
export function TopicPage({topic,store,update,start}:{topic:Topic;store:Store;update:Update;start:(id:string)=>void}) {
  const l=store.lessons[topic.id]||emptyLesson
  const save=(changes:Partial<Lesson>)=>update(s=>({...s,last:topic.id,lessons:{...s.lessons,[topic.id]:{...l,...changes}}}))
  const review=(easy:boolean)=>{const interval=easy?(l.interval===0?3:Math.min(60,l.interval*2)):1;save({reviewed:Date.now(),interval,due:Date.now()+interval*day})}
  const matching=pyqs.filter(q=>q.topic===topic.id)
  return <><Back to={'#/syllabus/'+topic.subject} label={short[topic.subject]}/><Heading title={topic.title} description={topic.scope}><button className={'button '+(l.bookmark?'primary':'secondary')} onClick={()=>save({bookmark:!l.bookmark})}><Bookmark size={17}/> {l.bookmark?'Bookmarked':'Bookmark'}</button></Heading>
    <div className="detail-grid"><div className="stack"><section className="card padded"><h2>What to know</h2><p>{topic.summary}</p><MathLine tex={topic.formula}/><h3>Worked example</h3><p>{topic.example}</p><h3>Common mistake</h3><p>{topic.trap}</p><h3>Revision checklist</h3><ul className="checks"><li><Check size={15}/> State the definition in your own words.</li><li><Check size={15}/> Explain the conditions for using the formula.</li><li><Check size={15}/> Redo the example without the solution.</li></ul>{topic.prerequisite&&<a href={'#/topic/'+topic.prerequisite}>Prerequisite: {topicById.get(topic.prerequisite)?.title} <ArrowRight size={14}/></a>}</section>
    <section className="card padded"><h2>Past questions</h2>{matching.length?<div className="chip-row">{matching.map(q=><a className="pill" key={q.id} href={'#/question/'+q.id}>{q.year} Q{q.number}</a>)}</div>:<p>No primary-topic matches in the three indexed papers.</p>}</section></div>
    <aside className="stack"><section className="card padded controls"><h2>Readiness</h2><label>Status<select aria-label="Status" value={l.status} onChange={e=>save({status:+e.target.value})}>{statuses.map((s,i)=><option key={s} value={i}>{s}</option>)}</select></label><label>Confidence<select aria-label="Confidence" value={l.confidence} onChange={e=>save({confidence:+e.target.value})}>{['Not rated','1 · Very unsure','2 · Unsure','3 · Fair','4 · Confident','5 · Very confident'].map((c,i)=><option key={c} value={i}>{c}</option>)}</select></label><button className="button secondary" onClick={()=>save({due:Date.now()+day,interval:1,reviewed:Date.now()})}>Revise tomorrow</button><p>{l.due?'Next review '+new Date(l.due).toLocaleDateString('en-IN'):'No review scheduled'}</p><div className="chip-row"><button className="button secondary" onClick={()=>review(false)}>Hard</button><button className="button secondary" onClick={()=>review(true)}>Easy</button></div></section>
    <section className="card padded"><h2>Check your understanding</h2><p>{originals.find(q=>q.topic===topic.id)?.type} · Original practice</p><button className="button primary" onClick={()=>start('original-'+topic.id)}>Practice this topic <ArrowRight size={15}/></button></section></aside></div>
  </>
}
export function Formulas() {
  const [subject,set]=useState('')
  return <><Heading title="Formula Book" description="Try to recall each result and its assumptions before revealing it."/><div className="filter-bar"><SubjectSelect value={subject} onChange={set}/><button className="button secondary" onClick={()=>print()}>Print formulas</button></div>
  {(!subject||['prob','la'].includes(subject))&&<div className="group-grid comparisons">{(!subject||subject==='prob')&&<section className="card padded"><h3>Independence vs mutual exclusion</h3><p>Independent events satisfy P(A ∩ B) = P(A)P(B). Disjoint events have intersection probability zero.</p><a href="#/topic/counting">Review probability laws</a></section>}{(!subject||subject==='la')&&<section className="card padded"><h3>Eigenvalues vs singular values</h3><p>Eigenvalues describe a square operator. Singular values describe Euclidean stretch and are always nonnegative.</p><a href="#/topic/spectral">Review spectral methods</a></section>}</div>}
  <div className="group-grid">{topics.filter(t=>!subject||subject===t.subject).map(t=><section key={t.id} className="card padded"><small>{short[t.subject]}</small><h3>{t.title}</h3><details><summary>Reveal formula or rule</summary><MathLine tex={t.formula}/><p>{t.summary}</p><p><b>Trap</b> {t.trap}</p></details><div className="print-only"><MathLine tex={t.formula}/><p>{t.trap}</p></div><div className="chip-row"><a href={'#/topic/'+t.id}>Topic and PYQs</a><a href={'#/question/original-'+t.id}>Practice question</a></div></section>)}</div></>
}
