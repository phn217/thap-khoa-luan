/** Gọi Gemini của Google thẳng từ trình duyệt, bằng khóa miễn phí bạn tự tạo. */
import { UserError } from '../core/errors.js';
import { ROLE } from './prompts.js';

const HOME = 'https://generativelanguage.googleapis.com/v1beta';
const PATIENCE = 240_000;
const MOST_OUTPUT = 65_536;

/** Thử lần lượt từ trên xuống. Tên nào Google đã bỏ thì tự bị loại, vì app hỏi danh sách trước. */
const PREFERRED = ['gemini-helium', 'gemini-4-hydrogen', 'gemini-3.8-flash', 'gemini-3.6-flash', 'gemini-3.5-flash-lite', 'gemini-3.1-flash-lite', 'gemini-2.5-flash-lite'];
const SPECIAL = /image|live|tts|audio|embed|robot|transcribe|translate|vision|video|music|computer/i;

class GeminiError extends UserError {
  constructor(message, { status = 0, code = '' } = {}) {
    super(message);
    this.status = status;
    this.code = code;
  }
  /** Model này đang bận, hết lượt hoặc không còn, nhưng model khác có thể vẫn chạy. */
  get otherModelMayWork() {
    return [404, 429, 500, 503, 504].includes(this.status);
  }
}

/** Lượt miễn phí được tính lại lúc nửa đêm giờ California. */
function resetTime(now = new Date()) {
  const there = new Date(now.toLocaleString('en-US', { timeZone: 'America/Los_Angeles' }));
  const midnight = new Date(there);
  midnight.setHours(24, 0, 0, 0);
  return new Date(now.getTime() + (midnight - there)).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
}

/** Đổi lỗi kỹ thuật thành câu cho biết phải làm gì tiếp. */
export function explain(status, error = {}) {
  const code = error.details?.find((detail) => detail.reason)?.reason ?? error.status ?? error.code ?? '';
  const message = error.message ?? '';
  const say = (text) => new GeminiError(text, { status, code });
  if (code === 'API_KEY_INVALID' || status === 401) return say('Khóa này không đúng hoặc đã bị xóa. Khóa vừa tạo thì chờ một phút rồi thử lại, không được nữa thì tạo khóa mới.');
  if (/location is not supported/i.test(message)) return say('Google chưa cho dùng Gemini ở nơi bạn đang nối mạng. Nếu đang bật VPN thì tắt đi rồi thử lại.');
  if (status === 403) return say('Khóa này chưa được phép dùng Gemini. Bạn vào Google AI Studio tạo một khóa mới rồi nối lại.');
  if (status === 429 && /per ?day/i.test(JSON.stringify(error))) return say(`Hết lượt miễn phí hôm nay. Google tính lại lượt lúc ${resetTime()}.`);
  if (status === 429) return say('Gọi AI hơi dồn dập nên Google bắt chờ. Một phút nữa thử lại nhé.');
  if (status === 404) return say('Google không còn những model app đang dùng. Bạn bấm “AI đang nối” ở cuối trang rồi nối lại khóa.');
  if (status >= 500) return say('Gemini đang quá tải. Chờ một phút rồi thử lại.');
  return say(`Gemini không nhận yêu cầu này (lỗi ${status}). Bạn thử lại, hoặc chép câu lệnh sang AI khác.`);
}

async function call(path, key, body) {
  let reply;
  try {
    reply = await fetch(`${HOME}/${path}`, {
      method: body ? 'POST' : 'GET',
      headers: { 'x-goog-api-key': key, ...(body && { 'content-type': 'application/json' }) },
      body: body && JSON.stringify(body),
      signal: AbortSignal.timeout(PATIENCE),
    });
  } catch (error) {
    if (error.name === 'TimeoutError') throw new GeminiError('Chờ bốn phút mà AI chưa trả lời. Bạn thử lại nhé.');
    throw new GeminiError('Không gọi được Gemini. Kiểm tra mạng rồi thử lại.');
  }
  const answer = await reply.json().catch(() => ({}));
  if (!reply.ok) throw explain(reply.status, answer.error);
  return answer;
}

