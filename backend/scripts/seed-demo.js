/**
 * Demo data for local development: an admin account, 3 topics and
 * 15 questions in Uzbek and Russian, so tests, battles and the exam
 * work right away.
 *
 * Runs automatically from `npm run dev:local` when the database has no
 * users. Can also be run against the database in .env:
 *
 *   npm run seed:demo
 *
 * Local admin account (for this demo database only):
 *   email:    admin@tezzprava.test
 *   password: Admin12345
 */
import { User } from '../src/models/User.model.js';
import { Topic } from '../src/models/Topic.model.js';
import { Question } from '../src/models/Question.model.js';

export const DEMO_ADMIN = {
  name: 'Admin',
  email: 'admin@tezzprava.test',
  password: 'Admin12345',
};

// Each question: [uz text, ru text], answers as [uz, ru] with the correct one first
// (the order is shuffled for every test anyway), then [uz, ru] explanation.
export const DEMO_TOPICS = [
  {
    title_uz: "Yo'l belgilari",
    title_ru: 'Дорожные знаки',
    description_uz: "Demo: belgilar guruhlari va asosiy belgilar.",
    description_ru: 'Демо: группы знаков и основные знаки.',
    questions: [
      {
        text: ['Qizil sakkiz burchakli belgi nimani anglatadi?', 'Что означает красный восьмиугольный знак?'],
        answers: [
          ["To'xtamasdan harakatlanish taqiqlanadi", 'Движение без остановки запрещено'],
          ['Kirish taqiqlangan', 'Въезд запрещён'],
          ["Asosiy yo'l", 'Главная дорога'],
          ["Yo'l bering", 'Уступите дорогу'],
        ],
        explanation: [
          "Bu \"STOP\" belgisi: to'xtash chizig'i oldida albatta to'xtash kerak.",
          'Это знак «STOP»: нужно обязательно остановиться перед стоп-линией.',
        ],
      },
      {
        text: [
          "Qizil hoshiyali uchburchak shaklidagi belgilar qaysi guruhga kiradi?",
          'К какой группе относятся треугольные знаки с красной каймой?',
        ],
        answers: [
          ['Ogohlantiruvchi belgilar', 'Предупреждающие знаки'],
          ['Taqiqlovchi belgilar', 'Запрещающие знаки'],
          ['Buyuruvchi belgilar', 'Предписывающие знаки'],
          ['Axborot belgilari', 'Информационные знаки'],
        ],
        explanation: [
          "Ogohlantiruvchi belgilar oldinda xavfli joy borligini bildiradi.",
          'Предупреждающие знаки сообщают об опасном участке впереди.',
        ],
      },
      {
        text: ['Ko\'k doira shaklidagi belgilar qaysi guruhga kiradi?', 'К какой группе относятся круглые синие знаки?'],
        answers: [
          ['Buyuruvchi belgilar', 'Предписывающие знаки'],
          ['Ogohlantiruvchi belgilar', 'Предупреждающие знаки'],
          ['Imtiyoz belgilari', 'Знаки приоритета'],
          ['Servis belgilari', 'Знаки сервиса'],
        ],
        explanation: [
          "Buyuruvchi belgilar majburiy harakat yo'nalishi yoki tartibini ko'rsatadi.",
          'Предписывающие знаки указывают обязательное направление или порядок движения.',
        ],
      },
      {
        text: ['"Yo\'l bering" belgisi qanday shaklda?', 'Какую форму имеет знак «Уступите дорогу»?'],
        answers: [
          ['Uchi pastga qaragan uchburchak', 'Треугольник, обращённый вершиной вниз'],
          ['Sariq romb', 'Жёлтый ромб'],
          ['Qizil doira', 'Красный круг'],
          ["Ko'k kvadrat", 'Синий квадрат'],
        ],
        explanation: [
          "Teskari uchburchak — kesib o'tilayotgan yo'ldagi transportga yo'l berish kerak.",
          'Перевёрнутый треугольник — нужно уступить дорогу транспорту на пересекаемой дороге.',
        ],
      },
      {
        text: ['"Asosiy yo\'l" belgisi qanday ko\'rinishda?', 'Как выглядит знак «Главная дорога»?'],
        answers: [
          ['Oq hoshiyali sariq romb', 'Жёлтый ромб с белой каймой'],
          ['Qizil sakkiz burchak', 'Красный восьмиугольник'],
          ['Teskari uchburchak', 'Перевёрнутый треугольник'],
          ["Ko'k doira", 'Синий круг'],
        ],
        explanation: [
          "Bu belgi siz asosiy yo'lda ekaningizni bildiradi.",
          'Этот знак означает, что вы находитесь на главной дороге.',
        ],
      },
    ],
  },
  {
    title_uz: 'Svetofor signallari',
    title_ru: 'Сигналы светофора',
    description_uz: 'Demo: svetofor va tartibga soluvchi signallari.',
    description_ru: 'Демо: сигналы светофора и регулировщика.',
    questions: [
      {
        text: ['Svetoforning qizil signali nimani bildiradi?', 'Что означает красный сигнал светофора?'],
        answers: [
          ['Harakat taqiqlanadi', 'Движение запрещено'],
          ['Harakatga ruxsat beriladi', 'Движение разрешено'],
          ['Ehtiyot bo\'lib harakatlanish mumkin', 'Можно ехать с осторожностью'],
          ['Faqat o\'ngga burilish mumkin', 'Можно только повернуть направо'],
        ],
        explanation: ['Qizil signal — to\'xtash va kutish.', 'Красный сигнал — остановиться и ждать.'],
      },
      {
        text: ['Yashil signalning miltillashi nimani bildiradi?', 'Что означает мигающий зелёный сигнал?'],
        answers: [
          ['Yashil vaqt tugayapti, tez orada taqiqlovchi signal yonadi', 'Время зелёного истекает, скоро включится запрещающий сигнал'],
          ['Svetofor ishlamayapti', 'Светофор неисправен'],
          ['Faqat jamoat transporti o\'tishi mumkin', 'Проезд только для общественного транспорта'],
          ['Tezlikni oshirish kerak', 'Нужно увеличить скорость'],
        ],
        explanation: [
          "Miltillovchi yashil ruxsat beradi, lekin u tez orada o'zgarishini ogohlantiradi.",
          'Мигающий зелёный разрешает движение, но предупреждает о скорой смене сигнала.',
        ],
      },
      {
        text: ['Sariq miltillovchi signal nimani bildiradi?', 'Что означает жёлтый мигающий сигнал?'],
        answers: [
          ["Tartibga solinmagan chorraha yoki piyodalar o'tish joyi, ehtiyot bo'ling", 'Нерегулируемый перекрёсток или пешеходный переход, будьте осторожны'],
          ['Harakat butunlay taqiqlanadi', 'Движение полностью запрещено'],
          ['Yo\'l yopiq', 'Дорога закрыта'],
          ['Faqat piyodalar o\'tishi mumkin', 'Могут идти только пешеходы'],
        ],
        explanation: [
          "Bunday chorrahada belgilar va ustunlik qoidalariga amal qilinadi.",
          'На таком перекрёстке действуют знаки и правила приоритета.',
        ],
      },
      {
        text: [
          "Tartibga soluvchining signali svetofor signaliga zid bo'lsa, qaysi biriga amal qilinadi?",
          'Сигнал регулировщика противоречит сигналу светофора. Чему подчиняться?',
        ],
        answers: [
          ['Tartibga soluvchining signaliga', 'Сигналу регулировщика'],
          ['Svetofor signaliga', 'Сигналу светофора'],
          ["Yo'l belgisiga", 'Дорожному знаку'],
          ["O'z xohishiga ko'ra", 'По своему усмотрению'],
        ],
        explanation: [
          "Tartibga soluvchining signallari svetofor va belgilardan ustun turadi.",
          'Сигналы регулировщика имеют приоритет над светофором и знаками.',
        ],
      },
      {
        text: ['Qizil va sariq signal birga yonsa nimani bildiradi?', 'Что означает одновременно включённые красный и жёлтый сигналы?'],
        answers: [
          ['Harakat taqiqlanadi, tez orada yashil yonadi', 'Движение запрещено, скоро включится зелёный'],
          ['Harakatga ruxsat beriladi', 'Движение разрешено'],
          ['Svetofor ishlamayapti', 'Светофор неисправен'],
          ['Faqat chapga burilish mumkin', 'Можно только повернуть налево'],
        ],
        explanation: [
          "Bu yashil signal yaqinlashayotganini bildiradi, lekin hali harakatlanish mumkin emas.",
          'Это предупреждение о скором зелёном, но ехать ещё нельзя.',
        ],
      },
    ],
  },
  {
    title_uz: 'Ustunlik va xavfsizlik',
    title_ru: 'Приоритет и безопасность',
    description_uz: "Demo: chorrahalar, piyodalar va xavfsizlik qoidalari.",
    description_ru: 'Демо: перекрёстки, пешеходы и правила безопасности.',
    questions: [
      {
        text: [
          "Teng ahamiyatli yo'llar chorrahasida kim birinchi o'tadi?",
          'Кто проезжает первым на перекрёстке равнозначных дорог?',
        ],
        answers: [
          ["O'ng tomondan yaqinlashayotgan transport", 'Транспорт, приближающийся справа'],
          ["Chap tomondan yaqinlashayotgan transport", 'Транспорт, приближающийся слева'],
          ['Tezroq harakatlanayotgan transport', 'Тот, кто едет быстрее'],
          ['Kattaroq transport', 'Более крупное транспортное средство'],
        ],
        explanation: [
          "Teng ahamiyatli yo'llarda o'ngdan kelayotganga yo'l beriladi.",
          'На равнозначных дорогах уступают тому, кто приближается справа.',
        ],
      },
      {
        text: ['Xavfsizlik kamarini kim taqishi kerak?', 'Кто должен быть пристёгнут ремнём безопасности?'],
        answers: [
          ['Haydovchi va barcha yo\'lovchilar', 'Водитель и все пассажиры'],
          ['Faqat haydovchi', 'Только водитель'],
          ['Faqat oldingi o\'rindiqdagilar', 'Только сидящие спереди'],
          ['Faqat shahar tashqarisida', 'Только за городом'],
        ],
        explanation: [
          "Kamar bilan jihozlangan avtomobilda hamma taqishi shart.",
          'В автомобиле, оборудованном ремнями, пристёгнуты должны быть все.',
        ],
      },
      {
        text: [
          "Tartibga solinmagan piyodalar o'tish joyiga yaqinlashganda haydovchi nima qilishi kerak?",
          'Что должен сделать водитель у нерегулируемого пешеходного перехода?',
        ],
        answers: [
          ["O'tayotgan piyodalarga yo'l berish", 'Уступить дорогу переходящим пешеходам'],
          ['Signal berib, o\'tib ketish', 'Подать сигнал и проехать'],
          ['Tezlikni oshirish', 'Увеличить скорость'],
          ['Faqat kechasi to\'xtash', 'Останавливаться только ночью'],
        ],
        explanation: [
          "Piyodalar o'tish joyida piyoda ustunlikka ega.",
          'На пешеходном переходе у пешехода приоритет.',
        ],
      },
      {
        text: [
          "Ko'k yalt-yalt etuvchi chiroq va maxsus tovush signali yoqilgan avtomobil yaqinlashsa nima qilish kerak?",
          'Приближается автомобиль с синим проблесковым маячком и спецсигналом. Что делать?',
        ],
        answers: [
          ["Unga yo'l berish", 'Уступить ему дорогу'],
          ["Harakatni davom ettirish", 'Продолжать движение как обычно'],
          ['Uni quvib o\'tish', 'Обогнать его'],
          ['Ovozli signal berish', 'Подать звуковой сигнал'],
        ],
        explanation: [
          "Maxsus signallar yoqilgan transportga yo'l berish majburiy.",
          'Транспорту с включёнными спецсигналами уступать дорогу обязательно.',
        ],
      },
      {
        text: [
          "Haydash paytida telefondan qo'lda ushlab foydalanish mumkinmi?",
          'Можно ли во время движения пользоваться телефоном, держа его в руке?',
        ],
        answers: [
          ['Yo\'q, faqat qo\'l tegizmasdan gaplashish moslamasi bilan', 'Нет, только через устройство громкой связи'],
          ['Ha, istalgan vaqtda', 'Да, в любое время'],
          ['Ha, faqat svetoforda', 'Да, но только на светофоре'],
          ['Ha, agar tezlik past bo\'lsa', 'Да, если скорость небольшая'],
        ],
        explanation: [
          "Telefonni qo'lda ushlab gaplashish diqqatni chalg'itadi va taqiqlanadi.",
          'Разговор с телефоном в руке отвлекает и запрещён.',
        ],
      },
    ],
  },
];

