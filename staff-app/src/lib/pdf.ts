import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';
import { fileUrl } from './api';
import { getHead } from './data';
import { clock, MONTHS, table, totals, weekday, WEEKDAYS } from './time';
import type { Day, Head, LetterContent, Payslip, Summary } from './types';
import { money } from './words';

const safe = (text: unknown) => String(text ?? '').replace(/[&<>"']/g, (ch) => `&#${ch.charCodeAt(0)};`);
const rich = (text: string) => safe(text).replace(/\*\*(.*?)\*\*/g, '<b>$1</b>');
const image = (path: string) => `<img class="wide" src="${safe(fileUrl(path))}">`;

const page = (head: Head, body: string, foot = '') => `<!doctype html><html><head><meta charset="utf-8"><style>
@page{margin:16mm}body{font-family:-apple-system,Roboto,"Segoe UI",Tahoma,sans-serif;color:#12302F;font-size:13px;line-height:1.6;margin:0}
h1{font-size:21px;margin:22px 0 14px}table{width:100%;border-collapse:collapse}td,th{padding:7px 6px;border-bottom:1px solid #D8E2E0;text-align:left}
.r{text-align:right}tfoot td{font-weight:bold}.head{display:flex;justify-content:space-between;align-items:center;border-bottom:5px solid #0B3B3F;padding-bottom:12px}
.head b{font-size:18px;color:#0B3B3F}.head small{color:#4C6362}.wide{width:100%;max-height:36mm;object-fit:contain}.logo{height:52px;margin-right:12px}
.cols{display:flex;gap:28px}.cols>div{flex:1}.meta{display:flex;justify-content:space-between;margin:20px 0}</style></head><body>
${head.documentHeader ? image(head.documentHeader) : `<div class="head"><div style="display:flex;align-items:center">${head.logoUrl ? `<img class="logo" src="${safe(fileUrl(head.logoUrl))}">` : ''}<div><b>${safe(head.nameEn)}</b><br><small>${head.crNumber ? `CR ${safe(head.crNumber)}` : ''}${head.establishmentCard ? `, Est. ID ${safe(head.establishmentCard)}` : ''}</small></div></div><b dir="rtl">${safe(head.nameAr)}</b></div>`}
${body}${foot && (head.documentFooter ? image(head.documentFooter) : foot)}</body></html>`;

const save = async (html: string, title: string) => {
  if (Platform.OS === 'web') return Print.printAsync({ html });
  const { uri } = await Print.printToFileAsync({ html });
  await Sharing.shareAsync(uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf', dialogTitle: title });
};

const person = (p: Summary['person']) => `<div class="meta"><div><b>${safe(p.firstName)} ${safe(p.lastName)}</b><br>${safe(p.designation)}, ${safe(p.department)}</div><div class="r">${safe(p.empCode)}<br>Qatar ID ${safe(p.qidNumber)}</div></div>`;

export const payslipPdf = async (slip: Payslip, who: Summary['person']) => {
  const title = `Payslip, ${MONTHS[slip.month - 1]} ${slip.year}`;
  const rows = (list: Payslip['plus'], sign = '') => list.map((r) => `<tr><td>${safe(r.label)}</td><td class="r">${sign}${money(r.amount)} QAR</td></tr>`).join('');
  await save(page(await getHead(), `<h1>${title}</h1>${person(who)}<table><tbody>${rows(slip.plus)}${rows(slip.minus.filter((r) => r.amount > 0), '-')}</tbody><tfoot><tr><td>To your bank</td><td class="r">${money(slip.net)} QAR</td></tr></tfoot></table>`), title);
};

export const timesheetPdf = async (days: Day[], name: string, who: Summary['person']) => {
  const title = `Timesheet, ${name}`;
  const sum = totals(days);
  const why = (d: Day) => (d.leave ? 'Leave' : d.holiday ? 'Holiday' : d.off ? 'Day off' : '');
  const rows = days.map((d) => `<tr><td>${WEEKDAYS[weekday(d.date)]} ${Number(d.date.slice(8))}</td><td>${d.in ? clock(d.in) : why(d)}</td><td>${d.out ? clock(d.out) : ''}</td><td class="r">${d.worked ? table(d.worked) : ''}</td><td class="r">${d.extra ? table(d.extra) : ''}</td></tr>`).join('');
  await save(page(await getHead(), `<h1>${safe(title)}</h1>${person(who)}<table><thead><tr><th>Day</th><th>In</th><th>Out</th><th class="r">Total</th><th class="r">Overtime</th></tr></thead><tbody>${rows}</tbody><tfoot><tr><td>${sum.days} days</td><td></td><td></td><td class="r">${table(sum.worked)}</td><td class="r">${table(sum.extra)}</td></tr></tfoot></table>`), title);
};

export const letterPdf = async (letter: LetterContent) => {
  const sides = (letter.language === 'BILINGUAL' ? ['en', 'ar'] : letter.language === 'AR' ? ['ar'] : ['en']) as ('en' | 'ar')[];
  const each = (make: (side: 'en' | 'ar') => string) => `<div class="cols">${sides.map((s) => `<div${s === 'ar' ? ' dir="rtl"' : ''}>${make(s)}</div>`).join('')}</div>`;
  const body = `<div class="meta"><span>${safe(letter.date)}</span><span>Ref: ${safe(letter.reference)}</span></div>
${each((s) => `<p>${safe(letter.addressee[s])}</p>`)}<h1 style="text-align:center">${sides.map((s) => safe(letter.title[s])).join('<br>')}</h1>
${each((s) => letter.body[s].split('\n\n').map((p) => `<p>${rich(p)}</p>`).join(''))}
${letter.salary ? each((s) => `<table>${letter.salary!.map((r) => `<tr><td>${safe(r[s])}</td><td class="r" dir="ltr">QAR ${money(r.amount)}</td></tr>`).join('')}</table>`) : ''}`;
  const foot = '<div class="meta" style="margin-top:90px"><span>Human Resources, إدارة الموارد البشرية</span><span>General Manager, المدير العام</span></div>';
  await save(page(await getHead(), body, foot), letter.title.en || 'Letter');
};
