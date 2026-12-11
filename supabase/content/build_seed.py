"""Собирает supabase/seed.sql из программ курсов ниже.
Запуск: python3 supabase/content/build_seed.py
Методист может дописывать уроки сюда или править их в админке платформы.
"""
import json, pathlib

def speak(heading, questions, task="Обсудите с преподавателем. Отвечайте полными предложениями."):
    return {"title": "Warm-up", "kind": "speak", "heading": heading, "task": task, "questions": questions}

def match(heading, pairs, title="Vocabulary"):
    return {"title": title, "kind": "match", "heading": heading,
            "task": "Нажмите слово слева, затем его перевод справа.", "pairs": pairs}

def choose(heading, items, rule=None, title="Grammar", task="Выберите правильный вариант."):
    s = {"title": title, "kind": "choose", "heading": heading, "task": task,
         "items": [{"q": q, "options": o, "answer": a} for q, o, a in items]}
    if rule: s["rule"] = rule
    return s

def gap(heading, items, title="Practice", task="Впишите слово в нужной форме и нажмите «Проверить»."):
    return {"title": title, "kind": "gap", "heading": heading, "task": task,
            "items": [{"before": b, "hint": h, "after": a, "answers": ans} for b, h, a, ans in items]}

def order(heading, items, title="Word order"):
    return {"title": title, "kind": "order", "heading": heading, "task": "Нажимайте на слова в правильном порядке.",
            "items": [{"words": w.split(" | "), "answer": a} for w, a in items]}

def tf(heading, text, items, title="Reading"):
    return {"title": title, "kind": "tf", "heading": heading, "task": "Прочитайте текст и отметьте True или False.",
            "text": text, "items": [{"q": q, "answer": a} for q, a in items]}

def theory(heading, paragraphs, title="Before the lesson", video=None):
    st = {"title": title, "kind": "theory", "heading": heading, "paragraphs": paragraphs}
    if video: st["video"] = video
    return st

def write(heading, prompt, min_words=40, title="Writing"):
    return {"title": title, "kind": "write", "heading": heading, "task": "Напишите ответ. Его проверит преподаватель.", "prompt": prompt, "minWords": min_words}

def record(heading, prompts, title="Speaking"):
    return {"title": title, "kind": "record", "heading": heading, "task": "Запишите голосовой ответ: нажмите на микрофон, ответьте и остановите запись.", "prompts": prompts}

def words(pairs_with_examples):
    return [{"word": w, "translation": t, "example": e} for w, t, e in pairs_with_examples]

