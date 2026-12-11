export type GrammarTopic = { slug: string; title: string; level: string; summary: string; rules: { h: string; text: string; ex: string[] }[]; mistakes: [string, string][] };

export const GRAMMAR: GrammarTopic[] = [
  {
    slug: "present-simple", title: "Present Simple", level: "A1",
    summary: "Привычки, факты и расписания.",
    rules: [
      { h: "Форма", text: "Глагол в начальной форме; для he/she/it добавляем -s/-es.", ex: ["I work in IT.", "She works from home.", "He watches series every evening."] },
      { h: "Вопрос и отрицание", text: "Вспомогательный do/does; после does глагол без -s.", ex: ["Do you like coffee?", "Does she speak French?", "He doesn't eat meat."] },
      { h: "Слова-подсказки", text: "always, usually, often, sometimes, never, every day/week.", ex: ["I usually get up at 7.", "We never work on Sundays."] },
    ],
    mistakes: [["She work in a bank.", "She works in a bank."], ["Does he likes it?", "Does he like it?"]],
  },
  {
    slug: "present-continuous", title: "Present Continuous", level: "A1",
    summary: "То, что происходит сейчас или в текущий период.",
    rules: [
      { h: "Форма", text: "am/is/are + глагол с -ing.", ex: ["I'm reading a great book.", "They are working on a new project."] },
      { h: "Когда использовать", text: "Сейчас, в эти дни, временные ситуации и планы на ближайшее будущее.", ex: ["Look! It's snowing.", "I'm meeting Anna tomorrow."] },
      { h: "Не используем со state verbs", text: "know, like, want, need, believe обычно не ставятся в -ing.", ex: ["I know the answer. (не I'm knowing)"] },
    ],
    mistakes: [["I am agree.", "I agree."], ["She is work now.", "She is working now."]],
  },
  {
    slug: "past-simple", title: "Past Simple", level: "A2",
    summary: "Законченные действия в прошлом, когда известно время.",
    rules: [
      { h: "Форма", text: "Правильные глаголы + -ed; неправильные — вторая форма (go → went).", ex: ["I visited London last year.", "We went to the cinema yesterday."] },
      { h: "Вопрос и отрицание", text: "did + начальная форма глагола.", ex: ["Did you see the match?", "I didn't buy anything."] },
    ],
    mistakes: [["Did you went there?", "Did you go there?"], ["I didn't saw him.", "I didn't see him."]],
  },
  {
    slug: "present-perfect", title: "Present Perfect", level: "B1",
    summary: "Опыт и результат без точного времени.",
    rules: [
      { h: "Форма", text: "have/has + третья форма глагола.", ex: ["I have been to Japan.", "She has already left."] },
      { h: "Когда использовать", text: "Опыт (ever, never), результат к настоящему (already, yet, just), период до сейчас (for, since).", ex: ["Have you ever tried sushi?", "I've lived here since 2020."] },
      { h: "Present Perfect или Past Simple", text: "Если названо время в прошлом — только Past Simple.", ex: ["I have seen this film. → I saw it last week."] },
    ],
    mistakes: [["I have seen him yesterday.", "I saw him yesterday."], ["I live here for 5 years.", "I have lived here for 5 years."]],
  },
  {
    slug: "future", title: "Будущее: will, going to, Present Continuous", level: "A2",
    summary: "Три способа говорить о будущем.",
    rules: [
      { h: "will", text: "Решение в момент речи, прогноз, обещание.", ex: ["I'll call you back.", "It will probably rain."] },
      { h: "be going to", text: "Намерение, план, решённый заранее; прогноз по признакам.", ex: ["I'm going to learn Spanish.", "Look at those clouds — it's going to rain."] },
      { h: "Present Continuous", text: "Договорённость с временем и местом.", ex: ["We're flying to Rome on Friday."] },
    ],
    mistakes: [["I will to call you.", "I will call you."]],
  },
  {
    slug: "articles", title: "Артикли a / an / the", level: "A2",
    summary: "Самая частая ошибка русскоязычных учеников.",
    rules: [
      { h: "a / an", text: "Один из многих, впервые упоминаем; an перед гласным звуком.", ex: ["I saw a dog.", "an hour, an idea, a university"] },
      { h: "the", text: "Конкретный, уже известный или единственный.", ex: ["The dog was huge.", "the sun, the capital of France"] },
      { h: "Без артикля", text: "Общие понятия во множественном числе и неисчисляемые в общем смысле.", ex: ["I love music.", "Dogs are loyal."] },
    ],
    mistakes: [["She is teacher.", "She is a teacher."], ["I like the music in general.", "I like music."]],
  },
  {
    slug: "comparatives", title: "Сравнительная и превосходная степень", level: "A2",
    summary: "bigger, more interesting, the best.",
    rules: [
      { h: "Короткие прилагательные", text: "-er / the -est.", ex: ["cheap → cheaper → the cheapest"] },
      { h: "Длинные прилагательные", text: "more / the most.", ex: ["expensive → more expensive → the most expensive"] },
      { h: "Исключения", text: "good → better → the best; bad → worse → the worst; far → further.", ex: ["This is the best day of my life."] },
    ],
    mistakes: [["more better", "better"], ["the most cheap", "the cheapest"]],
  },
  {
    slug: "conditionals", title: "Условные предложения", level: "B1",
    summary: "Zero, First, Second, Third conditional.",
    rules: [
      { h: "First", text: "Реальное будущее: If + Present Simple, will + глагол.", ex: ["If it rains, we'll stay at home."] },
      { h: "Second", text: "Гипотеза, нереальное сейчас: If + Past Simple, would + глагол.", ex: ["If I had more time, I would travel."] },
      { h: "Third", text: "Нереальное прошлое: If + had + V3, would have + V3.", ex: ["If I had known, I would have come."] },
    ],
    mistakes: [["If I will see him, I will tell him.", "If I see him, I will tell him."], ["If I would have money...", "If I had money..."]],
  },
  {
    slug: "modals", title: "Модальные глаголы", level: "B1",
    summary: "can, could, must, have to, should, might.",
    rules: [
      { h: "Обязанность", text: "must — внутреннее «надо»; have to — правило извне; don't have to — не обязательно.", ex: ["I must call mum.", "We have to wear a uniform.", "You don't have to come."] },
      { h: "Совет", text: "should / shouldn't.", ex: ["You should see a doctor."] },
      { h: "Вероятность", text: "might/may — возможно, must — наверняка, can't — точно нет.", ex: ["She might be late.", "He must be tired.", "It can't be true."] },
    ],
    mistakes: [["You must to go.", "You must go."], ["He can swims.", "He can swim."]],
  },
  {
    slug: "passive", title: "Страдательный залог", level: "B1",
    summary: "Когда важно действие, а не кто его совершил.",
    rules: [
      { h: "Форма", text: "be в нужном времени + третья форма.", ex: ["The letter was sent yesterday.", "English is spoken here.", "The bridge is being repaired."] },
      { h: "by", text: "Исполнителя добавляем через by, только если он важен.", ex: ["The book was written by Orwell."] },
    ],
    mistakes: [["The house was build in 1990.", "The house was built in 1990."]],
  },
  {
    slug: "reported-speech", title: "Косвенная речь", level: "B2",
    summary: "Как пересказать чужие слова.",
    rules: [
      { h: "Сдвиг времён", text: "После said/told время обычно сдвигается назад.", ex: ["\"I'm tired\" → She said she was tired.", "\"I will help\" → He said he would help."] },
      { h: "Вопросы", text: "Прямой порядок слов, без do/did.", ex: ["\"Where do you live?\" → She asked where I lived."] },
    ],
    mistakes: [["She asked where do I live.", "She asked where I lived."], ["He said me that...", "He told me that..."]],
  },
  {
    slug: "gerund-infinitive", title: "Герундий и инфинитив", level: "B1",
    summary: "enjoy doing или want to do?",
    rules: [
      { h: "-ing после", text: "enjoy, mind, avoid, finish, keep, suggest, be into, look forward to.", ex: ["I enjoy cooking.", "I look forward to hearing from you."] },
      { h: "to + глагол после", text: "want, decide, plan, hope, agree, refuse, would like.", ex: ["I decided to stay.", "I'd like to book a table."] },
      { h: "Меняет смысл", text: "stop doing (бросить) / stop to do (остановиться, чтобы); remember doing / remember to do.", ex: ["I stopped smoking.", "I stopped to buy coffee."] },
    ],
    mistakes: [["I look forward to hear from you.", "I look forward to hearing from you."], ["I enjoy to swim.", "I enjoy swimming."]],
  },
];
