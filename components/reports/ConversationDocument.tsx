"use client";

import { familyLabel } from "@/lib/reports/familyLabels";
import { hasTranslation,isFamilyLanguage, type TermAssessment } from "@/lib/reports/termAssessment";
import "./term-review.css";

const skills = [
  ["comprehension", "Listening and responding"],
  ["interaction", "Conversation and turn-taking"],
  ["expression", "Expressing ideas"],
  ["language", "Vocabulary and grammar"],
  ["clarity", "Fluency and pronunciation"],
] as const;

export default function ConversationDocument({ data:original, student, enrollment, teacher }: {
  data: TermAssessment; student: string; enrollment: string; teacher: string;
}) {
  const data=original;
  const language=hasTranslation(data) && isFamilyLanguage(data.familyLanguage) ? data.familyLanguage : undefined;
  function pair(english:string|undefined, translated:string|undefined) {
    return <>{english}{language && translated && translated.trim()!==english?.trim() &&
      <span className="ht-translation" lang={language}>{translated}</span>}</>;
  }
  const t=(text:string)=>pair(text,language?familyLabel(text,language):undefined);
  const value=(key:string)=>pair(data[key],data["translated_"+key]);
  const observed=skills.filter(([key])=>data[key]?.trim());
  const participation=[["Attendance","attendance"],["Participation","participation"],["Speaking initiative","initiative"]].filter(([,key])=>data[key]?.trim());
  const levelNames:Record<string,string>={"Pre-A1":"First steps",A1:"Beginner",A2:"Elementary",B1:"Intermediate",B2:"Upper intermediate",C1:"Advanced",C2:"Proficient"};
  const levelName=levelNames[data.level?.trim().replace(/\+$/,"") || ""];
  const name=data.studentName || student;
  const renderSkill=([key,label]:typeof skills[number],i:number)=>
    <div key={key} className="review-row">
      <dt><span className="review-index">{String(i+1).padStart(2,"0")}</span>{t(label)}</dt>
      <dd>{value(key)}</dd>
    </div>;
  // Balance ordinary full reports. Let short, translated and very long reports flow naturally.
  const first=[data.strengths,...observed.slice(0,3).map(([k])=>data[k])].join("");
  const rest=[data.goals,data.comment,...observed.slice(3).map(([k])=>data[k])].join("");
  const balance=!language && observed.length===5 && first.length>1050 && first.length<1860 &&
    rest.length>700 && rest.length<2130 && first.split("\n").length<8;
  const compact=!language && first.length+rest.length<870;
  return <article lang="en" className={"hamkke-progress-print hamkke-term hk-review"+(compact?" review-brief":"")}>
    <header className="review-brand">
      <div><img src="/logo/hamkke-icon.svg" alt="" width="40" height="40"/><div>Hamkke <span>│ 함께</span><small>From Small Talk to Big Ideas</small></div></div>
      <div className="review-period">{data.period && <><small>Term covered</small>{data.period}</>}<span>{enrollment}</span></div>
    </header>
    <div className="review-title">
      <h1>End-of-Term Conversation Report</h1>
      <div><b>{name}</b><span>Teacher · {teacher}</span></div>
    </div>
    <dl className="review-details">
      <div><dt>Lesson package</dt><dd>{data.packageName || enrollment}</dd></div>
      {data.level && <div><dt>CEFR level</dt><dd><strong>{data.level}</strong>{levelName && " · "+levelName}</dd></div>}
      {data.book && <div><dt>Materials</dt><dd>{data.book}</dd></div>}
    </dl>
    {data.strengths && <section className="review-highlight"><h2>{t("Progress this term")}</h2><p>{value("strengths")}</p></section>}
    {observed.length>0 && <section><h2>{t("Conversation skills")}</h2>
      <dl>{(balance?observed.slice(0,3):observed).map(renderSkill)}</dl></section>}
    {balance && <section className="review-continued"><div className="review-running"><b>Hamkke English</b><span>{name} · {enrollment}</span></div>
      <h2>Conversation skills <small>continued</small></h2>
      <dl>{observed.slice(3).map((s,i)=>renderSkill(s,i+3))}</dl></section>}
    {participation.length>0 && <dl className="review-details review-habits">{participation.map(([label,key])=><div key={key}><dt>{t(label)}</dt><dd>{value(key)}</dd></div>)}</dl>}
    {data.goals && <section className="review-highlight review-goals"><h2>{language?t("Next package goals"):"Priorities for the next term"}</h2><p>{value("goals")}</p></section>}
    {data.comment && <section className="review-note"><h2>{t("Teacher’s comment")}</h2><p>{value("comment")}</p></section>}
    {teacher && <footer><small>Prepared by</small><strong>{teacher}</strong><span>Hamkke English</span></footer>}
  </article>;
}
