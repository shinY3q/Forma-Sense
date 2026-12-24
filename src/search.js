// Спрощений пошук за змістом для демо: основи слів + групи понять + рідкість поняття.
import { QA } from './doc.js'
const G = `why: чому навіщо нащо заради причин для~чого потреб
good: переваг хорош обра обир вибра виріш зупинил сильн кращ добр плюс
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
err: заваж помил хиб збо плута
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
orig: змін незмін оригінал зміню редаг зіпсу псув пошкод
gen: генер створює вигад придум складає фантаз галюц
fact: факт вигад правд відомост брех
net: інтернет мереж~ онлайн офлайн локальн wifi зв’язк
data: дан зберіг приватн конфіденц надсил сервер
delay: затрим швидк секунд довго час чека повільн прискор миттєв
less: зменш скорот прискор оптиміз
hw: комп’ютер компютер ноутбук вимог залізо відеокарт windows процесор
test: тест перевір експеримент випробув
limit: обмеж недолік слабк мінус недопрац
future: розвив розвит майбутн плану плані покращ далі дода
concl: висновк підсум результат
topic: тем
actual: актуальн важлив
goal: мет ціл прагн
task: завдан задач
object: об’єкт обєкт
subject: предмет
who: кого аудитор студент викладач користуват
analog: аналог конкур схож альтернатив відрізн порівнян
parts: частин модул склада архітектур компонент
prog: програм python пайтон код технолог написан
rec2: запис мікрофон звук сигнал
freq: частот дискрет герц кгц`.split('\n').map((l) => { const [k, v] = l.split(': '); return [k, v.replace(/~/g, '').split(' ')] })
const STOP = new Set('яку якої якого якою яким яких чим чого кому а і й та у в на з із до за що це ви ваш ваша ваше ваші як який яка яке які саме чи не є бути був було ми він вона воно вони його її їх або про від цю цей ця ці той так ще вже можна мені нам вам будь ласка скажіть розкажіть поясніть вирішили би б коли де хто'.split(' '))
// слова, які самі не кажуть, про що питають: на оцінку покриття не впливають (порівнюються за початком)
const FILL = 'мож щось якщо буд працю роби програм застосунк застосунок систем робот ваш ваши наш наскільки скільки дуже треба потріб став взагалі'.split(' ')
const filler = (t) => FILL.some((p) => t.startsWith(p) && t.length - p.length < 5)
const SOFT = new Set(['why', 'use', 'who'])
// коротка основа приймає лише закінчення: «тем» підходить до «темою», але не до «температури»
const fits = (t, p) => p && t.startsWith(p) && t.length - p.length <= (p.length < 4 ? 3 : p.length < 5 ? 6 : 12)
const stem = (t) => t.slice(0, Math.max(4, Math.min(6, t.length - 2)))
const tok = (s) => s.toLowerCase().replace(/[ʼ'`]/g, '’').match(/[a-zа-яіїєґ0-9’]+/g) || []
function vec(s, w = 1, out = new Map()) {
  for (const t of tok(s)) {
    let hit = false
    for (const [k, st] of G) if (st.some((p) => fits(t, p))) { out.set('#' + k, Math.max(out.get('#' + k) || 0, w)); hit = true }
    if (!STOP.has(t) && !filler(t) && t.length > 2) { const r = stem(t); out.set(r, Math.max(out.get(r) || 0, w * (hit ? 0.45 : 0.8))) }
  }
  return out
}
const index = QA.map((x) => vec(x.a, 0.62, vec(x.q, 1)))
const df = new Map(); index.forEach((v) => v.forEach((_, k) => df.set(k, (df.get(k) || 0) + 1)))
const idf = (k) => Math.log(1 + QA.length / (df.get(k) || 0.6))
const norm = (v) => Math.sqrt([...v].reduce((s, [k, w]) => s + (w * idf(k)) ** 2, 0)) || 1
const norms = index.map(norm)
// Схожості замало: одне спільне слово («ноутбук») ще не означає, що документ відповідає на запитання.
// Тому рахуємо, яку частку змістовних слів справді покриває знайдений фрагмент.
// Слово із заголовка важить повністю, лише з відповіді — три чверті.
// Незнайоме документу слово тягне вниз найсильніше, знайоме, але відсутнє саме тут, важить наполовину.
const parts = (text) => tok(text).filter((t) => !STOP.has(t) && !filler(t) && t.length > 2).map((t) => {
  const c = G.filter(([, st]) => st.some((p) => fits(t, p))).map(([k]) => k)
  return { keys: [...c.map((k) => '#' + k), stem(t)], w: c.length && c.every((k) => SOFT.has(k)) ? 0.25 : 1 }
})
function cover(ps, v) {
  let got = 0, all = 0
  for (const { keys, w } of ps) { const best = Math.max(...keys.map((k) => v.get(k) || 0)), known = keys.some((k) => df.has(k)); got += w * (best >= 0.8 ? 1 : best && 0.75); all += best ? w : known ? w * 0.5 : w * 1.3 }
  return all ? got / all : 1
}
export const MIN_SCORE = 0.24
export function search(text, limit = 3) {
  const t0 = performance.now(), q = vec(text), qn = norm(q), ps = parts(text)
  const res = QA.map((x, i) => {
    let d = 0; q.forEach((w, k) => { const m = index[i].get(k); if (m) d += w * m * idf(k) ** 2 })
    const score = d / (qn * norms[i] ** 0.7), c = cover(ps, index[i])
    return { ...x, score: score * c }
  }).sort((a, b) => b.score - a.score)
  return { ms: performance.now() - t0, found: res[0].score > MIN_SCORE, results: res.slice(0, limit) }
}
