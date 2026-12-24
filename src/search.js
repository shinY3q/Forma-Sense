// Спрощений пошук за змістом для демо: основи слів + групи понять + рідкість поняття.
import { QA } from './doc.js'
const G = `why: чому навіщо нащо заради причин для~чого потреб
good: переваг обра обир вибра виріш зупинил сильн кращ добр плюс
use: викорис застосов
model: модел нейрон мереж whisper віспер вісперу
whisper: whisper віспер
rec: розпізна розпізнава транскриб
speech: мовлен голос усн говор говорит диктор промов
ukr: українськ україн
lang: мов багатомовн
noise: шум гамір відлун галас гучн
silence: тиш пауз мовчан vad
vad: vad
lora: lora лора донавч дотрен навча адапт файнтюн ваг
size: розмір велик середн пам’ят памят
acc: точніст точн wer метрик якіст якісн вимір оцін
err: помил хиб збо плута
sem: семантич зміст сенс значен розумі смисл
emb: ембед вектор числов
cos: косинус подібн кут близьк порівн
key: ключов
para: перефраз інакш інш формул своїм різн
none: немає відсутн знайд невдал
thr: поріг порог меж
split: ділит розділ розбив поділ структур аналіз
fmt: формат pdf docx txt word файл тип
page: сторін номер
hl: виділ підсвіч маркер кольор
orig: оригінал зміню редаг зіпсу псув пошкод
gen: генер створює вигад придум складає фантаз галюц
fact: факт вигад правд відомост брех
net: інтернет мереж~ онлайн офлайн локальн wifi зв’язк
data: дан зберіг приватн конфіденц надсил сервер
delay: затрим швидк секунд довго час чека повільн прискор миттєв
less: зменш скорот прискор оптиміз
hw: комп’ютер компютер ноутбук вимог залізо відеокарт windows процесор
test: тест перевір експеримент випробув
limit: обмеж недолік слабк мінус недопрац
future: розвив розвит майбутн план покращ далі дода
concl: висновк підсум результат
topic: тем
actual: актуальн важлив
goal: мет ціл прагн
task: завдан задач
object: об’єкт обєкт
subject: предмет
who: кого аудитор студент викладач корист~увач
analog: аналог конкур схож альтернатив відрізн порівнян
parts: частин модул склада архітектур компонент
prog: програм python пайтон код технолог написан
rec2: запис мікрофон звук сигнал
freq: частот дискрет герц кгц`.split('\n').map((l) => { const [k, v] = l.split(': '); return [k, v.replace(/~/g, '').split(' ')] })
const STOP = new Set('а і й та у в на з із до за що це ви ваш ваша ваше ваші як який яка яке які саме чи не є бути був було ми він вона воно вони його її їх або про від цю цей ця ці той так ще вже можна мені нам вам будь ласка скажіть розкажіть поясніть вирішили би б коли де хто'.split(' '))
const tok = (s) => s.toLowerCase().replace(/[ʼ'`]/g, '’').match(/[a-zа-яіїєґ0-9’]+/g) || []
function vec(s, w = 1, out = new Map()) {
  for (const t of tok(s)) {
    let hit = false
    for (const [k, st] of G) if (st.some((p) => p && t.startsWith(p))) { out.set('#' + k, Math.max(out.get('#' + k) || 0, w)); hit = true }
    if (!STOP.has(t) && t.length > 2) { const r = t.slice(0, Math.max(4, Math.min(6, t.length - 2))); out.set(r, Math.max(out.get(r) || 0, w * (hit ? 0.45 : 0.8))) }
  }
  return out
}
const index = QA.map((x) => vec(x.a, 0.62, vec(x.q, 1)))
const df = new Map(); index.forEach((v) => v.forEach((_, k) => df.set(k, (df.get(k) || 0) + 1)))
const idf = (k) => Math.log(1 + QA.length / (df.get(k) || 0.6))
const norm = (v) => Math.sqrt([...v].reduce((s, [k, w]) => s + (w * idf(k)) ** 2, 0)) || 1
const norms = index.map(norm)
export function search(text, limit = 3) {
  const t0 = performance.now(), q = vec(text), qn = norm(q)
  const res = QA.map((x, i) => {
    let d = 0; q.forEach((w, k) => { const m = index[i].get(k); if (m) d += w * m * idf(k) ** 2 })
    return { ...x, score: d / (qn * norms[i] ** 0.7) }
  }).sort((a, b) => b.score - a.score).slice(0, limit)
  return { ms: performance.now() - t0, found: res[0].score > 0.3, results: res }
}
