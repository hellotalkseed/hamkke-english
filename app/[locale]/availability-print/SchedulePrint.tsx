"use client";
import { useState, useEffect } from "react";
import { clock, shift, sunday } from "./week";
import "./print.css";
import {languages,type Language} from "./labels";
import Regular from "./Regular";

type Teacher = {id:string; name:string; slug:string};
const zones: Record<string,string> = {
  "Asia/Seoul":"South Korea", "Asia/Ho_Chi_Minh":"Vietnam", "Asia/Manila":"Philippines",
  "Asia/Kuala_Lumpur":"Malaysia", "Asia/Tokyo":"Japan", "Asia/Shanghai":"China",
  "Asia/Singapore":"Singapore", "Asia/Taipei":"Taiwan", "Asia/Bangkok":"Thailand",
  "Asia/Hong_Kong":"Hong Kong", "Asia/Jakarta":"Indonesia (Jakarta)", "UTC":"UTC"
};
const label = (zone:string) => zones[zone] || zone.replaceAll("_"," ");

export default function SchedulePrint({teacherId}:{teacherId:string|null}) {
  const [teachers,setTeachers] = useState<Teacher[]>([]);
  const [slug,setSlug] = useState("");
  const [zone,setZone] = useState("Asia/Seoul");
  const [more,setMore] = useState<string[]>([]);
  const [regular,setRegular] = useState(true);
  const [lang,setLang] = useState<Language>("en");
  const [date,setDate] = useState("");
  const [minutes,setMinutes] = useState(30);
  const [error,setError] = useState("");
  const [revision,refresh] = useState(0);
  useEffect(()=>{
    const ac = new AbortController();
    setMore((Intl.supportedValuesOf?.("timeZone") || []).filter(z=>!zones[z]));
    fetch("/api/teachers",{cache:"no-store",signal:ac.signal}).then(async res=>{
      if(!res.ok) throw Error();
      const all:Teacher[] = (await res.json()).teachers;
      const list = all.filter(t=>t.slug && (!teacherId || t.id===teacherId));
      if (ac.signal.aborted) return;
      if (!list.length) return setError("No published teacher profile found. Check publication settings with the owner.");
      setTeachers(list);
      setSlug(list[0].slug);
    }).catch(()=>{if(!ac.signal.aborted) setError("Could not load teachers. Reload this page to retry.");});
    return ()=>ac.abort();
  },[teacherId]);
  const teacher = teachers.find(t=>t.slug===slug);
  const selected = date || (teacher ? clock(zone)(Date.now()).date : "");
  const start = selected && sunday(selected);
  return <main className="hk-sheet">
    <section className="hk-tools">
      <label>Teacher<select value={slug} onChange={e=>setSlug(e.target.value)}>
        {teachers.map(t=><option key={t.id} value={t.slug}>{t.name || t.slug}</option>)}
      </select></label>
      <label>Student’s time zone<select value={zone} onChange={e=>setZone(e.target.value)}>
        {Object.keys(zones).map(z=><option key={z} value={z}>{label(z)}</option>)}
        <optgroup label="Other time zones">{more.map(z=><option key={z} value={z}>{label(z)}</option>)}</optgroup>
      </select></label>
      <label>Schedule<select value={regular?"regular":"dated"} onChange={e=>setRegular(e.target.value==="regular")}>
        <option value="regular">Regular calendar</option><option value="dated">Specific week</option>
      </select></label>
      {!regular && <label>Week containing<input type="date" min="2000-01-01" max="2099-12-31" value={selected}
        onChange={e=>{if(e.target.validity.valid) setDate(e.target.value);}}/></label>}
      <label>PDF language<select value={lang} onChange={e=>setLang(e.target.value as Language)}>
        {Object.entries(languages).map(([code,title])=><option key={code} value={code}>{title}</option>)}
      </select></label>
      <label>Lesson<select value={minutes} onChange={e=>setMinutes(+e.target.value)}>
        {[25,30,50,60].map(n=><option key={n} value={n}>{n} min</option>)}
      </select></label>
    </section>
    {teacher && start ? <Regular key={[teacher.id,zone,minutes,revision,regular?"reg":start].join(":")} teacher={teacher}
      zone={zone} lang={lang} minutes={minutes} refresh={()=>refresh(r=>r+1)}
      start={regular?"":start} move={n=>setDate(shift(start,n))}/>
      : <p role="status">{error || "Loading teachers…"}</p>}
  </main>;
}
