/** Ba việc nhờ AI: đọc tài liệu rồi cập nhật tháp, soạn câu hỏi riêng cho đề tài, chấm một câu trả lời. */
import { paragraph } from '../core/check.js';
import { UserError } from '../core/errors.js';
import { cleanQuestions, readJson } from '../core/imports.js';
import { cleanReading, shortNames } from '../core/reading.js';
import { questionsPrompt, readPrompt, replyPrompt } from './prompts.js';
import { hidePersonal } from './privacy.js';

const MOST_TEXT = 500_000; // chữ cái, chừng 250 trang, vừa một lượt đọc miễn phí

/** Dài quá thì cắt bớt phần cuối. Tài liệu ngắn được giữ trọn, phần chỗ còn lại nhường cho tài liệu dài. */
export function fitDocuments(documents, room = MOST_TEXT) {
  const shares = new Map();
  documents.toSorted((a, b) => a.text.length - b.text.length).forEach((document, i, all) => {
    const share = Math.min(document.text.length, Math.floor(room / (all.length - i)));
    shares.set(document, share);
    room -= share;
  });
  return documents.map((document) => ({ ...document, text: document.text.slice(0, shares.get(document)), cut: document.text.length > shares.get(document) }));
}

function cleanReply(raw) {
  const text = (value) => paragraph(value, 900);
  const reply = {
    type: raw.type === 'question' ? 'question' : 'answer',
    passed: raw.passed === true,
    remark: text(raw.remark),
    easy: text(raw.easy),
    term: text(raw.term),
    council: text(raw.council),
  };
  if (!reply.remark) throw new UserError('Cô chưa trả lời rõ. Bạn gửi lại thử.');
  return reply;
}

const hidden = (documents) => documents.map((document) => ({ ...document, text: hidePersonal(document.text) }));
const nameList = (documents) => documents.map(({ name }) => name).join(', ');

/**
 * Mỗi việc nhận khóa luận và phần đi kèm, trả về:
 *   prompt   câu lệnh gửi đi
 *   effort   AI nghĩ kỹ tới đâu
 *   purpose  dòng ghi vào nhật ký dùng AI
 *   finish   đổi câu trả lời của AI thành dữ liệu dùng được
 */
export const JOBS = {
  read(thesis, { documents, attached = false }) {
    const names = shortNames(thesis);
    const papers = fitDocuments(documents);
    return {
      prompt: readPrompt({ title: thesis.title, names, documents: hidden(papers), attached }),
      effort: 'MEDIUM',
      purpose: `Đọc ${nameList(documents)} để cập nhật tháp`,
      finish: (text) => cleanReading(readJson(text), names, papers),
    };
  },

  questions(thesis, { documents, attached = false }) {
    const names = shortNames(thesis);
    const idOf = new Map(names.map(({ key, block }) => [key, block.id]));
    return {
      prompt: questionsPrompt({ title: thesis.title, names, documents: hidden(fitDocuments(documents)), attached }),
      effort: 'LOW',
      purpose: 'Soạn câu hỏi phản biện để tập bảo vệ',
      finish(text) {
        const raw = readJson(text);
        const list = Array.isArray(raw) ? raw : (raw.questions ?? []);
        return cleanQuestions(list.map((item) => ({ ...item, blockId: idOf.get(item?.blockId) })), [...idOf.values()]);
      },
    };
  },

  reply(thesis, { question, said }) {
    const block = thesis.blocks.find((each) => each.id === question.blockId);
    return {
      prompt: replyPrompt({ title: thesis.title, block, question, said }),
      effort: 'LOW',
      purpose: 'Nhận xét câu trả lời khi tập bảo vệ',
      finish: (text) => cleanReply(readJson(text)),
    };
  },
};