# ---------------------------------------------------------------------------
COURSES = [
 {"slug": "general-b1", "title": "General English · Intermediate", "track": "adult", "level": "B1",
  "description": "Разговорный английский для работы, путешествий и жизни. 50-минутные уроки, где говорите вы.",
  "units": [
   {"title": "People and places", "lessons": [
     {"title": "First impressions", "subtitle": "Present Simple vs Present Continuous",
      "steps": [
        theory("Два настоящих времени", ["Present Simple — привычки и факты: I work in IT. She drinks coffee every morning.", "Present Continuous — действие сейчас или временный период: I'm working on a new project this month.", "Слова-подсказки: usually, every day, always → Simple; now, at the moment, these days → Continuous."]),
        speak("Знакомимся", ["Tell me about yourself in three sentences.", "What are you working on these days?", "What do you usually do at the weekend?"]),
        match("Слова для рассказа о себе", [["outgoing","общительный"],["reliable","надёжный"],["to get on with","ладить с"],["colleague","коллега"],["hometown","родной город"],["busy","занятой"]]),
        choose("Present Simple или Present Continuous?", [
          ("I usually ___ to work by metro.", ["go","am going","goes"], 0),
          ("Look! It ___ outside.", ["snows","is snowing","snow"], 1),
          ("She ___ on a new project this month.", ["works","is working","work"], 1),
          ("We ___ coffee every morning.", ["are drinking","drinks","drink"], 2),
          ("What ___ you ___ right now?", ["do / do","are / doing","does / do"], 1)],
          rule="Present Simple — привычки и факты: usually, every day, always. Present Continuous — то, что происходит сейчас или в этот период: now, at the moment, this month."),
        gap("Поставьте глагол в нужную форму", [
          ("My brother", "live", "in Almaty.", ["lives"]),
          ("Right now I", "read", "a great book.", ["am reading","'m reading"]),
          ("They", "not / like", "early meetings.", ["don't like","do not like"]),
          ("Why", "you / smile", "?", ["are you smiling"])]),
        order("Соберите вопрос", [
          ("do | What | you | do?", "What do you do?"),
          ("are | Where | you | from?", "Where are you from?"),
          ("you | are | working | on | What?", "What are you working on?")]),
      ],
      "homework": [
        choose("Повторим времена", [
          ("He always ___ late.", ["is coming","comes","come"], 1),
          ("I ___ dinner, can I call you back?", ["cook","am cooking","cooks"], 1),
          ("Water ___ at 100 degrees.", ["boils","is boiling","boil"], 0),
          ("Listen! Somebody ___ .", ["sings","is singing","sing"], 1)], title="Задание 1"),
        gap("Впишите глагол", [
          ("She", "speak", "three languages.", ["speaks"]),
          ("We", "have", "a meeting at the moment.", ["are having","'re having"]),
          ("", "you / often / travel", "for work?", ["do you often travel"])], title="Задание 2"),
      ],
      "words": words([("outgoing","общительный","She's very outgoing and makes friends easily."),("reliable","надёжный","He's a reliable colleague."),("to get on with","ладить с","I get on well with my manager."),("hometown","родной город","My hometown is Karaganda.")])},
     {"title": "City life", "subtitle": "Comparatives and superlatives",
      "steps": [
        speak("Города", ["Which city would you like to live in? Why?", "What is the best thing about your city?", "Is your city better for young people or for families?"]),
        match("Город", [["crowded","многолюдный"],["affordable","доступный по цене"],["neighbourhood","район"],["commute","дорога на работу"],["traffic jam","пробка"],["nightlife","ночная жизнь"]]),
        choose("Сравниваем", [
          ("London is ___ than Almaty.", ["more big","bigger","biggest"], 1),
          ("This is the ___ café in town.", ["best","better","goodest"], 0),
          ("Rent here is ___ than in the centre.", ["more cheap","cheaper","cheapest"], 1),
          ("It's the ___ expensive city in Europe.", ["more","most","much"], 1),
          ("My commute is ___ than yours.", ["longer","more long","the longest"], 0)],
          rule="Короткие прилагательные: -er / the -est (cheaper, the cheapest). Длинные: more / the most (more expensive). Исключения: good → better → the best, bad → worse → the worst."),
        gap("Впишите форму прилагательного", [
          ("Summer here is", "hot", "than in Moscow.", ["hotter"]),
          ("It was the", "bad", "traffic jam of my life.", ["worst"]),
          ("This area is", "quiet", "than the centre.", ["quieter"]),
          ("It's the", "beautiful", "park in the city.", ["most beautiful"])]),
        tf("Two cities", "Dana moved from Almaty to London last year. London is more expensive, and her rent is twice as high as before. Her commute is longer too: she spends an hour on the Tube every day. But she says the nightlife is the best she has ever seen, and she loves the parks.", [
          ("Dana's rent is higher in London.", True), ("Her commute is shorter now.", False), ("She doesn't like the parks.", False), ("She enjoys London's nightlife.", True)]),
      ],
      "homework": [
        choose("Выберите форму", [
          ("Tokyo is the ___ city in the world.", ["biggest","bigger","most big"], 0),
          ("Taxis are ___ than buses.", ["more fast","faster","fastest"], 1),
          ("This is the ___ restaurant I know.", ["worse","worst","baddest"], 1)], title="Задание 1"),
        order("Соберите предложение", [("is | than | Paris | London | more | expensive", "London is more expensive than Paris")], title="Задание 2"),
      ],
      "words": words([("crowded","многолюдный","The metro is crowded in the morning."),("affordable","доступный по цене","We need an affordable flat."),("commute","дорога на работу","My commute takes 40 minutes."),("neighbourhood","район","It's a quiet neighbourhood.")])},
   ]},
   {"title": "Travel", "lessons": [
     {"title": "Have you ever...?", "subtitle": "Present Perfect: experience",
      "steps": [
        theory("Present Perfect за 2 минуты", ["have/has + третья форма глагола: I have been, she has seen.", "Используем для опыта и результата без точного времени: Have you ever been to Japan? I've already packed.", "Если время названо (yesterday, last year, in 2019) — только Past Simple: I went to Japan in 2019."]),
        speak("Путешествия", ["What is the most interesting place you have ever visited?", "Do you prefer travelling by plane or by train?", "Where would you like to go next year?"]),
        match("Слова для путешествий", [["luggage","багаж"],["boarding pass","посадочный талон"],["delay","задержка"],["destination","пункт назначения"],["to check in","зарегистрироваться"],["round trip","туда и обратно"]]),
        choose("Present Perfect или Past Simple?", [
          ("I ___ to London three times.", ["went","have been","am going"], 1),
          ("We ___ to Paris last summer.", ["have flown","flew","fly"], 1),
          ("___ you ever ___ sushi?", ["Did / try","Have / tried","Do / try"], 1),
          ("She ___ her passport yet.", ["hasn't found","didn't find","doesn't find"], 0),
          ("They ___ in Almaty in 2019.", ["have lived","lived","has lived"], 1)],
          rule="Present Perfect — опыт или результат без точного времени: ever, never, already, yet, just. Past Simple — когда названо время: yesterday, last year, in 2019."),
        gap("Поставьте глагол в нужную форму", [
          ("I", "never / be", "to Japan.", ["have never been","'ve never been"]),
          ("He", "lose", "his luggage yesterday.", ["lost"]),
          ("We", "just / book", "the tickets!", ["have just booked","'ve just booked"]),
          ("When", "you / arrive", "?", ["did you arrive"])]),
        order("Соберите предложение", [
          ("ever | Have | you | been | to | Japan?", "Have you ever been to Japan?"),
          ("already | has | She | checked | in.", "She has already checked in."),
          ("haven't | We | our | yet. | packed | bags", "We haven't packed our bags yet.")]),
        tf("A trip that went wrong", "Last month Mark flew to Rome for a business meeting. His flight was delayed for five hours, and when he finally arrived, the airline had lost his luggage. Mark has travelled a lot, but this has never happened to him before. He has already written a complaint, but he hasn't received an answer yet.", [
          ("Mark went to Rome on holiday.", False), ("His flight was late.", True), ("Mark has lost his luggage many times before.", False), ("The airline has answered his complaint.", False)]),
      ],
      "homework": [
        choose("Ever, never, already, yet, just", [
          ("Have you ___ been to Turkey?", ["ever","yet","already"], 0),
          ("I haven't finished my homework ___.", ["already","yet","just"], 1),
          ("She has ___ left — you missed her by a minute!", ["just","yet","ever"], 0),
          ("We have ___ seen this film.", ["yet","ever","already"], 2)], title="Задание 1"),
        gap("Present Perfect или Past Simple", [
          ("My sister", "visit", "Spain twice.", ["has visited","'s visited"]),
          ("I", "see", "that film last week.", ["saw"]),
          ("", "you / pack", "your suitcase yet?", ["have you packed"])], title="Задание 2"),
        order("Соберите предложение", [("been | I | never | have | abroad.", "I have never been abroad."), ("the | Did | you | plane? | miss", "Did you miss the plane?")], title="Задание 3"),
        record("Расскажите о путешествии", ["Tell me about the most interesting place you have ever visited. When did you go there? What did you do? (about 1 minute)"], title="Задание 4"),
      ],
      "words": words([("luggage","багаж","My luggage was too heavy."),("boarding pass","посадочный талон","Please show your boarding pass."),("delay","задержка","There was a two-hour delay."),("destination","пункт назначения","What's your final destination?"),("to check in","зарегистрироваться","We checked in online.")])},
     {"title": "At the hotel", "subtitle": "Polite requests and complaints",
      "steps": [
        speak("Отели", ["What makes a hotel good for you?", "Have you ever had a problem in a hotel?", "Do you prefer hotels or apartments?"]),
        match("В отеле", [["reservation","бронь"],["to complain","жаловаться"],["available","свободный, доступный"],["refund","возврат денег"],["single room","одноместный номер"],["front desk","стойка регистрации"]]),
        choose("Вежливые просьбы", [
          ("___ you help me with my bags, please?", ["Could","Should","Must"], 0),
          ("Would you mind ___ the window?", ["open","opening","to open"], 1),
          ("I'd like ___ a room for two nights.", ["book","booking","to book"], 2),
          ("Is it possible ___ breakfast in the room?", ["have","to have","having"], 1)],
          rule="Could you...? / Would you mind + -ing? / I'd like to... / Is it possible to...? — так просьба звучит вежливо, а не как приказ."),
        gap("Сделайте просьбу вежливой", [
          ("", "you / call", "me a taxi, please?", ["could you call","would you call","can you call"]),
          ("Would you mind", "change", "my room?", ["changing"]),
          ("I'd like", "speak", "to the manager.", ["to speak"])]),
        order("Соберите жалобу", [("isn't | The | working | air | conditioning", "The air conditioning isn't working"), ("a | I'd | refund | like", "I'd like a refund")]),
      ],
      "homework": [
        choose("Выберите вежливый вариант", [
          ("___ I have the bill, please?", ["Could","Must","Should"], 0),
          ("Would you mind ___ again?", ["repeat","repeating","to repeat"], 1)], title="Задание 1"),
        gap("Впишите форму", [("I'd like", "check", "out, please.", ["to check"]), ("Is it possible", "get", "a late checkout?", ["to get"])], title="Задание 2"),
      ],
      "words": words([("reservation","бронь","I have a reservation for two nights."),("to complain","жаловаться","I want to complain about the noise."),("refund","возврат денег","Can I get a refund?"),("front desk","стойка регистрации","Ask at the front desk.")])},
   ]},
  ]},
 {"slug": "teens-a2", "title": "English for Teens · Pre-Intermediate", "track": "teen", "level": "A2",
  "description": "Английский для подростков 13–17 лет: темы, которые им интересны, и много разговорной практики.",
  "units": [
   {"title": "My world", "lessons": [
     {"title": "Free time", "subtitle": "Like / love / hate + -ing",
      "steps": [
        speak("Свободное время", ["What do you do after school?", "What's your favourite game or series?", "What do you hate doing at the weekend?"]),
        match("Хобби", [["to hang out","тусоваться"],["board game","настольная игра"],["skateboarding","катание на скейте"],["to be into","увлекаться"],["boring","скучный"],["awesome","потрясающий"]]),
        choose("Like + -ing", [
          ("I love ___ video games.", ["play","playing","plays"], 1),
          ("She hates ___ up early.", ["getting","get","gets"], 0),
          ("Are you into ___ ?", ["draw","drawing","draws"], 1),
          ("We don't mind ___ .", ["walk","walking","walks"], 1)],
          rule="После like, love, hate, enjoy, don't mind, be into ставим глагол с -ing: I love playing."),
        gap("Глагол с -ing", [("I enjoy", "swim", "in summer.", ["swimming"]), ("He's into", "dance", ".", ["dancing"]), ("They hate", "do", "homework.", ["doing"])]),
        order("Соберите вопрос", [("you | What | doing? | enjoy | do", "What do you enjoy doing?")]),
      ],
      "homework": [
        choose("Выберите форму", [("I love ___ to music.", ["listen","listening","listens"], 1), ("She enjoys ___ .", ["cook","cooking","cooks"], 1)], title="Задание 1"),
        gap("Впишите", [("We don't mind", "wait", ".", ["waiting"])], title="Задание 2"),
      ],
      "words": words([("to hang out","тусоваться","We hang out at the mall."),("to be into","увлекаться","I'm into anime."),("awesome","потрясающий","That game is awesome!")])},
     {"title": "School life", "subtitle": "Have to / don't have to",
      "steps": [
        speak("Школа", ["What's your favourite subject?", "What rules does your school have?", "What would you change about school?"]),
        match("Школа", [["subject","предмет"],["timetable","расписание"],["uniform","форма"],["break","перемена"],["to fail","провалить"],["to pass","сдать"]]),
        choose("Have to", [
          ("We ___ wear a uniform.", ["have to","has to","having to"], 0),
          ("He ___ go to school on Sunday.", ["doesn't have to","don't have to","not have to"], 0),
          ("___ you have to do homework every day?", ["Do","Does","Are"], 0)],
          rule="have to — нужно (правило), don't have to — не обязательно. He/she/it: has to, doesn't have to."),
        gap("Have to", [("She", "have to", "study for the test.", ["has to"]), ("We", "not / have to", "come early.", ["don't have to","do not have to"])]),
      ],
      "homework": [choose("Выберите", [("I ___ get up at 7.", ["have to","has to","haves to"], 0), ("You ___ bring lunch. There's a canteen.", ["don't have to","doesn't have to","haven't to"], 0)], title="Задание 1")],
      "words": words([("subject","предмет","Maths is my favourite subject."),("timetable","расписание","Check the timetable."),("to pass","сдать","I passed the test!")])},
   ]},
  ]},
 {"slug": "ielts-prep", "title": "IELTS Preparation", "track": "ielts", "level": "B2",
  "description": "Подготовка к IELTS Academic и General: все четыре части экзамена и пробные тесты.",
  "units": [
   {"title": "Speaking", "lessons": [
     {"title": "Speaking Part 1", "subtitle": "Extending your answers",
      "steps": [
        speak("Part 1: тренировка", ["Do you work or are you a student?", "What do you like about your hometown?", "How often do you use public transport?", "Do you prefer reading books or watching films?"], task="Отвечайте 2–3 предложениями: ответ + причина + пример."),
        match("Связки для развёрнутого ответа", [["to be honest","честно говоря"],["mainly because","в основном потому что"],["for instance","например"],["on the other hand","с другой стороны"],["these days","в наши дни"],["I'd say","я бы сказал"]]),
        choose("Какой ответ лучше для Part 1?", [
          ("Do you like cooking?", ["Yes.","Yes, I do, mainly because it helps me relax after work.","Cooking is an activity."], 1),
          ("Where do you live?", ["In a flat in Almaty, which is the biggest city in Kazakhstan.","Almaty.","I live."], 0)], title="Strategy"),
        gap("Дополните ответ", [("I'd say I'm a morning person,", "main / because", "I focus better early.", ["mainly because"]), ("", "To be honest", ", I rarely watch TV.", ["to be honest"])]),
      ],
      "homework": [choose("Выберите лучшую связку", [("I enjoy sport, ___ football.", ["for instance","however","although"], 0), ("___, I don't read much these days.", ["To be honest","For example","Because"], 0)], title="Задание 1")],
      "words": words([("to be honest","честно говоря","To be honest, I'm not a big fan of sport."),("mainly because","в основном потому что","I live here mainly because of my job.")])},
     {"title": "Writing Task 2", "subtitle": "Opinion essay structure",
      "steps": [
        speak("Обсуждаем тему", ["Should university education be free?", "Who should pay for it: students or the state?"], task="Сформулируйте позицию и два аргумента."),
        choose("Структура эссе", [
          ("What goes in the introduction?", ["Paraphrase of the task + your opinion","Three examples","A summary of the essay"], 0),
          ("How many body paragraphs are usually enough?", ["One","Two","Five"], 1),
          ("What should the conclusion do?", ["Add a new idea","Restate your opinion","Ask a question"], 1)], title="Structure"),
        match("Академические связки", [["furthermore","более того"],["however","однако"],["consequently","следовательно"],["in conclusion","в заключение"],["whereas","тогда как"],["it is widely believed","широко распространено мнение"]]),
        order("Соберите вступление", [("believe | that | Some | people | education | should | be | free", "Some people believe that education should be free")]),
      ],
      "homework": [choose("Выберите связку", [("Education is expensive. ___, many students take loans.", ["Consequently","Whereas","In conclusion"], 0)], title="Задание 1")],
      "words": words([("furthermore","более того","Furthermore, it reduces inequality."),("consequently","следовательно","Consequently, fewer people can study.")])},
   ]},
  ]},
 {"slug": "sat-rw", "title": "SAT Reading & Writing", "track": "sat", "level": "B2",
  "description": "Digital SAT Reading and Writing: лексика в контексте, структура текста, грамматика Standard English.",
  "units": [
   {"title": "Craft and structure", "lessons": [
     {"title": "Words in context", "subtitle": "Choosing the precise word",
      "steps": [
        speak("Разогрев", ["Which subject is easiest for you in English?", "Why do you want to study in the US?"]),
        match("Академическая лексика", [["to undermine","подрывать"],["robust","надёжный, устойчивый"],["to corroborate","подтверждать"],["ambiguous","неоднозначный"],["to mitigate","смягчать"],["prevalent","распространённый"]]),
        choose("Words in context", [
          ("The new data ___ the earlier hypothesis, confirming its main claim.", ["undermined","corroborated","ignored"], 1),
          ("The results were ___: experts could read them in two different ways.", ["ambiguous","robust","prevalent"], 0),
          ("Planting trees can ___ the effects of urban heat.", ["mitigate","corroborate","undermine"], 0)], title="Practice"),
        tf("Coral reefs", "Although coral reefs cover less than one percent of the ocean floor, they support about a quarter of all marine species. Rising water temperatures, however, have made bleaching events more prevalent, and scientists warn that without action many reefs may not recover.", [
          ("Reefs cover a large part of the ocean floor.", False), ("Many marine species depend on reefs.", True), ("Bleaching has become less common.", False)]),
      ],
      "homework": [choose("Words in context", [("The author's tone is ___, mixing praise with doubt.", ["ambivalent","robust","prevalent"], 0)], title="Задание 1")],
      "words": words([("to corroborate","подтверждать","The evidence corroborates her theory."),("prevalent","распространённый","The disease is prevalent in tropical areas."),("to mitigate","смягчать","We need to mitigate the risks.")])},
     {"title": "Standard English", "subtitle": "Subject-verb agreement",
      "steps": [
        choose("Согласование подлежащего и сказуемого", [
          ("The list of items ___ on the desk.", ["is","are","were"], 0),
          ("Neither the students nor the teacher ___ ready.", ["was","were","are"], 0),
          ("The team of scientists ___ published its results.", ["has","have","are"], 0)],
          rule="Сказуемое согласуется с главным словом подлежащего, а не с ближайшим существительным: The list of items IS."),
        gap("Впишите форму", [("Each of the essays", "be", "graded twice.", ["is"]), ("The results of the study", "be", "surprising.", ["were","are"])]),
      ],
      "homework": [choose("Выберите", [("A number of students ___ absent.", ["were","was","is"], 0)], title="Задание 1")],
      "words": words([("subject-verb agreement","согласование подлежащего и сказуемого","Check subject-verb agreement in every sentence.")])},
   ]},
  ]},
]


