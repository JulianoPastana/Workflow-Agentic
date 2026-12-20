import { createRoot } from 'react-dom/client'
import { createElement, lazy, Suspense } from 'react'
import './skills.css'

const Library=lazy(()=>import('./SkillsLibrary.jsx').then(module=>({default:module.Library})))
const PersonaLibrary=lazy(()=>import('./PersonaLibrary.jsx').then(module=>({default:module.PersonaLibrary})))
const preferences=new Map()
export function mountLibrary(container,props){
  const {kind}=props
  if(!preferences.has(kind)) preferences.set(kind,{query:'',order:'recent',view:'grid'})
  const root=createRoot(container)
  root.render(createElement(Suspense,{fallback:'Carregando biblioteca…'},
    createElement(kind==='persona'?PersonaLibrary:Library,{...props,preferences:preferences.get(kind)})))
  return ()=>root.unmount()
}
export function clearSearch(kind){
  if(preferences.has(kind)) preferences.get(kind).query=''
}
