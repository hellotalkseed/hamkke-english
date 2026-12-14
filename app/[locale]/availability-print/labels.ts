export const languages={en:"English",ko:"한국어",vi:"Tiếng Việt",ja:"日本語",zh:"简体中文"};
export type Language=keyof typeof languages;
export const labels={
 en:{title:"Regular weekly schedule",week:"Class schedule",time:"Time",free:"Available",busy:"Occupied",hint:"Choose a green start time. Blank slots are unavailable.",footer:"Please select your preferred days and times. Availability is subject to confirmation.",empty:"No times to display for this lesson length.",lesson:(name:string,n:number)=>`Teacher ${name} · ${n}-minute lessons`},
 ko:{title:"정규 수업 시간표",week:"주간 수업 시간표",time:"시간",free:"수업 가능",busy:"예약 완료",hint:"초록색 칸에서 수업 시작 시간을 선택해 주세요. 빈칸은 수업이 불가능한 시간입니다.",footer:"원하시는 요일과 시간을 알려 주세요. 수업 일정은 확인 후 확정됩니다.",empty:"선택하신 수업 시간에 해당하는 일정이 없습니다.",lesson:(name:string,n:number)=>`${name} 선생님 · 회당 ${n}분`},
 vi:{title:"Lịch học cố định hằng tuần",week:"Lịch học trong tuần",time:"Giờ",free:"Còn trống",busy:"Đã đặt",hint:"Chọn giờ bắt đầu trong ô màu xanh. Ô trắng không nhận lớp.",footer:"Vui lòng chọn ngày và giờ bạn muốn học. Lịch học cần được xác nhận.",empty:"Không có khung giờ phù hợp với thời lượng đã chọn.",lesson:(name:string,n:number)=>`Giáo viên: ${name} · ${n} phút/buổi`},
 ja:{title:"毎週のレッスン時間割",week:"週間レッスン予定",time:"時間",free:"予約可",busy:"予約済み",hint:"緑の枠から開始時間をお選びください。空欄は予約できません。",footer:"ご希望の曜日と時間をお知らせください。空き状況を確認後、日程を確定します。",empty:"選択したレッスン時間に該当する枠はありません。",lesson:(name:string,n:number)=>`${name}先生 · 1回${n}分`},
 zh:{title:"每周固定课程表",week:"本周课程表",time:"时间",free:"可预约",busy:"已预约",hint:"请从绿色格子中选择上课时间。空白时段不可预约。",footer:"请告知您希望上课的星期和时间。课程安排以最终确认为准。",empty:"所选课程时长暂无对应时段。",lesson:(name:string,n:number)=>`${name} 老师 · 每节课 ${n} 分钟`}
};
const names:Record<string,[string,string,string,string,string]>={
 "Asia/Seoul":["Korean Standard Time (KST)","한국 표준시 (KST)","Giờ Hàn Quốc (KST)","韓国標準時 (KST)","韩国标准时间 (KST)"],
 "Asia/Manila":["Philippine Time (PHT)","필리핀 시간 (PHT)","Giờ Philippines (PHT)","フィリピン時間 (PHT)","菲律宾时间 (PHT)"],
 "Asia/Ho_Chi_Minh":["Vietnam Time (ICT)","베트남 시간 (ICT)","Giờ Việt Nam (ICT)","ベトナム時間 (ICT)","越南时间 (ICT)"]
};
export function zoneLabel(zone:string,lang:Language){
 const name=names[zone==="Asia/Saigon"?"Asia/Ho_Chi_Minh":zone];
 return name?.[({en:0,ko:1,vi:2,ja:3,zh:4})[lang]] ?? (zone==="UTC"?"UTC":new Intl.DateTimeFormat(lang,{timeZone:zone,timeZoneName:"longGeneric"}).formatToParts(new Date()).find(x=>x.type==="timeZoneName")?.value || zone);
}
