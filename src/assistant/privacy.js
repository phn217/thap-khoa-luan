/** Che thông tin riêng trong tài liệu trước khi gửi cho AI: email, số điện thoại, mã số sinh viên và tên đứng cạnh mã số. */
const EMAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g;
const PHONE = /(?<![\d.,])(?:(?:\+84|0)\d{9}|0\d{2,3}[ .]\d{3}[ .]\d{3,4})(?!\d)/g;
const STUDENT_WORD = /MSSV|MSV|mã (?:số )?(?:sinh viên|SV)/i;
const STUDENT_NUMBER = /(?<!\d)\d{8,10}(?!\d)/;

export function hidePersonal(text) {
  const lists = STUDENT_WORD.test(text); // có bảng tên sinh viên thì dòng nào mang mã số cũng che
  return text
    .split('\n')
    .map((row) => (STUDENT_WORD.test(row) || (lists && STUDENT_NUMBER.test(row)) ? '[sinh viên]' : row))
    .join('\n')
    .replace(EMAIL, '[email]')
    .replace(PHONE, '[số điện thoại]');
}