PROFILE_COURSES = [
 {"slug": "profile-music", "title": "English through Music", "track": "adult", "level": "B1", "kind": "profile", "min_level": "B1",
  "description": "Английский через музыку: тексты песен, интервью музыкантов, разговор о звуке и вкусе.",
  "units": [{"title": "Sound and stories", "lessons": [
    {"title": "Talking about music", "subtitle": "Describing genres, moods and sound",
     "steps": [
       theory("Как говорить о музыке", ["Чтобы описать музыку, используйте прилагательные настроения: upbeat (бодрая), mellow (мягкая), haunting (завораживающая), catchy (прилипчивая).", "Конструкция «It sounds + прилагательное»: It sounds a bit melancholic. Для сравнения: It reminds me of early Radiohead."]),
       speak("Ваша музыка", ["What was the last song you played on repeat?", "Which album would you take to a desert island?", "Do you prefer live concerts or studio recordings?"]),
       match("Слова о музыке", [["catchy","прилипчивый"],["upbeat","бодрый"],["lyrics","текст песни"],["tune","мелодия"],["to release","выпустить"],["live performance","живое выступление"]]),
       choose("It sounds... / It reminds me of...", [
         ("This song ___ really sad.", ["sounds","is sounding","sound"], 0),
         ("It ___ me of my childhood.", ["remembers","reminds","remains"], 1),
         ("The band ___ a new album last month.", ["released","has released","release"], 0)], title="Grammar"),
     ],
     "homework": [record("Расскажите о любимой песне", ["Describe your favourite song: what it sounds like, what it reminds you of and why you love it (1 minute)."], title="Задание 1")],
     "words": words([("catchy","прилипчивый","The chorus is so catchy!"),("lyrics","текст песни","I love the lyrics of this song."),("upbeat","бодрый","It's an upbeat summer track.")])},
  ]}]},
 {"slug": "profile-philosophy", "title": "English for Philosophy", "track": "adult", "level": "B1", "kind": "profile", "min_level": "B1",
  "description": "Аргументы, мысленные эксперименты и большие вопросы — учимся рассуждать по-английски.",
  "units": [{"title": "Big questions", "lessons": [
    {"title": "Thought experiments", "subtitle": "Second conditional for hypotheses",
     "steps": [
       theory("Второе условное", ["If + Past Simple, would + глагол — для гипотез и мысленных экспериментов: If you could live forever, would you want to?", "Для аргументов: I would argue that... / On the one hand... on the other hand..."]),
       speak("Мысленный эксперимент", ["If you could know the truth about one question, what would you ask?", "Would you enter a machine that gives you perfect happiness forever? Why or why not?"]),
       choose("Second conditional", [
         ("If I ___ the answer, I would tell you.", ["know","knew","known"], 1),
         ("What would you do if you ___ invisible?", ["are","were","will be"], 1),
         ("If everyone told the truth, the world ___ different.", ["would be","will be","is"], 0)], title="Grammar"),
       match("Слова для рассуждений", [["argument","аргумент"],["assumption","допущение"],["to claim","утверждать"],["evidence","доказательство"],["therefore","следовательно"],["consciousness","сознание"]]),
     ],
     "homework": [write("Мысленный эксперимент", "If you could live forever, would you want to? Give two arguments for your position (80–120 words).", 80, title="Задание 1")],
     "words": words([("assumption","допущение","That's a hidden assumption."),("to claim","утверждать","She claims that free will is an illusion."),("therefore","следовательно","Therefore, we must doubt everything.")])},
  ]}]},
 {"slug": "profile-business", "title": "Business English", "track": "adult", "level": "B1", "kind": "profile", "min_level": "B1",
  "description": "Переговоры, встречи, презентации и деловая переписка.",
  "units": [{"title": "At work", "lessons": [
    {"title": "Meetings", "subtitle": "Agreeing, disagreeing, interrupting politely",
     "steps": [
       theory("Фразы для встреч", ["Согласие: I couldn't agree more. / That's a good point.", "Мягкое несогласие: I see what you mean, but... / I'm not sure that's the best option.", "Вежливо перебить: Sorry to interrupt, but... / Can I just add something?"]),
       speak("Ваша работа", ["How many meetings do you have a week?", "What makes a meeting productive?"]),
       match("Деловая лексика", [["agenda","повестка"],["deadline","срок"],["to follow up","вернуться к вопросу"],["stakeholder","заинтересованная сторона"],["to postpone","перенести"],["action points","задачи по итогам"]]),
       choose("Вежливые фразы", [
         ("___ to interrupt, but can I add something?", ["Sorry","Excuse","Pardon"], 0),
         ("I see what you mean, ___ I think we need more data.", ["and","but","so"], 1),
         ("Let's ___ this until next week.", ["postpone","delay off","put"], 0)], title="Practice"),
     ],
     "homework": [write("Письмо после встречи", "Write a short follow-up email after a meeting: thank the participants, list 3 action points and the next deadline (80–120 words).", 80, title="Задание 1")],
     "words": words([("agenda","повестка","Let's go through the agenda."),("action points","задачи по итогам","Here are the action points from today."),("to follow up","вернуться к вопросу","I'll follow up next week.")])},
  ]}]},
]
COURSES += PROFILE_COURSES

