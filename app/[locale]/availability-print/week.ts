export type Slot = {date:string; time:string; status:string};
export const day = (iso:string) => new Date(iso+"T12:00:00Z");
export function shift(iso:string, n:number) {
  const date = day(iso);
  date.setUTCDate(date.getUTCDate()+n);
  return date.toISOString().slice(0,10);
}
export function sunday(iso:string) { return shift(iso,-day(iso).getUTCDay()); }

export function clock(timeZone:string) {
  const fmt = new Intl.DateTimeFormat("en-GB", {
    timeZone, year:"numeric", month:"2-digit", day:"2-digit",
    hour:"2-digit", minute:"2-digit", hourCycle:"h23"
  });
  return (ms:number) => {
    const p = Object.fromEntries(fmt.formatToParts(ms).map(x=>[x.type,x.value]));
    return { date:p.year+"-"+p.month+"-"+p.day, time:p.hour+":"+p.minute };
  };
}

export function week(slots:Slot[], start:string, zone:string, minutes:number, now:number) {
  const local = clock(zone);
  const open = new Set(slots.filter(s=>s.status==="available").map(s=>
    Date.parse(s.date+"T"+s.time.slice(0,5)+":00+08:00")
  ));
  const rows = Array.from({length:7},(_,i)=>({date:shift(start,i),times:[] as string[]}));
  for (const ms of open) {
    if (!Number.isFinite(ms) || ms<=now || (minutes>30 && !open.has(ms+1800000))) continue;
    const {date,time} = local(ms);
    const row = rows.find(r=>r.date===date);
    if (row && !row.times.includes(time)) row.times.push(time);
  }
  rows.forEach(row=>row.times.sort());
  return rows;
}
