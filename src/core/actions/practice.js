/** Thao tác ở Phòng hỏi: ghi kết quả từng câu, nhận câu hỏi soạn riêng. */
import { find, numberIn, paragraph, required } from '../check.js';
import { newId } from '../create.js';
import { cleanQuestions } from '../imports.js';

export const practiceActions = {
  'practice.record'(thesis, { questionId, blockId, level, passed, answer, remark }, today) {
    find(thesis.blocks, blockId, 'khối này');
    thesis.practice.push({
      id: newId(),
      day: today,
      questionId: required(questionId, 'câu hỏi', 80),
      blockId,
      level: numberIn(level, 1, 5, 'Bậc'),
      passed: passed === true,
      answer: paragraph(answer),
      remark: paragraph(remark, 600),
    });
  },

  'questions.add'(thesis, { questions }) {
    const added = cleanQuestions(questions, thesis.blocks.map((block) => block.id));
    thesis.questions.push(...added.map((question) => ({ id: newId(), ...question })));
    return { added: added.length };
  },
};
