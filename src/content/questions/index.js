/**
 * Ngân hàng câu hỏi soạn sẵn, dùng được cả khi không có mạng và chưa nối AI.
 * `{khoi}` được thay bằng tên khối, `{detai}` bằng tên đề tài. Muốn thêm câu thì thêm vào tệp theo loại khối.
 */
import claim from './claim.js';
import data from './data.js';
import idea from './idea.js';
import measure from './measure.js';
import method from './method.js';
import people from './people.js';
import result from './result.js';
import system from './system.js';
import thesis from './thesis.js';

export const QUESTIONS = [...idea, ...data, ...people, ...system, ...method, ...measure, ...result, ...claim, ...thesis];
