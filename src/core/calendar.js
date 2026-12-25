/** Lời nhắc mỗi ngày dưới dạng file lịch (.ics), mở được bằng lịch trên điện thoại, Outlook và Google Lịch. */
import { addDays } from './dates.js';

const LENGTH = 15; // phút
const stamp = (day, time) => `${day.replaceAll('-', '')}T${time.replace(':', '')}00`;
const later = (time, minutes) => {
  const [hour, minute] = time.split(':').map(Number);
  const total = Math.min(23 * 60 + 59, hour * 60 + minute + minutes);
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
};
const escape = (text) => text.replace(/[\\;,]/g, (mark) => `\\${mark}`);

/** Lịch cũ quy định mỗi dòng không quá 75 byte, dài hơn thì xuống dòng và thụt vào một dấu cách. */
function fold(row) {
  const encoder = new TextEncoder();
  const lines = [''];
  for (const letter of row) {
    if (encoder.encode(lines.at(-1) + letter).length > 74) lines.push(' ');
    lines[lines.length - 1] += letter;
  }
  return lines.join('\r\n');
}

/** @param options { id, today, until, at: '19:30', link } nhắc từ mai tới ngày `until` */
export function calendarFile({ id, today, until, at, link }) {
  const first = addDays(today, 1);
  const rows = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Thap Khoa Luan//VI',
    'BEGIN:VEVENT',
    `UID:${id}-nhac-moi-ngay@thap-khoa-luan`,
    `DTSTAMP:${stamp(today, '00:00')}Z`,
    `DTSTART:${stamp(first, at)}`,
    `DTEND:${stamp(first, later(at, LENGTH))}`,
    `RRULE:FREQ=DAILY;UNTIL=${stamp(until, '23:59')}`,
    `SUMMARY:${escape('Khóa luận: làm 15 phút thôi')}`,
    `DESCRIPTION:${escape(`Mở tháp xem khối nào đang gấp: ${link}`)}`,
    `URL:${link}`,
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    'TRIGGER:PT0M',
    `DESCRIPTION:${escape('Khóa luận: làm 15 phút thôi')}`,
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ];
  return `${rows.map(fold).join('\r\n')}\r\n`;
}
