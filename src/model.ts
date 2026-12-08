import raw from './bank.json' with { type: 'json' }

export type Kind = 'MCQ' | 'MSQ' | 'NAT'
export type Question = {
  id: string; origin: 'pyq' | 'original'; topic: string | null; type: Kind; marks: number
  answer: string[] | number[] | null; eligible: boolean; year?: number; number?: number
  session?: number; page?: number; classificationNote?: string | null; section: string; source?: string; keySource?: string; keyNote?: string | null
  prompt?: string; options?: string[]; explanation?: string; difficulty?: string
}
export const bank = raw
export const questions: Question[] = [...raw.pyqs, ...raw.originals] as Question[]
export const pyqs = questions.filter(q => q.origin === 'pyq')
export const originals = questions.filter(q => q.origin === 'original')
export const topics = raw.topics
export const subjects = raw.subjects
export type Topic = typeof topics[number]
export const topicById = new Map(topics.map(t => [t.id, t]))
export const subjectById = new Map(subjects.map(s => [s.id, s]))
export const questionById = new Map(questions.map(q => [q.id, q]))
export const letters = ['A', 'B', 'C', 'D']
export const statuses = ['Unstarted', 'Learning', 'Practiced', 'Exam-ready']
export const labels = ['Concept', 'Calculation', 'Misreading', 'Guessing', 'Time pressure']
export const short: Record<string, string> = {ga:'General Aptitude', prob:'Probability & Statistics', la:'Linear Algebra', calc:'Calculus & Optimization', dsa:'Programming & Algorithms', db:'Databases & Warehousing', ml:'Machine Learning', ai:'Artificial Intelligence'}

