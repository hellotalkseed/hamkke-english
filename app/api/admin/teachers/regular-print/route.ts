// Hamkke: verified schedule and package reads
import { readAllPages } from "@/lib/readAllPages";
import {createClient} from "@/lib/supabase/server";
import {createAdminClient} from "@/lib/supabase/admin";
import {regular,dated,type Lesson} from "./calendar";

export async function GET(req:Request){
  const args=new URL(req.url).searchParams;
  const id=args.get("teacher"),zone=args.get("zone"),length=Number(args.get("minutes"));
  const start=args.get("start");
  if(start&&(!/^\d{4}-\d{2}-\d{2}$/.test(start)||new Date(start).getUTCDay()!==0))return Response.json({},{status:400});
  const fail=(status:number)=>Response.json({error:"Unable to verify regular availability."},{status});
  if(!id||!zone||![25,30,50,60].includes(length)) return fail(400);
  try{
    const db=await createClient();
    const {data:{user}}=await db.auth.getUser();
    if(!user) return fail(401);
    const admin=createAdminClient();
    const {data:profile}=await admin.from("profiles").select("role,status").eq("id",user.id).single();
    if(profile?.status!=="active"||!(profile.role==="owner"||(profile.role==="teacher"&&user.id===id)))return fail(403);
    const now=new Date();
    const today=new Date(now.getTime()+480*60000).toISOString().slice(0,10);
    const [target,hours,assigned]=await Promise.all([
      admin.from("profiles").select("id").eq("id",id).eq("status","active").eq("role","teacher").single(),
      readAllPages((pageStart, pageEnd) => admin.from("teacher_availability").select("day_of_week,start_time,end_time",{count:"exact"}).eq("teacher_id",id).order("id", { ascending: true }).range(pageStart, pageEnd)),
      readAllPages((pageStart, pageEnd) => admin.from("teacher_assignments").select("enrollment_student_id",{count:"exact"})
        .eq("teacher_id",id).eq("status","active").or("end_date.is.null,end_date.gte."+(start||today)).order("id", { ascending: true }).range(pageStart, pageEnd))
    ]);
    if(!target.data)return fail(404);
    if(!hours.data||hours.data.length!==hours.count||!assigned.data||assigned.count!==assigned.data.length)return fail(500);
    const ids=[...new Set(assigned.data.map(a=>a.enrollment_student_id))];
    const lessons:Lesson[]=[];
    const shift=(n:number)=>new Date(Date.parse(start!)+86400000*n).toISOString().slice(0,10);
    const fields="enrollment_id,student_id,lesson_date,schedule_time,duration,substitute_teacher_id,attendance_status";
    type Row={enrollment_id:string;student_id:string;lesson_date:string;schedule_time:string;duration:number;attendance_status:string};
    function collect(t:Row,tz:string){
      if(["frozen","student_cancelled_credit","teacher_cancelled","unexpected_circumstance"].includes(t.attendance_status))return;
      if(!tz||!t.schedule_time)throw Error("Incomplete lesson");
      lessons.push({date:t.lesson_date,time:t.schedule_time,zone:tz,duration:t.duration});
    }
    if(start){
      const exams=await readAllPages((pageStart, pageEnd) => admin.from("assessment_bookings").select("assessment_date,assessment_time",{count:"exact"})
        .eq("teacher_id",id).in("status",["confirmed","completed","no_show"]).gte("assessment_date",shift(-2)).lte("assessment_date",shift(8)).order("id", { ascending: true }).range(pageStart, pageEnd));
      if(!exams.data||exams.count!==exams.data.length)return fail(500);
      for(const e of exams.data)lessons.push({date:e.assessment_date,time:e.assessment_time,zone:"Asia/Manila",duration:30,hidden:true});
      const subs=await readAllPages((pageStart, pageEnd) => admin.from("lessons").select(fields,{count:"exact"}).eq("substitute_teacher_id",id)
        .gte("lesson_date",shift(-2)).lte("lesson_date",shift(8)).order("id", { ascending: true }).range(pageStart, pageEnd));
      if(!subs.data||subs.count!==subs.data.length)return fail(500);
      if(subs.data.length){
        const {data:students}=await readAllPages((pageStart, pageEnd) => admin.from("students").select("id,timezone", { count: "exact" }).in("id",subs.data.map(t=>t.student_id)).order("id", { ascending: true }).range(pageStart, pageEnd));
        for(const t of subs.data)collect(t,students?.find(s=>s.id===t.student_id)?.timezone);
      }
    }
    const bookings:Parameters<typeof regular>[1]=[];
    for(let i=0;i<ids.length;i+=60){
      const batch=ids.slice(i,i+60);
      const {data:members}=await readAllPages((pageStart, pageEnd) => admin.from("enrollment_students")
        .select("id,enrollment_id,student_id,students(timezone),enrollments(lesson_duration,status)", { count: "exact" }).in("id",batch).order("id", { ascending: true }).range(pageStart, pageEnd));
      if(!members||members.length!==batch.length)return fail(500);
      if(start){
        const actual=await readAllPages((pageStart, pageEnd) => admin.from("lessons").select(fields,{count:"exact"}).in("enrollment_id",members.map(m=>m.enrollment_id))
          .gte("lesson_date",shift(-2)).lte("lesson_date",shift(8)).order("id", { ascending: true }).range(pageStart, pageEnd));
        if(!actual.data||actual.count!==actual.data.length)return fail(500);
        for(const t of actual.data){
          const m=members.find(v=>v.student_id===t.student_id&&v.enrollment_id===t.enrollment_id);
          if(!m||t.substitute_teacher_id)continue;
          const student=Array.isArray(m.students)?m.students[0]:m.students;
          collect(t,student?.timezone);
        }
        continue;
      }
      const schedules=await readAllPages((pageStart, pageEnd) => admin.from("enrollment_schedules").select("enrollment_id,student_id,day_of_week,schedule_time",{count:"exact"})
        .in("enrollment_id",members.map(m=>m.enrollment_id)).order("id", { ascending: true }).range(pageStart, pageEnd));
      if(!schedules.data||schedules.count!==schedules.data.length)return fail(500);
      for(const m of members){
        const student=Array.isArray(m.students)?m.students[0]:m.students;
        const enrollment=Array.isArray(m.enrollments)?m.enrollments[0]:m.enrollments;
        if(!enrollment)return fail(500);
        if(enrollment.status!=="active")continue;
        const times=schedules.data.filter(s=>s.enrollment_id===m.enrollment_id&&s.student_id===m.student_id);
        if(!times.length||!student?.timezone)return fail(409);
        for(const t of times) bookings.push({day_of_week:t.day_of_week,schedule_time:t.schedule_time,
          zone:student.timezone,duration:enrollment.lesson_duration});
      }
    }
    return Response.json(start?dated(hours.data,lessons,zone,length,start,now):regular(hours.data,bookings,zone,length,now),{headers:{"Cache-Control":"private, no-store"}});
  }catch{return fail(500);}
}
