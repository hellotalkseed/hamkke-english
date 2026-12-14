"use client";
import {useEffect,useState} from "react";
import "./regular.css";
import {day,shift} from "./week";

import {labels,zoneLabel,type Language} from "./labels";

type Data={days:number[][];busy:number[][]};
function Grid({days,busy,start,lang}:Data & {start:string;lang:Language}){
  const l=labels[lang];
  const fmt=new Intl.DateTimeFormat(lang,{hour:"numeric",minute:"2-digit",hourCycle:"h12",timeZone:"UTC"});
  const stamp=(t:number)=>fmt.format(t*60000);
  const names=days.map((_,i)=>day(shift(start||"2026-01-04",i)).toLocaleDateString(lang,{weekday:"short",timeZone:"UTC"}));
  const slots=[...days.flat(),...busy.flat()];
  if(!slots.length)return <p className="rg-empty">{l.empty}</p>;
  const from=Math.min(...slots),to=Math.max(...slots);
  const times=Array.from({length:(to-from)/30+1},(_,i)=>from+i*30);
  return <div className="rg-scroll"><table className={"rg-table "+(times.length>39?"rg-tight":times.length>30?"rg-mid":"")}>
    <thead><tr><th scope="col">{l.time}</th>{names.map((n,i)=><th key={n} scope="col">{n}{start && <small>{day(shift(start,i)).toLocaleDateString(lang,{month:"short",day:"numeric",timeZone:"UTC"})}</small>}</th>)}</tr></thead>
    <tbody>{times.map(t=><tr key={t}>
      <th scope="row">{stamp(t)}</th>
      {days.map((d,i)=>{
        const taken=busy[i].includes(t);
        return <td key={i} aria-label={taken?l.busy:undefined} title={taken?l.busy:undefined} className={taken?"rg-busy":d.includes(t)?"rg-open":""}>
          {taken?"–":d.includes(t)?l.free:""}
        </td>;
      })}
    </tr>)}</tbody>
  </table></div>;
}
export default function Regular({teacher,zone,lang,minutes,refresh,start,move}:{
 teacher:{id:string;name:string;slug:string};zone:string;lang:Language;minutes:number;refresh:()=>void;start:string;move:(n:number)=>void
}){
 const l=labels[lang];
 const [days,setDays]=useState<Data|null>(null);
 const [error,setError]=useState("");
 useEffect(()=>{
   const ac=new AbortController();
   const query=new URLSearchParams({teacher:teacher.id,zone,minutes:String(minutes)});
   if(start)query.set("start",start);
   fetch("/api/admin/teachers/regular-print?"+query,{signal:ac.signal,cache:"no-store"}).then(async res=>{
     if(res.status===409)throw Error("Check missing time zones or recurring schedules for active students.");
     if(!res.ok)throw Error();
     const data=await res.json();
     if(!Array.isArray(data.days)||data.days.length!==7)throw Error();
     if(!ac.signal.aborted)setDays(data);
   }).catch(e=>{if(!ac.signal.aborted)setError(String(e.message).startsWith("Check missing")?e.message:"Unable to verify the schedule. Refresh to retry.");});
   return ()=>ac.abort();
 },[teacher.id,zone,minutes,start]);
 return <>
  <nav className="hk-actions">{start && <><button onClick={()=>move(-7)}>← Previous week</button><button onClick={()=>move(7)}>Next week →</button></>}<button onClick={refresh}>Refresh</button>
    <button disabled={!days} onClick={()=>window.print()}>Print / Save PDF</button></nav>
  {days?<article lang={lang} className="hk-paper rg">
    <header><strong>HAMKKE ENGLISH</strong><span>hamkkeenglish.com</span></header>
    <div className="rg-title"><div><h1>{start?l.week+" · "+day(start).getUTCFullYear():l.title}</h1>
      <p>{l.lesson(teacher.name||teacher.slug,minutes)}</p></div>
      <b>{zoneLabel(zone,lang)}</b></div>
    <div className="rg-key"><b>{l.free}</b><b>– {l.busy}</b><span>{l.hint}</span></div>
    <Grid {...days} start={start} lang={lang}/>
    <footer>{l.footer}</footer>
  </article>:<p role="status">{error||"Checking regular openings…"}</p>}
 </>;
}