PACKAGES = [("Старт", 8, 14400, None, 1), ("Оптимальный", 16, 27200, "Популярный", 2), ("Интенсив", 32, 51200, "Выгоднее всего", 3)]

def q(v):  # SQL-литерал
    if v is None: return "null"
    if isinstance(v, (dict, list)): return "'" + json.dumps(v, ensure_ascii=False).replace("'", "''") + "'::jsonb"
    if isinstance(v, bool): return "true" if v else "false"
    if isinstance(v, int): return str(v)
    return "'" + str(v).replace("'", "''") + "'"

out = ["-- Сгенерировано build_seed.py — курсы, уроки и пакеты TIS", "begin;"]
for ci, c in enumerate(COURSES):
    out.append(f"insert into courses (slug,title,track,level,description,sort,kind,min_level) values ({q(c['slug'])},{q(c['title'])},{q(c['track'])},{q(c['level'])},{q(c['description'])},{ci},{q(c.get('kind','main'))},{q(c.get('min_level'))}) on conflict (slug) do update set title=excluded.title, description=excluded.description, kind=excluded.kind, min_level=excluded.min_level;")
    seq = 0
    for ui, u in enumerate(c["units"], 1):
        out.append(f"insert into units (course_id, idx, title) select id, {ui}, {q(u['title'])} from courses where slug={q(c['slug'])} on conflict (course_id, idx) do update set title=excluded.title;")
        for li, l in enumerate(u["lessons"], 1):
            seq += 1
            out.append(
                "insert into lesson_content (unit_id, idx, seq, title, subtitle, steps, homework, words) "
                f"select u.id, {li}, {seq}, {q(l['title'])}, {q(l['subtitle'])}, {q(l['steps'])}, {q(l['homework'])}, {q(l['words'])} "
                f"from units u join courses c on c.id=u.course_id where c.slug={q(c['slug'])} and u.idx={ui} "
                "on conflict (unit_id, idx) do update set title=excluded.title, subtitle=excluded.subtitle, steps=excluded.steps, homework=excluded.homework, words=excluded.words, seq=excluded.seq;")
out.append("delete from packages where id not in (select package_id from orders where package_id is not null);")
for t, n, p, b, s in PACKAGES:
    out.append(f"insert into packages (title, lessons, price, currency, badge, sort) select {q(t)},{n},{p},'RUB',{q(b)},{s} where not exists (select 1 from packages where title={q(t)});")
out.append("commit;")
path = pathlib.Path(__file__).resolve().parent.parent / "seed.sql"
path.write_text("\n".join(out) + "\n", encoding="utf-8")
print("seed.sql:", sum(len(u['lessons']) for c in COURSES for u in c['units']), "уроков")
