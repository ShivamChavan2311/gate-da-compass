import { useEffect, useState } from 'react'
import { ArrowLeft, ArrowRight, Clock3, Play, Zap } from 'lucide-react'
import { questions, questionById, topicById, subjects, short, grade, accepted, blank, letters, ranked, type Store, type Attempt, type Question, type Response } from './model'
import { Heading, External, useClock, Back } from './ui'
type Update=(fn:(s:Store)=>Store)=>void
export function makeAttempt(ids:string[],mode:Attempt['mode'],duration:number):Attempt {
  const now=Date.now()
  return {ids,mode,position:0,responses:{},revealed:[],opened:now,deadline:now+duration*60000}
}
export function QuestionSource({q}:{q:Question}) {
  return q.source?<External href={q.source}>Open official paper · Q{q.number}{q.page?' · page '+q.page:''}</External>:null
}
export function QuestionDetails({id,start}:{id:string;start:(id:string)=>void}) {
  const q=questionById.get(id)
  const [show,Show]=useState(false)
  if(!q) return <Heading title="Question unavailable"/>
  return <><Back to={q.origin==='pyq'?'#/analysis':'#/practice'} label={q.origin==='pyq'?'PYQ Analysis':'Practice'}/><Heading title={q.origin==='pyq'?`GATE DA ${q.year} · Q${q.number}`:'Original practice question'} description={`${q.section} · ${q.type} · ${q.marks} mark${q.marks===1?'':'s'}${q.session?' · Session '+q.session:''}`}/>
    <section className="card padded"><h2>{topicById.get(q.topic||'')?.title||'Unclassified'}</h2>
      {q.prompt?<><p className="prompt">{q.prompt}</p>{q.options?.map((option,i)=><p key={option}>{letters[i]}. {option}</p>)}</>:<p>Open the paper to see the question as printed, including any equations and diagrams.</p>}
      {q.classificationNote&&<p>{q.classificationNote}</p>}
      <div className="chip-row"><QuestionSource q={q}/>{q.eligible&&<button className="button primary" onClick={()=>start(q.id)}>Practice this question</button>}<button className="button secondary" onClick={()=>Show(!show)}>{show?'Hide':'Reveal'} answer</button></div>
      {show&&<div className="feedback"><b>{accepted(q)}</b><p>{q.explanation||(!q.eligible?'The published key marks this item MTA (marks to all). It is excluded from graded practice.':'Answer from the official key.')}</p>{q.keySource&&<External href={q.keySource}>Official answer key</External>}</div>}
      {q.topic&&<a className="back" href={'#/topic/'+q.topic}>Related lesson and formula <ArrowRight size={15}/></a>}
    </section></>
}
export function Practice({store,update,start,quickStart}:{store:Store;update:Update;start:(ids:string[],mode:Attempt['mode'],duration:number)=>void;quickStart:()=>void}) {
  const [origin,O]=useState('original'),[mode,M]=useState<Attempt['mode']>('study'),[subjectsSelected,S]=useState<string[]>([]),[kind,K]=useState(''),[difficulty,F]=useState(''),[count,C]=useState(8),[duration,D]=useState(20)
  const pool=questions.filter(q=>q.eligible&&q.origin===origin&&(!subjectsSelected.length||subjectsSelected.includes(topicById.get(q.topic||'')?.subject||''))&&(!kind||q.type===kind)&&(!difficulty||q.difficulty===difficulty))
  if(store.attempt) return <Active store={store} update={update}/>
  return <><Heading title="Practice" description="Build a study set or a timed sectional test."/>
    <div className="detail-grid"><section className="card padded controls"><h2>Custom test</h2><div className="filter-bar flush"><label>Question bank<select value={origin} onChange={e=>{O(e.target.value);F('')}}><option value="original">Original practice</option><option value="pyq">Source-linked PYQs</option></select></label>
    <label>Mode<select aria-label="Mode" value={mode} onChange={e=>M(e.target.value as Attempt['mode'])}><option value="study">Study</option><option value="timed">Timed</option></select></label>
    <label>Type<select aria-label="Type" value={kind} onChange={e=>K(e.target.value)}><option value="">Any type</option>{['MCQ','MSQ','NAT'].map(k=><option key={k}>{k}</option>)}</select></label>
    {origin==='original'&&<label>Difficulty<select value={difficulty} onChange={e=>F(e.target.value)}><option value="">Any</option><option>Foundation</option><option>Intermediate</option></select></label>}
    <label>Questions<input type="number" value={count} min={1} max={195} onChange={e=>C(+e.target.value)}/></label>{mode==='timed'&&<label>Minutes<input type="number" value={duration} min={1} max={180} onChange={e=>D(+e.target.value)}/></label>}</div>
    <fieldset><legend>Subjects (optional)</legend><div className="subject-options">{subjects.map(s=><label key={s.id}><input type="checkbox" checked={subjectsSelected.includes(s.id)} onChange={e=>S(e.target.checked?[...subjectsSelected,s.id]:subjectsSelected.filter(id=>id!==s.id))}/>{short[s.id]}</label>)}</div></fieldset>
    <p role="status">{pool.length} available{count>pool.length?' · Lower the question count or broaden the filters.':''}</p>
    {origin==='pyq'&&<p>Use the linked paper for each prompt and answer using the printed option letters.</p>}
    <button className="button primary" disabled={!Number.isInteger(count)||count<1||count>pool.length||(mode==='timed'&&(!Number.isInteger(duration)||duration<1||duration>180))} onClick={()=>{const order=new Map(ranked(store).map(({topic},i)=>[topic.id,i]));start([...pool].sort((a,b)=>(order.get(a.topic||'')??99)-(order.get(b.topic||'')??99)).slice(0,count).map(q=>q.id),mode,duration)}}><Play size={16}/> Start practice</button></section>
    <aside className="stack"><section className="card padded"><div className="tile-icon peach"><Zap size={20}/></div><h2>10-minute practice</h2><p>A mixed set prioritized by reviews due, accuracy, and confidence.</p><button className="button primary" onClick={quickStart}>Start quick set <ArrowRight size={15}/></button></section>{store.results.length>0&&<a className="button secondary" href="#/results">Last attempt results</a>}</aside></div>
  </>
}
function Active({store,update}:{store:Store;update:Update}) {
  const attempt=store.attempt!
  const q=questionById.get(attempt.ids[attempt.position])!
  const answer=attempt.responses[q.id]||blank
  const revealed=attempt.revealed.includes(q.id)
  const now=useClock()
  const remaining=Math.max(0,Math.ceil((attempt.deadline-now)/1000))
  const elapsed=(a:Attempt)=>Math.max(0,Math.floor((Math.min(Date.now(),a.mode==='timed'?a.deadline:Infinity)-a.opened)/1000))
  function submit() {
    update(s=>{
      const a=s.attempt
      if(!a) return s
      const current=a.ids[a.position]
      const results=a.ids.map(id=>{const item=a.responses[id]||blank;return grade(questionById.get(id)!,{...item,seconds:item.seconds+(id===current?elapsed(a):0)})})
      return {...s,attempt:null,results,history:[...s.history,...results]}
    })
    location.hash='/results'
  }
  useEffect(()=>{if(attempt.mode==='timed'&&remaining===0) submit()},[attempt.mode,remaining])
  function respond(change:Partial<Response>) {
    if(revealed || attempt.mode==='timed'&&remaining===0)return
    update(s=>s.attempt?{...s,attempt:{...s.attempt,responses:{...s.attempt.responses,[q.id]:{...(s.attempt.responses[q.id]||blank),...change}}}}:s)
  }
  function go(position:number) {
    update(s=>{
      const a=s.attempt
      if(!a)return s
      const previous=a.responses[q.id]||blank
      return {...s,attempt:{...a,position,opened:Date.now(),responses:{...a.responses,[q.id]:{...previous,seconds:previous.seconds+elapsed(a)}}}}
    })
  }
  return <><Heading title={attempt.mode==='timed'?'Timed practice':'Study practice'} description={`Question ${attempt.position+1} of ${attempt.ids.length}`}>{attempt.mode==='timed'&&<span className="pill timer"><Clock3 size={18}/> {Math.floor(remaining/60)}:{String(remaining%60).padStart(2,'0')}</span>}</Heading>
    <div className="detail-grid"><section className="card padded"><div className="chip-row"><span className="pill">{q.type}</span><span className="pill">{q.marks} {q.marks===1?'mark':'marks'}</span><span className="pill">{q.origin==='pyq'?`${q.year} Q${q.number}`:'Original'}</span></div>
    <h2 className="prompt">{q.prompt||`GATE DA ${q.year} · Question ${q.number}`}</h2>
    {!q.prompt&&<p><QuestionSource q={q}/></p>}
    {q.type==='NAT'?<label>Numerical answer<input aria-label="Numerical answer" type="text" inputMode="decimal" value={answer.value} disabled={revealed} onChange={e=>respond({value:e.target.value})}/></label>:<fieldset className="answer-grid"><legend>{q.type==='MSQ'?'Select all that apply':'Select one option'}</legend>{letters.slice(0,q.options?.length||4).map((letter,i)=><label className={answer.value.includes(letter)?'chosen':''} key={letter}><input type={q.type==='MSQ'?'checkbox':'radio'} name={q.id} checked={answer.value.includes(letter)} disabled={revealed} onChange={()=>respond({value:q.type==='MCQ'?letter:answer.value.includes(letter)?answer.value.replace(letter,''):answer.value+letter})}/><strong>{letter}</strong> {q.options?.[i]||'Option '+letter}</label>)}</fieldset>}
    <div className="chip-row">
    <label className="inline"><input type="checkbox" checked={answer.guess} disabled={revealed} onChange={e=>respond({guess:e.target.checked})}/> Mark as guess</label>{!revealed&&answer.value&&<button className="link-button" onClick={()=>respond({value:''})}>Clear answer</button>}
    </div>
    {attempt.mode==='study'&&!revealed&&<button className="button secondary" onClick={()=>update(s=>s.attempt?{...s,attempt:{...s.attempt,revealed:[...s.attempt.revealed,q.id]}}:s)}>Reveal solution</button>}
    {revealed&&<div className="feedback"><b>{answer.value?(grade(q,answer).correct?'Correct':'Check the solution'):'Solution'} · {accepted(q)}</b><p>{q.explanation||'See the official key for the accepted answer.'}</p>{q.keySource&&<External href={q.keySource}>Official answer key</External>}{q.topic&&<p><a href={'#/topic/'+q.topic}>Related formula and lesson</a></p>}</div>}
    <div className="attempt-nav"><button className="button secondary" disabled={!attempt.position} onClick={()=>go(attempt.position-1)}><ArrowLeft size={16}/> Previous</button><button className="button secondary" disabled={attempt.position>=attempt.ids.length-1} onClick={()=>go(attempt.position+1)}>Next <ArrowRight size={16}/></button></div>
    </section><aside className="card padded"><h2>Question navigator</h2><div className="question-nav">{attempt.ids.map((id,i)=><button className={'button '+(i===attempt.position?'primary':attempt.responses[id]?.value?'answered':'secondary')} key={id} aria-label={'Question '+(i+1)} onClick={()=>go(i)}>{i+1}</button>)}</div><button className="button primary" onClick={submit}>Submit attempt</button></aside></div>
  </>
}
export function Results({store}:{store:Store}) {
  const results=store.results
  const earned=results.reduce((sum,r)=>sum+Math.max(0,r.earned),0), lost=results.reduce((sum,r)=>sum-Math.min(0,r.earned),0), possible=results.reduce((sum,r)=>sum+r.possible,0)
  return <><Heading title="Attempt Results" description={results.length?`Net score ${(earned-lost).toFixed(2)} / ${possible}`:'Complete a practice set to see your results.'}><a className="button primary" href="#/practice">Practice again</a></Heading>
  {!!results.length&&<><div className="stat-grid">{[['Marks earned',earned],['Marks lost',lost.toFixed(2)],['Unanswered marks',results.filter(r=>!r.value).reduce((sum,r)=>sum+r.possible,0)],['Guessed correct / other correct',results.filter(r=>r.correct&&r.guess).length+' / '+results.filter(r=>r.correct&&!r.guess).length]].map(([label,value])=><div className="card stat" key={label}><small>{label}</small><strong>{value}</strong></div>)}</div>
  <section className="card padded"><p>Net marks on flagged guesses: {results.filter(r=>r.guess).reduce((sum,r)=>sum+r.earned,0).toFixed(2)}. Wrong MCQs lose one third of their marks. MSQ and NAT have no negative marking.</p><div className="table-wrap"><table><thead><tr><th>Question</th><th>Your answer</th><th>Accepted</th><th>Time</th><th>Score</th></tr></thead><tbody>{results.map(r=>{const q=questionById.get(r.id);return <tr key={r.id}><th><a href={'#/question/'+r.id}>{q?.year?`${q.year} Q${q.number}`:topicById.get(q?.topic||'')?.title||r.id}</a></th><td>{r.value||'Skipped'}{r.guess?' · Guess':''}</td><td>{q?accepted(q):'Unavailable'}</td><td>{r.seconds}s</td><td>{r.earned.toFixed(2)}</td></tr>})}</tbody></table></div></section></>}
  </>
}
