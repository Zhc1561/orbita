const PREFIX = 'daybook.day.v1.';
const weekdays = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
const fmt = (date, options) => date.toLocaleDateString('ru-RU', options);
const keyOf = date => [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');
const parseDay = key => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) return null;
  const [year, month, day] = key.split('-').map(Number);
  const date = new Date(year, month - 1, day, 12);
  return keyOf(date) === key ? date : null;
};
const dateName = date => fmt(date, {day: 'numeric', month: 'long'});
const esc = value => String(value).replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[ch]);
const starter = [{id:'walk', name:'Прогулка на воздухе'}, {id:'read', name:'Почитать 15 минут'}];
const affirmations = [
  'Сегодня я оставлю время для того, что мне любопытно.',
  'Я могу начать с одного небольшого шага.',
  'У меня есть право двигаться в своём темпе.',
  'Сегодня я замечу одну хорошую мелочь.',
  'Я могу попробовать ещё раз, даже если вчера не получилось.',
  'Я могу попросить о помощи, когда она нужна.',
  'Я ценю время, которое уделяю себе.'
];
const horoscopes = [
  'Звёзды предлагают сменить привычный маршрут и присмотреться к деталям.',
  'День располагает к неспешной беседе за чашкой любимого напитка.',
  'Возможно, сегодня найдётся повод достать давно отложенную книгу.',
  'Пусть у маленькой идеи появится место в вашем блокноте.',
  'Сегодня особенно кстати окажется короткая пауза между делами.',
  'Дайте любопытству выбрать музыку для вечерней прогулки.',
  'Загляните в старые фотографии — одна из них может подарить улыбку.'
];
const cards = [
  ['Звезда','Найдите повод для надежды в чём-то маленьком.'],
  ['Солнце','Поделитесь с кем-нибудь сегодняшней радостью.'],
  ['Маг','Какой из ваших навыков хочется применить сегодня?'],
  ['Мир','Оглянитесь на дело, которое удалось завершить.'],
  ['Сила','Вспомните, когда терпение помогло вам больше, чем спешка.'],
  ['Отшельник','Оставьте минуту для тишины.'],
  ['Шут','Попробуйте взглянуть на привычное с любопытством новичка.']
];
function hash(text) {
  let n = 0;
  for (const c of text) n = (Math.imul(n, 31) + c.codePointAt(0)) >>> 0;
  return n;
}
export function mountDay(calendarEl, habitsEl, funEl, getSign, onDateChange) {
  let storageProblem = false;
  function read(key, fallback) {
    try { return JSON.parse(localStorage.getItem(PREFIX + key)) ?? fallback; }
    catch { storageProblem = true; return fallback; }
  }
  function save(key, value) {
    try { localStorage.setItem(PREFIX + key, JSON.stringify(value)); return true; }
    catch { storageProblem = true; return false; }
  }
  const today = () => parseDay(keyOf(new Date()));
  let date = parseDay(read('selected', '')) || today();
  let view = new Date(date.getFullYear(), date.getMonth(), 1, 12);
  let showHoroscope = false, historyOpen = false;
  const savedHabits = () => read('habits', starter);
  const records = key => read('checks.' + key, []);
  const focus = (el, selector) => el.querySelector(selector)?.focus({preventScroll:true});
  function calendar() {
    const year = view.getFullYear(), month = view.getMonth();
    const offset = (view.getDay() + 6) % 7;
    const count = new Date(year, month + 1, 0).getDate();
    let cells = '';
    for (let i = 0; i < Math.ceil((offset + count) / 7) * 7; i++) {
      const current = new Date(year, month, i - offset + 1, 12), key = keyOf(current);
      const classes = [current.getMonth() !== month ? 'db-muted' : '', records(key).length ? 'db-mark' : ''].join(' ');
      cells += '<button type="button" class="'+classes+'" data-date="'+key+'" aria-pressed="'+(key === keyOf(date))+'" '+(key === keyOf(today()) ? 'aria-current="date" ' : '')+'aria-label="'+fmt(current,{dateStyle:'full'})+'">'+current.getDate()+'</button>';
    }
    calendarEl.innerHTML = '<div class="db-scope"><div class="db-title"><h2>Календарь</h2><button class="db-text" data-act="today">Сегодня</button></div><div class="db-month"><strong>'+fmt(view,{month:'long',year:'numeric'}).replace(/\s*г\.$/,'')+'</strong><div><button data-act="prev" aria-label="Предыдущий месяц">‹</button><button data-act="next" aria-label="Следующий месяц">›</button></div></div><div class="db-grid">'+weekdays.map(d=>'<span>'+d+'</span>').join('')+cells+'</div></div>';
  }
  function habits() {
    const list = savedHabits(), key = keyOf(date), done = records(key);
    const count = list.filter(h=>done.includes(h.id)).length;
    const rows = list.map(h => '<label class="db-habit"><input type="checkbox" data-id="'+esc(h.id)+'" '+(done.includes(h.id)?'checked':'')+'><span>'+esc(h.name)+'</span></label>').join('');
    let history = '';
    if (historyOpen) {
      const dates = Object.keys(localStorage).filter(k=>k.startsWith(PREFIX+'checks.')).map(k=>k.slice((PREFIX+'checks.').length)).filter(k=>parseDay(k) && records(k).length).sort().reverse();
      history = '<div class="db-history">'+(dates.map(k=>'<div><button class="db-text" data-history="'+k+'">'+fmt(parseDay(k),{dateStyle:'long'})+'</button><span>'+list.filter(h=>records(k).includes(h.id)).map(h=>esc(h.name)).join(', ')+'</span></div>').join('') || '<p>Здесь появятся дни, когда вы отметите привычку.</p>')+'</div>';
    }
    habitsEl.innerHTML = '<div class="db-scope"><div class="db-title"><h2>Привычки</h2><span class="db-count">'+count+' / '+list.length+'</span></div><p class="db-meta">Выполнено за '+dateName(date)+'</p><div class="db-progress"><i style="width:'+(list.length?count/list.length*100:0)+'%"></i></div>'+rows+'<form class="db-form"><label class="db-sr" for="db-habit-name">Название новой привычки</label><input id="db-habit-name" maxlength="80" placeholder="Новая привычка" required><button aria-label="Добавить привычку">+</button></form><p class="db-message" aria-live="polite"></p><button class="db-text" data-act="history" aria-expanded="'+historyOpen+'">'+(historyOpen?'Свернуть историю':'История выполнения')+'</button>'+history+(storageProblem?'<p role="alert">Браузер блокирует сохранение. Проверьте доступ к локальному хранилищу.</p>':'')+'</div>';
  }
  function fun() {
    const key = keyOf(date), sign = getSign() || '';
    const card = read('tarot.'+key,null), die = read('die.'+key,null);
    const dailyText = affirmations[hash(key)%affirmations.length];
    const forecast = sign ? '<b>'+esc(sign)+'.</b> '+horoscopes[hash(key+sign)%horoscopes.length] : 'Укажите дату рождения в профиле, чтобы открыть гороскоп своего знака.';
    funEl.innerHTML = '<div class="db-scope"><div class="db-title"><h2>Ритуалы дня</h2><span class="db-meta">Для развлечения · '+dateName(date)+'</span></div><div class="db-rituals"><article><div class="db-symbol">☀</div><h3>Установка</h3><p>'+dailyText+'</p></article><article><div class="db-symbol">✧</div><h3>Гороскоп</h3><p>'+(showHoroscope?forecast:'Небольшое послание для вашего знака зодиака.')+'</p><button class="db-text" data-act="horoscope" aria-expanded="'+showHoroscope+'">'+(showHoroscope?'Свернуть':'Открыть гороскоп')+'</button></article><article><div class="db-symbol">♢</div><h3>Карта Таро</h3><p>'+(card===null?'Одна случайная карта на выбранный день.':'<b>'+cards[card][0]+'.</b> '+cards[card][1])+'</p><button class="db-text" data-act="tarot" '+(card!==null?'disabled':'')+'>'+(card===null?'Вытянуть карту':'Карта открыта')+'</button></article><article><div class="db-symbol">'+(die ? '⚀⚁⚂⚃⚄⚅'[die-1] : '◇')+'</div><h3>Кубик</h3><p>'+(die?'Выпало <b>'+die+'</b>. Можно бросить снова.':'Шесть граней. Число бросков не ограничено.')+'</p><button class="db-text" data-act="die">'+(die?'Бросить ещё раз':'Бросить кубик')+'</button></article></div></div>';
  }
  function select(next) {
    date = next; view = new Date(date.getFullYear(),date.getMonth(),1,12);
    save('selected',keyOf(date)); showHoroscope = false;
    calendar(); habits(); fun(); onDateChange(new Date(date));
  }
  calendarEl.onclick = e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.date) { select(parseDay(b.dataset.date)); focus(calendarEl,'[aria-pressed="true"]'); }
    else if (b.dataset.act === 'today') { select(today()); focus(calendarEl,'[data-act="today"]'); }
    else { view.setMonth(view.getMonth() + (b.dataset.act === 'prev' ? -1 : 1)); calendar(); focus(calendarEl,'[data-act="'+b.dataset.act+'"]'); }
  };
  habitsEl.onchange = e => {
    if (!e.target.dataset.id) return;
    const id = e.target.dataset.id, key = keyOf(date), checked = new Set(records(key));
    if (e.target.checked) checked.add(id); else checked.delete(id);
    save('checks.'+key,[...checked]); calendar(); habits(); focus(habitsEl,'[data-id="'+id+'"]');
  };
  habitsEl.onsubmit = e => {
    e.preventDefault();
    const input = e.target.querySelector('input'), name = input.value.trim(), list = savedHabits();
    if (!name || list.some(h=>h.name.toLocaleLowerCase('ru')===name.toLocaleLowerCase('ru'))) {
      habitsEl.querySelector('.db-message').textContent = name?'Такая привычка уже есть.':'Введите название привычки.'; input.focus(); return;
    }
    save('habits',[...list,{id:crypto.randomUUID(),name}]); habits();
    if (!storageProblem) habitsEl.querySelector('.db-message').textContent = 'Привычка добавлена.';
    focus(habitsEl,'#db-habit-name');
  };
  habitsEl.onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.act === 'history') { historyOpen=!historyOpen; habits(); focus(habitsEl,'[data-act="history"]'); }
    if (b.dataset.history) { select(parseDay(b.dataset.history)); focus(calendarEl,'[aria-pressed="true"]'); }
  };
  funEl.onclick = e => {
    const act=e.target.closest('button')?.dataset.act, key = keyOf(date);
    if (!act) return;
    if (act==='horoscope') showHoroscope=!showHoroscope;
    if (act==='tarot' && read('tarot.'+key,null)===null) save('tarot.'+key,Math.floor(Math.random()*cards.length));
    if (act==='die') save('die.'+key,1+Math.floor(Math.random()*6));
    fun(); focus(funEl,'[data-act="'+act+'"]');
  };
  calendar(); habits(); fun(); onDateChange(new Date(date));
  return fun;
}
