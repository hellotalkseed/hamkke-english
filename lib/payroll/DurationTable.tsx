import type { PayrollLine, PayableStatus } from "./presentation";

type RecordSummary = {
  rate_25: number; rate_50: number; gross_pay: number;
} & Record<`${PayableStatus}_${25 | 50}_count`, number>;

const labels = { completed: "Completed", no_show: "No-show", late_cancellation: "Late cancellation" };
const currency = new Intl.NumberFormat("en-PH", { style: "currency", currency: "PHP" });
const titles = ["Lesson type","Length","Lessons","Rate","Amount"];

// Snapshots store exact amounts, including changes of tier during a pay period.
// Only old receipts without any lesson lines need the original 25/50 counters.
export function payrollGroups(record: RecordSummary, lines: PayrollLine[]) {
  const groups = new Map<string, { label: string; minutes: number; count: number; rate: number; cents: number }>();
  function add(status: PayableStatus, minutes: number, count: number, rate: number, amount: number) {
    if (!count) return;
    const key = [status,minutes,rate].join(":");
    const entry = groups.get(key) ?? { label: labels[status], minutes, rate, count: 0, cents: 0 };
    entry.count += count;
    entry.cents += Math.round(amount * 100);
    groups.set(key,entry);
  }
  for (const status of Object.keys(labels) as PayableStatus[]) {
    if (lines.length) {
      for (const line of lines) if (line.attendance_status === status)
        add(status, Number(line.duration), 1, Number(line.rate), Number(line.amount));
    } else {
      for (const minutes of [25,50] as const) {
        const count = Number(record[`${status}_${minutes}_count`]);
        const rate = Number(record[`rate_${minutes}`]);
        add(status, minutes, count, rate, count * rate);
      }
    }
  }
  return [...groups.values()].map(g => [g.label, g.minutes+" min", String(g.count), currency.format(g.rate), currency.format(g.cents / 100)]);
}
function totals(rows: string[][], record: RecordSummary) {
  return ["Total payment","",String(rows.reduce((n,row)=>n+Number(row[2]),0)),"",currency.format(record.gross_pay)];
}
export function DurationTable({ record, lines }: { record: RecordSummary; lines: PayrollLine[] }) {
  const rows = payrollGroups(record, lines);
  return <table className="w-full min-w-[480px] border-collapse text-right text-sm">
    <thead><tr className="border-y border-[#DCD8D2] text-[10px] uppercase tracking-wider text-[#74716B]">
      {titles.map(title=><th key={title} className="px-3 py-3 font-medium first:text-left">{title}</th>)}
    </tr></thead>
    <tbody>{[...rows, totals(rows,record)].map((row,i)=><tr key={i} className="border-b border-[#E7E3DD] last:border-0 last:font-semibold">
      {row.map((cell,j)=><td key={j} className="px-3 py-4 first:text-left">{cell}</td>)}
    </tr>)}</tbody>
  </table>;
}
export function receiptTable(record: RecordSummary, lines: PayrollLine[]) {
  const rows = payrollGroups(record,lines);
  const cells = (row:string[],tag:string) => row.map((value,i)=>"<"+tag+(i?' class="right"':'')+">"+value+"</"+tag+">").join("");
  return "<table><thead><tr>"+cells(titles,"th")+"</tr></thead><tbody>"+rows.map(row=>"<tr>"+cells(row,"td")+"</tr>").join("")+'<tr class="total">'+cells(totals(rows,record),"td")+"</tr></tbody></table>";
}
