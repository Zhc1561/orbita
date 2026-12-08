const ENDPOINT = 'https://api.spaceflightnewsapi.net/v4/articles/?limit=40';
const VOTES_KEY = 'daybook.news.votes.v1';
export const topics = ['Наука', 'Космос', 'Технологии'];
const views = new WeakMap();
const signed = value => value > 0 ? '+' + value : String(value);
const dateLabel = value => new Date(value).toLocaleDateString('ru-RU', {day:'numeric', month:'short', year:'numeric'});

function classify(title) {
  if (/telescope|apod|galaxy|nebula|black hole|flood|stellar|solar storm|science|heliophysics|thermosphere|planet/i.test(title)) return 'Наука';
  if (/rocket|satellite|spacex|engine|booster|launch|technology|camera|new glenn|arianegroup|ship \d/i.test(title)) return 'Технологии';
  return 'Космос';
}
function normalize(results) {
  if (!Array.isArray(results)) throw Error('Некорректный формат ответа');
  const unique = new Map();
  for (const article of results) {
    if (!Number.isSafeInteger(article?.id) || typeof article.title !== 'string' || !article.title.trim() ||
        typeof article.news_site !== 'string' || !article.news_site.trim() ||
        typeof article.url !== 'string' || !/^https:\/\//i.test(article.url) || !Number.isFinite(Date.parse(article.published_at))) continue;
    if (!unique.has(article.url)) unique.set(article.url, {...article, topic:classify(article.title)});
  }
  return [...unique.values()];
}
function readVotes() {
  try {
    const saved = JSON.parse(localStorage.getItem(VOTES_KEY) || '{}');
    return Object.fromEntries(Object.entries(saved).filter(([id,v]) =>
      /^\d+$/.test(id) && topics.includes(v?.topic) && [1,-1].includes(v.value)));
  } catch { return {}; }
}
function node(tag, value, className) {
  const item = document.createElement(tag);
  if (value) item.textContent = value;
  if (className) item.className = className;
  return item;
}
function button(label, action) {
  const b = node('button', label);
  b.type = 'button';
  b.addEventListener('click', action);
  return b;
}
function weightsFor(votes) {
  const totals = Object.fromEntries(topics.map(topic => [topic, 0]));
  for (const vote of Object.values(votes)) totals[vote.topic] += 2 * vote.value;
  for (const topic of topics) totals[topic] = Math.max(-6, Math.min(6, totals[topic]));
  return totals;
}
function save(state) {
  try { localStorage.setItem(VOTES_KEY, JSON.stringify(state.votes)); }
  catch { state.warning = 'Браузер запретил сохранение оценок. Они действуют до закрытия страницы.'; }
}
function render(host, state) {
  const hadDetails = host.querySelector('details')?.open;
  const panel = node('div', '', 'news-panel');
  const header = node('div','','news-heading');
  header.append(node('h2','Лента новостей'), button('Обновить', () => load(host, state)));
  header.lastChild.disabled = state.loading;
  panel.append(header);
  const status = node('p', state.message, 'news-status');
  status.setAttribute('role','status');
  panel.append(status);
  if (state.warning) panel.append(node('p',state.warning,'news-status'));
  const weights = weightsFor(state.votes);
  const profile = topic => state.interests.includes(topic) ? 3 : 0;
  const score = topic => weights[topic] + profile(topic);
  const ranked = [...state.items].sort((a,b) => score(b.topic) - score(a.topic) ||
    Date.parse(b.published_at) - Date.parse(a.published_at) || b.id - a.id);
  if (!ranked.length && !state.loading) panel.append(node('p','Пока нет публикаций. Попробуйте обновить ленту.'));
  for (const article of ranked.slice(0, state.limit)) {
    const row = node('article','','news-story');
    const meta = node('div','','news-meta');
    meta.append(node('span',article.topic,'news-topic'),node('span',article.news_site + ' · ' + dateLabel(article.published_at)));
    const link = node('a',article.title,'news-link');
    link.href = article.url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    const reason = node('p','Итого ' + signed(score(article.topic)) + ' · интересы ' + signed(profile(article.topic)) + ' · оценки темы ' + signed(weights[article.topic]),'news-reason');
    const actions = node('div','','news-actions');
    for (const [label, value] of [['Интересно',1],['Не интересно',-1]]) {
      const active = state.votes[article.id]?.value === value;
      const b = button(label, () => {
        if (active) delete state.votes[article.id];
        else state.votes[article.id] = {topic:article.topic, value};
        state.message = active ? 'Оценка снята. Подборка пересчитана.' : 'Оценка учтена. Подборка пересчитана.';
        state.message += ' ' + state.source;
        save(state);
        render(host,state);
        const focusButton = host.querySelector('[data-vote="' + article.id + '-' + value + '"]') || host.querySelector('.news-heading button');
        focusButton.focus({preventScroll:true});
      });
      b.dataset.vote = article.id + '-' + value;
      b.setAttribute('aria-pressed',String(active));
      actions.append(b);
    }
    row.append(meta, link, reason, actions);
    panel.append(row);
  }
  if (ranked.length > state.limit) panel.append(button('Показать ещё', () => { state.limit += 3; render(host,state); }));
  const detail = node('details','','news-settings');
  detail.open = !!hadDetails;
  detail.append(node('summary','Как устроена подборка'),node('p','Выбранный интерес даёт теме 3 балла. Каждая оценка добавляет или вычитает 2, суммарный вес оценок ограничен диапазоном от −6 до +6. При равном счёте выше свежие публикации.'));
  for (const topic of topics) {
    const votes = Object.values(state.votes).filter(v => v.topic === topic);
    detail.append(node('p',topic + ' · интересно ' + votes.filter(v=>v.value===1).length + ' · не интересно ' + votes.filter(v=>v.value===-1).length + ' · вес оценок ' + signed(weights[topic])));
  }
  const reset = button('Сбросить оценки', () => {
    state.votes = {};
    save(state);
    state.message = 'Оценки сброшены. ' + state.source;
    render(host,state);
    host.querySelector('summary').focus();
  });
  reset.disabled = !Object.keys(state.votes).length;
  detail.append(reset);
  panel.append(detail);
  host.replaceChildren(panel);
}
async function load(host,state) {
  if (state.loading) return;
  state.loading = true;
  state.message = 'Загружаем публикации…';
  render(host,state);
  const controller = new AbortController();
  const timer = setTimeout(()=>controller.abort(), 6500);
  try {
    const response = await fetch(ENDPOINT,{signal:controller.signal});
    if (!response.ok) throw Error('HTTP ' + response.status);
    state.items = normalize((await response.json()).results);
    state.source = 'Spaceflight News API · обновлено в ' + new Date().toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'});
  } catch {
    if (state.items.length) state.source = 'Источник недоступен. Сохранена открытая подборка. ' + (state.archive || '');
    else {
      try {
        const response = await fetch(new URL('./news-archive.json',import.meta.url));
        if (!response.ok) throw Error();
        const data = await response.json();
        state.items = normalize(data.results);
        state.archive = 'Архив от ' + dateLabel(data.retrieved) + '.';
        state.source = 'Источник недоступен. ' + state.archive;
      } catch {
        state.source = 'Источник и локальный архив недоступны.';
      }
    }
  } finally { clearTimeout(timer); }
  state.message = state.source;
  state.loading = false;
  render(host,state);
}
export function mountNews(host, interests = []) {
  let state = views.get(host);
  if (!state) {
    state = {interests, items:[], votes:readVotes(), limit:3, loading:false, source:'', message:'', warning:''};
    views.set(host,state);
    load(host,state);
  } else {
    state.interests = interests;
    render(host,state);
  }
}
