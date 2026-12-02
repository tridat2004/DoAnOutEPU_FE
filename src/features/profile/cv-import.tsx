import { useMutation } from '@tanstack/react-query'
import { useState } from 'react'
import { api } from '../../lib/axios'
import { SkillPicker } from './skill-picker'
import { profileError, type SkillChoice } from './profile.api'
export function CvImport({projectId,onApply,disabled=false}:{projectId?:string;onApply:(skills:SkillChoice[])=>void;disabled?:boolean}) {
  const [open,setOpen]=useState(false),[text,setText]=useState(''),[file,setFile]=useState<File|null>(null),[choices,setChoices]=useState<SkillChoice[]>([])
  const extract=useMutation({mutationFn:async()=>{
    const base=projectId?`/projects/${projectId}/member-skills`:'/users/me/skills'
    if (file) {
      if(file.size>5*1024*1024) throw new Error('Choose a file up to 5 MB.')
      const form=new FormData();form.append('file',file)
      return (await api.post<{data:{skills:SkillChoice[]}}>(`${base}/import-file`,form,{timeout:95000,headers:{'Content-Type':'multipart/form-data'}})).data.data
    }
    return (await api.post<{data:{skills:SkillChoice[]}}>(`${base}/import`,{text},{timeout:80000})).data.data
  },onSuccess:data=>setChoices(data.skills)})
  return <div className="space-y-3"><button type="button" disabled={disabled||extract.isPending} onClick={()=>setOpen(!open)} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium">{open?'Close CV import':'Import from CV'}</button>
    {open && <div className="space-y-3 rounded-lg bg-slate-50 p-3"><p className="text-[11px] leading-5 text-slate-500">Upload PDF, DOCX or TXT (5 MB, up to 30 pages), or paste text. Extracted text is sent to the configured AI provider. The original file is not stored.</p>
    <label className="block text-xs">CV file<input type="file" accept=".pdf,.docx,.txt" disabled={disabled||extract.isPending} onChange={e=>{setFile(e.target.files?.[0]??null);extract.reset();setChoices([])}} className="mt-2 block w-full min-w-0 text-xs"/></label>
    {!file && <label className="block text-xs">CV text<textarea maxLength={12000} value={text} onChange={e=>{setText(e.target.value);extract.reset();setChoices([])}} disabled={disabled||extract.isPending} className="mt-1 min-h-24 w-full rounded-lg border border-slate-200 p-2"/></label>}
    <button type="button" disabled={disabled||extract.isPending||(!file&&text.trim().length<20)} onClick={()=>extract.mutate()} className="rounded-lg bg-slate-900 px-3 py-2 text-xs text-white disabled:opacity-50">{extract.isPending?'Extracting...':'Extract skills'}</button>
    {extract.error && <p role="alert" className="text-xs text-red-700">{profileError(extract.error,extract.error instanceof Error?extract.error.message:'Unable to extract skills.')}</p>}
    {extract.isSuccess && <><p className="text-xs text-slate-600">Review these unverified suggestions. Adjust levels or remove skills before using them.</p><SkillPicker value={choices} onChange={setChoices} allowCreate={false} disabled={disabled}/><button type="button" disabled={disabled||!choices.length} onClick={()=>{onApply(choices);setOpen(false);extract.reset();setChoices([])}} className="rounded-lg bg-blue-600 px-3 py-2 text-xs text-white disabled:opacity-50">Use these skills</button>{!choices.length&&<p className="text-xs">No supported skills found. You can add skills manually.</p>}</>}
    </div>}
  </div>
}
