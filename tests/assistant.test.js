import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';
import { forgetConnection, saveConnection, savedConnection } from '../src/assistant/connection.js';
import { askGemini, chooseModels, connectGemini, explain } from '../src/assistant/gemini.js';
import { JOBS, fitDocuments } from '../src/assistant/jobs.js';
import { hidePersonal } from '../src/assistant/privacy.js';
import { questionsPrompt, replyPrompt } from '../src/assistant/prompts.js';
import { shortNames } from '../src/core/reading.js';
import { smallThesis } from './helpers.js';

const KEY = 'khoa-thu-nghiem-khong-co-that-0001';
const realFetch = globalThis.fetch;
afterEach(() => (globalThis.fetch = realFetch));

/** Google giả: ghi lại từng lần gọi và trả lời theo `answer(lần thứ mấy, đường dẫn, nội dung)`. */
function pretend(answer) {
  const calls = [];
  globalThis.fetch = async (url, { headers, body, method }) => {
    const call = { url: String(url), headers, method, body: body && JSON.parse(body) };
    calls.push(call);
    const { status = 200, json } = answer(calls.length, call);
    return new Response(JSON.stringify(json), { status });
  };
  return calls;
}
const said = (text, rest = {}) => ({ json: { candidates: [{ content: { parts: [{ text: 'nghĩ thầm', thought: true }, { text }] }, finishReason: 'STOP', ...rest }], modelVersion: 'model-that' } });
const failed = (status, error) => ({ status, json: { error } });
const MODELS = [{ name: 'nhat', most: 65536, thinks: true }, { name: 'nhi', most: 8192, thinks: false }];
const ask = (models = MODELS) => askGemini({ key: KEY, models }, { prompt: 'câu hỏi', effort: 'LOW' });

describe('che thông tin riêng trước khi gửi AI', () => {
  it('che email, số điện thoại, và cả dòng có mã số sinh viên', () => {
    const cover = 'NHÓM 11\nNguyễn Văn A - MSSV: 29990001\nTrần Thị B 29990002\nLiên hệ: a.nguyen@truong.edu.vn, 0912 345 678 hoặc +84912345678\nChương 1. Mở đầu';
    assert.equal(hidePersonal(cover), 'NHÓM 11\n[sinh viên]\n[sinh viên]\nLiên hệ: [email], [số điện thoại] hoặc [số điện thoại]\nChương 1. Mở đầu');
  });
  it('không đụng vào bảng số liệu', () => {
    const table = 'Recall 0.412 0.287 0.3105\nSố lượt 12.480 9.036 1.234.567\nMất 0,0123456 và 20260101 dòng\nDOI 10.1145/3544548.3581234';
    assert.equal(hidePersonal(table), table);
  });
  it('mọi việc nhờ AI đều gửi bản đã che, còn câu trích vẫn dò trong bản gốc', () => {
    const documents = [{ id: 'd', name: 'a.docx', text: 'MSSV 29990001 Nguyễn Văn A\nNhóm đã phỏng vấn mười hai người dùng ở ba thành phố.' }];
    const job = JOBS.read(smallThesis(), { documents });
    assert.ok(!job.prompt.includes('Nguyễn Văn A') && job.prompt.includes('phỏng vấn mười hai người'));
    assert.ok(!JOBS.questions(smallThesis(), { documents }).prompt.includes('29990001'));
    const { blocks } = job.finish('{"blocks":[{"id":"b1","tasks":[{"text":"Phỏng vấn","done":true,"quote":"Nhóm đã phỏng vấn mười hai người dùng ở ba thành phố"}]}]}');
    assert.equal(blocks[0].tasks[0].seen.documentId, 'd');
  });
});