export type Response = {value: string; guess: boolean; seconds: number}
export type Attempt = {ids: string[]; responses: Record<string, Response>; position: number; mode: 'study' | 'timed'; deadline: number; opened: number; revealed: string[]}
export type Result = Response & {id: string; at: number; correct: boolean; earned: number; possible: number}
export type Lesson = {status: number; confidence: number; bookmark: boolean; due: number; interval: number; reviewed: number}
export type Store = {version: 1; lessons: Record<string, Lesson>; history: Result[]; mistakes: Record<string,{label:string; note:string}>; attempt: Attempt | null; results: Result[]; last: string; target: string; minutes: number; plan: string[]}
export const emptyLesson: Lesson = {status:0, confidence:0, bookmark:false, due:0, interval:0, reviewed:0}
export const fresh = (): Store => ({version:1, lessons:{}, history:[], mistakes:{}, attempt:null, results:[], last:'', target:'', minutes:30, plan:[]})
export const storageKey = 'gate-da-compass-progress-v1'
export const blank: Response = {value:'', guess:false, seconds:0}
export const day = 86400000
export const countTime = (timestamp: number, now: number) => {
  const seconds = Math.max(0, Math.ceil((timestamp - now) / 1000))
  return [Math.floor(seconds/86400), Math.floor(seconds/3600)%24, Math.floor(seconds/60)%60, seconds%60]
}
export function targetTimestamp(store: Store) {
  return bank.config.examTimestamp ? Date.parse(bank.config.examTimestamp) : store.target ? Date.parse(store.target + 'T00:00:00+05:30') : null
}
export function grade(q:Question, answer: Response, at = Date.now()): Result {
  const value = answer.value.trim()
  let correct = false
  if (q.answer && value) {
    if (q.type === 'NAT') {
      const n = Number(value)
      correct = Number.isFinite(n) && /^[-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?$/i.test(value) && n >= Number(q.answer[0]) && n <= Number(q.answer[1])
    } else {
      correct = [...value].sort().join('') === [...q.answer].sort().join('')
    }
  }
  return {...answer, id:q.id, at, correct, earned:correct ? q.marks : value && q.type === 'MCQ' ? -q.marks / 3 : 0, possible:q.marks}
}
export function accepted(q:Question) {
  if (!q.answer) return q.keyNote || 'Review only'
  return q.type === 'NAT' && q.answer[0] !== q.answer[1] ? q.answer.join(' to ') : [...new Set<string | number>(q.answer)].join(', ')
}
export function ranked(store:Store, now = Date.now()) {
  return topics.map(topic => {
    const lesson = store.lessons[topic.id] || emptyLesson
    const trials = store.history.filter(r => r.value && questionById.get(r.id)?.topic === topic.id)
    const errors = trials.filter(r => !r.correct).length
    const accuracy = trials.length ? 1-errors/trials.length : null
    const due = lesson.due > 0 && lesson.due <= now
    const marks = bank.topicForecast[topic.id as keyof typeof bank.topicForecast].marks.reduce((a,b)=>a+b,0)/bank.years.length
    const staleness = lesson.reviewed ? Math.min(3, (now-lesson.reviewed)/day/7) : 2
    const score = (accuracy === null ? 1 : (1-accuracy)*5)+ (due ? 4 : 0) + marks/2 + (5-lesson.confidence)/3 + staleness - lesson.status*.75
    return {topic, score, reason:[due ? 'Review due' : lesson.reviewed ? `Reviewed ${Math.floor((now-lesson.reviewed)/day)}d ago` : 'New to review', accuracy === null ? 'no attempts' : `${Math.round(accuracy*100)}% accuracy`, `${marks.toFixed(1)} historical marks/year`, lesson.confidence ? `confidence ${lesson.confidence}/5` : 'confidence unset'].join(' · ')}
  }).sort((a,b)=>b.score-a.score)
}
const object = (value:unknown):value is Record<string,unknown> => !!value && typeof value === 'object' && !Array.isArray(value)
const number = (value:unknown,min=0,max=Infinity):value is number => typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max
const string = (value:unknown):value is string => typeof value === 'string'
const response = (v:unknown):v is Response => object(v) && string(v.value) && typeof v.guess === 'boolean' && number(v.seconds)
const result = (v:unknown) => object(v) && string(v.id) && number(v.at) && typeof v.correct==='boolean' && number(v.earned,-2,2) && number(v.possible,1,2) && response(v)
export function readBackup(value:unknown): Store {
  if (!object(value) || value.version !== 1 || !object(value.lessons) || !object(value.mistakes) ||
    !Array.isArray(value.history) || !value.history.every(result) || !Array.isArray(value.results) || !value.results.every(result) ||
    !string(value.last) || !string(value.target) || (value.target && (!/^\d{4}-\d{2}-\d{2}$/.test(value.target) || !Number.isFinite(Date.parse(value.target)))) ||
    !number(value.minutes,5,600) || !Array.isArray(value.plan) || !value.plan.every(string)) throw new Error('This is not a valid Compass v1 backup.')
  if (!Object.values(value.lessons).every(v=>object(v) && number(v.status,0,3) && Number.isInteger(v.status) && number(v.confidence,0,5) && typeof v.bookmark==='boolean' && number(v.due) && number(v.interval) && number(v.reviewed)) ||
    !Object.values(value.mistakes).every(v=>object(v) && string(v.label) && string(v.note))) throw new Error('The backup contains invalid lesson or mistake records.')
  const a = value.attempt
  if (a !== null && (!object(a) || !Array.isArray(a.ids) || !a.ids.length || !a.ids.every(id=>string(id) && questionById.get(id)?.eligible) || !number(a.position,0,a.ids.length-1) || !Number.isInteger(a.position) ||
    !['timed','study'].includes(String(a.mode)) || !number(a.deadline) || !number(a.opened) || !object(a.responses) ||
    !Object.values(a.responses).every(response) || !Array.isArray(a.revealed) || !a.revealed.every(string))) throw new Error('The backup contains an invalid or incompatible active attempt.')
  return value as unknown as Store
}
export function download(name:string, data:string, type:string) {
  const url = URL.createObjectURL(new Blob([data],{type}))
  const link = Object.assign(document.createElement('a'),{href:url,download:name})
  link.click()
  setTimeout(()=>URL.revokeObjectURL(url),1000)
}