const versionOf = (name) => Number(name.match(/\d+(\.\d+)?/)?.[0] ?? 0);

/** Chọn những model viết chữ được, hợp nhất đứng trước. Có model mới chưa biết tên thì xếp sau những tên đã biết. */
export function chooseModels(list) {
  const rank = (name) => (PREFERRED.includes(name) ? PREFERRED.indexOf(name) : PREFERRED.length + 100 - versionOf(name));
  return list
    .map((model) => ({
      name: model.name.replace('models/', ''),
      most: model.outputTokenLimit ?? 8192,
      thinks: model.thinking === true,
      writes: model.supportedGenerationMethods?.includes('generateContent') === true,
    }))
    .filter(({ name, writes }) => writes && !SPECIAL.test(name) && (PREFERRED.includes(name) || /flash/.test(name)))
    .sort((a, b) => rank(a.name) - rank(b.name))
    .slice(0, 5)
    .map(({ name, most, thinks }) => ({ name, most, thinks }));
}

function requestFor({ prompt, effort }, model) {
  return {
    systemInstruction: { parts: [{ text: ROLE }] },
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    generationConfig: {
      responseMimeType: 'application/json',
      maxOutputTokens: Math.min(model.most, MOST_OUTPUT),
      ...(model.thinks && { thinkingConfig: { thinkingLevel: effort } }),
    },
  };
}

function textOf(answer) {
  const [candidate] = answer.candidates ?? [];
  const text = (candidate?.content?.parts ?? []).filter((part) => !part.thought).map((part) => part.text ?? '').join('');
  if (candidate?.finishReason === 'MAX_TOKENS') throw new GeminiError('Câu trả lời dài quá nên bị cắt giữa chừng. Bạn thử với tài liệu ngắn hơn.');
  if (!text) throw new GeminiError('AI không trả lời gì. Bạn thử lại, hoặc chép câu lệnh sang AI khác.');
  return text;
}

async function askOne(key, model, job) {
  const path = `models/${model.name}:generateContent`;
  const request = requestFor(job, model);
  let answer;
  try {
    answer = await call(path, key, request);
  } catch (error) {
    if (error.status !== 400 || error.code !== 'INVALID_ARGUMENT') throw error;
    // Model này không hiểu một tùy chọn nào đó thì hỏi lại bằng cách đơn giản nhất.
    answer = await call(path, key, { ...request, generationConfig: undefined });
  }
  return { text: textOf(answer), model: answer.modelVersion ?? model.name };
}

/** Hỏi AI một câu. Model đầu bận hoặc hết lượt thì tự thử model kế tiếp. */
export async function askGemini({ key, models }, job) {
  let first = null;
  for (const model of models) {
    try {
      return await askOne(key, model, job);
    } catch (error) {
      if (!error.otherModelMayWork) throw error;
      first ??= error;
    }
  }
  throw first ?? new GeminiError('Khóa này không dùng được model nào. Bạn bấm “AI đang nối” ở cuối trang rồi nối lại khóa.');
}

/** Thử khóa: hỏi danh sách model rồi gửi một câu ngắn, để chắc là lúc cần sẽ chạy. */
export async function connectGemini(rawKey) {
  const key = rawKey.trim();
  if (key.length < 20 || /\s/.test(key)) throw new UserError('Khóa này trông chưa đủ. Bạn bấm nút chép ở Google AI Studio rồi dán lại nguyên cả dãy.');
  const { models: list = [] } = await call('models?pageSize=1000', key);
  const models = chooseModels(list);
  if (models.length === 0) throw new UserError('Khóa này đúng nhưng chưa dùng được model viết chữ nào.');
  await askGemini({ key, models }, { prompt: 'Trả về đúng JSON này: {"ok":true}', effort: 'LOW' });
  return { key, models };
}