/**
 * Databases seeded before the project was renamed to tezzPrava have the demo
 * admin under the old address; move it to the current one.
 */
export const renameLegacyDemoAdmin = async () => {
  const LEGACY_EMAIL = 'admin@roadready.test';
  if (await User.exists({ email: DEMO_ADMIN.email })) return false;
  const res = await User.updateOne({ email: LEGACY_EMAIL }, { $set: { email: DEMO_ADMIN.email } });
  return res.modifiedCount > 0;
};

/** Fills an empty database. Does nothing if any user already exists. */
export const seedDemoIfEmpty = async () => {
  if (await User.exists({})) return false;

  // Admin with Premium (no expiry) so every feature, the exam included, can be tried.
  await User.create({ ...DEMO_ADMIN, role: 'admin', subscription: 'premium' });

  for (const [order, t] of DEMO_TOPICS.entries()) {
    const topic = await Topic.create({
      title: t.title_uz,
      title_uz: t.title_uz,
      title_ru: t.title_ru,
      description_uz: t.description_uz,
      description_ru: t.description_ru,
      order,
      isPublished: true,
    });

    await Question.insertMany(
      t.questions.map((q) => ({
        topic: topic._id,
        text: q.text[0],
        text_uz: q.text[0],
        text_ru: q.text[1],
        answers: q.answers.map(([uz, ru], i) => ({ text: uz, text_uz: uz, text_ru: ru, isCorrect: i === 0 })),
        explanation: q.explanation[0],
        explanation_uz: q.explanation[0],
        explanation_ru: q.explanation[1],
        difficulty: 'easy',
        isPremium: false,
        isPublished: true,
      }))
    );

    topic.questionCount = t.questions.length;
    await topic.save();
  }

  const questionCount = DEMO_TOPICS.reduce((n, t) => n + t.questions.length, 0);
  // eslint-disable-next-line no-console
  console.log(`🌱 Demo data added: ${DEMO_TOPICS.length} topics, ${questionCount} questions, admin ${DEMO_ADMIN.email}`);
  return true;
};

// `npm run seed:demo` — seed the database from .env (only if it has no users).
const isDirectRun = process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/').split('/').pop());
if (isDirectRun) {
  const { default: mongoose } = await import('mongoose');
  const { env } = await import('../src/config/env.js');
  await mongoose.connect(env.mongoUri);
  const seeded = await seedDemoIfEmpty();
  // eslint-disable-next-line no-console
  if (!seeded) console.log('Database already has users — nothing was added.');
  await mongoose.disconnect();
}
