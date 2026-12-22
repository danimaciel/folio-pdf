'use strict'
// Keep the answers on this device only. Loaded last, so nothing is saved before the
// person decides what to do with an earlier draft.
;(()=>{
 const KEY='folio-curriculo',DAYS=15
 const dialog=$('resume')
 function read(){
  try{
   const d=JSON.parse(localStorage.getItem(KEY))
   if(!d||!Array.isArray(d.answers)||d.answers.length!==fields.length||!d.answers.every(s=>typeof s==='string'))return null
   if(!(Date.now()-d.savedAt<DAYS*864e5)||!d.answers.some(s=>s.trim()))return null
   return d
  }catch{return null}
 }
 function erase(){try{localStorage.removeItem(KEY)}catch{}}
 function save(){
  if(!answers.some(s=>s.trim()))return erase()
  // An edit started from the review returns to the review.
  try{localStorage.setItem(KEY,JSON.stringify({answers,step:editing?fields.length:i,savedAt:Date.now()}))}catch{}
 }
 const enable=()=>{window.saveDraft=save}
 const draft=read()
 if(!draft){erase();enable();return}
 dialog.oncancel=e=>e.preventDefault()
 $('resumeYes').onclick=()=>{
  draft.answers.forEach((s,n)=>{answers[n]=s.slice(0,fields[n][3])})
  dialog.close();enable()
  show(Number.isInteger(draft.step)?Math.min(Math.max(draft.step,0),fields.length):0)
 }
 $('resumeNo').onclick=()=>{erase();dialog.close();enable();show(0)}
 dialog.showModal()
})()
