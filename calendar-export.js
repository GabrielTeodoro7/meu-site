export function downloadCalendar(date,title){
  const fmt=d=>d.toISOString().replace(/[-:]/g,"").replace(/\.\d{3}/,"");
  const text=title.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g," ")
    .replace(/[\\,;]/g,m=>"\\"+m).replace(/\r\n|\r|\n/g,"\\n");
  // iCalendar (RFC 5545): keep UTF-8 code points intact and count the continuation space.
  const utf8=new TextEncoder();
  function fold(line){
    let out="", bytes=0;
    for(const ch of line){
      const n=utf8.encode(ch).length;
      if(bytes+n>75){out+="\r\n ";bytes=1;}
      out+=ch;bytes+=n;
    }
    return out;
  }
  const agenda="https://gabrielteodoro7.github.io/meu-site/#aovivo";
  const ics=["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//Universo GT//Agenda//PT","BEGIN:VEVENT",
    "UID:"+date.getTime()+"@universogt","DTSTAMP:"+fmt(new Date()),"DTSTART:"+fmt(date),
    "SUMMARY:"+text,"URL:"+agenda,"END:VEVENT","END:VCALENDAR",""].map(fold).join("\r\n");
  const object=URL.createObjectURL(new Blob([ics],{type:"text/calendar;charset=utf-8"}));
  const link=document.createElement("a");
  link.href=object;
  link.download="universo-gt-live.ics";
  link.click();
  setTimeout(()=>URL.revokeObjectURL(object),1000);
}