describe('câu lệnh gửi AI', () => {
  it('không để lọt chỗ trống chưa điền', () => {
    const thesis = smallThesis();
    const names = shortNames(thesis);
    const question = { level: 2, ask: 'Vì sao?', points: ['một', 'hai'] };
    const prompts = [
      JOBS.read(thesis, { documents: [{ id: 'd', name: 'a.txt', text: 'chữ' }] }).prompt,
      questionsPrompt({ title: thesis.title, names, documents: [] }),
      replyPrompt({ title: thesis.title, block: thesis.blocks[0], question, said: 'Em nghĩ là…' }),
    ];
    for (const prompt of prompts) assert.doesNotMatch(prompt, /undefined|null|NaN|\[object/);
  });
  it('chép sang AI khác thì không kèm phần chữ, chỉ dặn đính file', () => {
    const { prompt } = JOBS.read(smallThesis(), { documents: [{ id: 'd', name: 'bao-cao.pdf', text: 'nội dung bí mật' }], attached: true });
    assert.ok(prompt.includes('“bao-cao.pdf”') && !prompt.includes('nội dung bí mật'));
  });
  it('tài liệu ngắn giữ trọn, tài liệu dài mới bị cắt', () => {
    const [long, short] = fitDocuments([{ text: 'a'.repeat(900) }, { text: 'b'.repeat(50) }], 500);
    assert.deepEqual([long.text.length, long.cut, short.text.length, short.cut], [450, true, 50, false]);
  });
  it('câu hỏi AI soạn được nối về đúng khối', () => {
    const thesis = smallThesis();
    const list = JOBS.questions(thesis, { documents: [] }).finish('{"questions":[{"blockId":"b2","level":9,"ask":"Ai?","points":["x"]},{"blockId":"b0","level":1,"ask":"Gì?","points":["y"]},{"blockId":"b99","ask":"Lạ","points":["z"]}]}');
    assert.deepEqual(list.map(({ blockId, level }) => [blockId, level]), [['people', 5], ['thesis', 1]]);
  });
});

describe('gọi Gemini', () => {
  it('gửi khóa trong tiêu đề, không để lộ trên địa chỉ, và bỏ phần AI nghĩ thầm', async () => {
    const calls = pretend(() => said('{"ok":1}'));
    assert.deepEqual(await ask(), { text: '{"ok":1}', model: 'model-that' });
    assert.equal(calls[0].headers['x-goog-api-key'], KEY);
    assert.ok(!calls[0].url.includes(KEY));
    assert.deepEqual(calls[0].body.generationConfig, { responseMimeType: 'application/json', maxOutputTokens: 65536, thinkingConfig: { thinkingLevel: 'LOW' } });
  });
  it('model đầu hết lượt, quá tải hoặc bị bỏ thì tự thử model sau', async () => {
    for (const status of [404, 429, 500, 503]) {
      const calls = pretend((turn) => (turn === 1 ? failed(status, { code: status }) : said('được')));
      assert.equal((await ask()).text, 'được');
      assert.match(calls[1].url, /models\/nhi:generateContent$/);
      assert.equal(calls[1].body.generationConfig.thinkingConfig, undefined, 'model không biết nghĩ thì đừng bảo nó nghĩ');
    }
  });
  it('khóa sai thì dừng ngay, không thử tiếp', async () => {
    const calls = pretend(() => failed(400, { code: 400, status: 'INVALID_ARGUMENT', details: [{ reason: 'API_KEY_INVALID' }] }));
    await assert.rejects(ask(), /Khóa này không đúng/);
    assert.equal(calls.length, 1);
  });
  it('model không hiểu tùy chọn thì hỏi lại kiểu đơn giản', async () => {
    const calls = pretend((turn) => (turn === 1 ? failed(400, { code: 400, status: 'INVALID_ARGUMENT', message: 'Thinking level is not supported' }) : said('được')));
    assert.equal((await ask()).text, 'được');
    assert.equal(calls[1].body.generationConfig, undefined);
    assert.match(calls[1].url, /models\/nhat:/);
  });
  it('mọi model đều hết lượt thì nói rõ khi nào có lại', async () => {
    pretend(() => failed(429, { code: 429, status: 'RESOURCE_EXHAUSTED', details: [{ violations: [{ quotaId: 'GenerateRequestsPerDayPerProjectPerModel-FreeTier' }] }] }));
    await assert.rejects(ask(), /Hết lượt miễn phí hôm nay\. Google tính lại lượt lúc \d\d:\d\d/);
  });
  it('trả lời bị cắt, trống hoặc bị chặn thì báo bằng câu dễ hiểu', async () => {
    pretend(() => said('{"blo', { finishReason: 'MAX_TOKENS' }));
    await assert.rejects(ask(), /bị cắt giữa chừng/);
    pretend(() => ({ json: { promptFeedback: { blockReason: 'SAFETY' } } }));
    await assert.rejects(ask(), /không trả lời gì/);
  });
  it('mất mạng thì báo kiểm tra mạng', async () => {
    globalThis.fetch = async () => { throw new TypeError('Failed to fetch'); };
    await assert.rejects(ask(), /Kiểm tra mạng/);
  });
  it('lỗi nào cũng thành câu tiếng Việt, không lộ chữ của máy', () => {
    for (const status of [400, 401, 403, 404, 418, 429, 500, 503]) assert.match(explain(status, { message: 'Internal gibberish' }).message, /^[A-ZĐ].*[.]$/);
    assert.match(explain(400, { message: 'User location is not supported for the API use.' }).message, /VPN/);
  });
});

describe('nối AI', () => {
  const model = (name, rest = {}) => ({ name: `models/${name}`, supportedGenerationMethods: ['generateContent'], outputTokenLimit: 65536, thinking: true, ...rest });
  it('chọn model viết chữ, tên quen đứng trước, bỏ model ảnh và âm thanh', () => {
    const names = chooseModels([model('gemini-9-flash'), model('gemini-3.5-flash-lite'), model('gemini-3.1-flash-image'), model('gemini-helium'), model('text-embedding'), model('gemini-9-pro'), model('gemini-3.8-flash', { supportedGenerationMethods: ['countTokens'] })]).map(({ name }) => name);
    assert.deepEqual(names, ['gemini-helium', 'gemini-3.5-flash-lite', 'gemini-9-flash']);
  });
  it('dán thiếu khóa thì nhắc luôn, khỏi gọi Google', async () => {
    const calls = pretend(() => said('x'));
    await assert.rejects(connectGemini('AIza'), /chưa đủ/);
    await assert.rejects(connectGemini('khóa có dấu cách ở giữa nên sai'), /chưa đủ/);
    assert.equal(calls.length, 0);
  });
  it('khóa đúng thì trả về model dùng được, và đã thử hỏi một câu thật', async () => {
    const calls = pretend((turn) => (turn === 1 ? { json: { models: [model('gemini-helium')] } } : said('{"ok":true}')));
    const connection = await connectGemini(`  ${KEY}\n`);
    assert.deepEqual(connection, { key: KEY, models: [{ name: 'gemini-helium', most: 65536, thinks: true }] });
    assert.equal(calls.length, 2);
  });
  it('nhớ và quên khóa', () => {
    const box = new Map();
    const storage = { getItem: (key) => box.get(key) ?? null, setItem: (key, value) => box.set(key, value), removeItem: (key) => box.delete(key) };
    assert.equal(savedConnection(storage), null);
    saveConnection({ key: KEY, models: MODELS }, storage);
    assert.deepEqual(savedConnection(storage), { key: KEY, models: MODELS });
    forgetConnection(storage);
    assert.equal(savedConnection(storage), null);
    storage.setItem([...box.keys()][0] ?? 'thap-khoa-luan-ai', 'hỏng');
    assert.equal(savedConnection(storage), null);
  });
});
