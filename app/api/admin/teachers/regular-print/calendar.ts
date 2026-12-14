type Hours={day_of_week:number;start_time:string;end_time:string};
type Booking={day_of_week:number;schedule_time:string;zone:string;duration:number};
const WEEK=7*1440;
function minute(day:number,time:string){
  const [h,m]=time.split(":").map(Number);
  if(!Number.isInteger(day)||day<0||day>6||!(h>=0&&h<=24&&m>=0&&m<60)) throw Error("Invalid schedule");
  return day*1440+h*60+m;
}
// Use current offsets for an undated weekly template; wrap across Sunday.
export function regular(hours:Hours[],bookings:Booking[],zone:string,length:number,now:Date){
  const offsets=new Map<string,number>();
  function offset(tz:string){
    if(!tz) throw Error("Missing zone");
    if(!offsets.has(tz)){
      const parts=new Intl.DateTimeFormat("en-GB",{timeZone:tz,year:"numeric",month:"numeric",day:"numeric",
        hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).formatToParts(now);
      const p=Object.fromEntries(parts.map(x=>[x.type,Number(x.value)]));
      offsets.set(tz,Date.UTC(p.year,p.month-1,p.day,p.hour,p.minute)/60000-Math.floor(now.getTime()/60000));
    }
    return offsets.get(tz)!;
  }
  const local=offset(zone)-480;
  const free=new Uint8Array(WEEK);
  function mark(start:number,count:number,value:number){
    if(!(count>0&&count<=1440)) throw Error("Invalid duration");
    for(let i=0;i<count;i++) free[(start+i+WEEK)%WEEK]=value;
  }
  for(const h of hours){
    const from=minute(h.day_of_week,h.start_time),to=minute(h.day_of_week,h.end_time);
    mark(from,to-from+(to<from?1440:0),1);
  }
  for(const b of bookings){
    mark(minute(b.day_of_week,b.schedule_time)+480-offset(b.zone),b.duration,2);
  }
  const busy=Array.from({length:7},()=>[] as number[]);
  const days=Array.from({length:7},()=>[] as number[]);
  for(let t=0;t<WEEK;t+=30){
    let n=0;
    while(n<length&&free[(t+n)%WEEK]===1) n++;

    const at=(t+local+WEEK)%WEEK;
    if(n===length) days[Math.floor(at/1440)].push(at%1440);
    else if(free.subarray(t,t+30).includes(2)) busy[Math.floor(at/1440)].push(at%1440);
  }
  return {days,busy};
}

export type Lesson={date:string;time:string;zone:string;duration:number;hidden?:boolean};
const ms=60000;
function formatter(zone:string){
  const format=new Intl.DateTimeFormat("en-GB",{timeZone:zone,year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23"});
  return (instant:number)=>{
    const p=Object.fromEntries(format.formatToParts(instant).map(x=>[x.type,x.value]));
    return Date.parse(p.year+"-"+p.month+"-"+p.day+"T"+p.hour+":"+p.minute+":00Z");
  };
}
export function dated(hours:Hours[],lessons:Lesson[],zone:string,length:number,start:string,now:Date){
  const first=Date.parse(start+"T00:00:00Z");
  const local=formatter(zone);
  const periods=lessons.map(l=>{
    const wall=Date.parse(l.date+"T"+l.time.slice(0,5)+":00Z");
    const read=formatter(l.zone);
    let at=wall;
    for(let i=0;i<3&&read(at)!==wall;i++)at+=wall-read(at);
    if(read(at)!==wall||!(l.duration>0))throw Error("Invalid lesson");
    return [at,at+l.duration*ms,l.hidden?1:0];
  });
  const hoursOnly=regular(hours,[],"Asia/Manila",length,now).days;
  const days=Array.from({length:7},()=>[] as number[]);
  const busy=Array.from({length:7},()=>[] as number[]);
  for(let t=-1440;t<WEEK+1440;t+=30){
    const at=first+(t-480)*ms;
    const n=(local(at)-first)/ms;
    if(n<0||n>=WEEK)continue;
    const d=Math.floor(n/1440),m=n%1440;
    const overlaps=(duration:number)=>periods.some(([a,b])=>a<at+duration*ms&&b>at);
    const ph=(t+WEEK)%WEEK;
    if(periods.some(([a,b,hidden])=>!hidden&&a<at+30*ms&&b>at))busy[d].push(m);
    else if(at>now.getTime()&&hoursOnly[Math.floor(ph/1440)].includes(ph%1440)&&!overlaps(Math.max(30,length)))days[d].push(m);
  }
  return {days,busy};
}
