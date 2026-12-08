import { mountDay } from './day.js';
import { mountNews } from './news.js';
import { drawSky } from './sky.js';
const $ = id => document.getElementById(id);
const topics = ['Наука', 'Космос', 'Технологии'];
const key = 'orbita.profile.v1';
let profile = {};
try { profile = JSON.parse(localStorage.getItem(key)) || {}; } catch {}
const today = new Date();
const localISO = d => [d.getFullYear(), String(d.getMonth()+1).padStart(2,'0'), String(d.getDate()).padStart(2,'0')].join('-');
const maxDate = localISO(today);
const zodiac = ['Козерог','Водолей','Рыбы','Овен','Телец','Близнецы','Рак','Лев','Дева','Весы','Скорпион','Стрелец'];
function details(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value < '0001-01-01' || value > maxDate) return null;
  const d = new Date(value+'T12:00:00');
  if (localISO(d) !== value) return null;
  const month = d.getMonth();
  const birthdayPending = maxDate.slice(5) < value.slice(5);
  return { age: today.getFullYear()-d.getFullYear()-Number(birthdayPending),
    sign: zodiac[(month+Number(d.getDate()>=[20,19,21,20,21,21,23,23,23,23,22,22][month]))%12] };
}
function previewBirth() {
  const d = details($('birth').value);
  $('birth').setCustomValidity(d || !$('birth').value ? '' : 'Введите существующую дату рождения до сегодняшнего дня включительно.');
  $('age').textContent = d ? 'Возраст: '+d.age+' · Знак: '+d.sign : 'Укажите дату рождения до сегодняшнего дня включительно.';
}
$('birth').max=maxDate;
$('birth').addEventListener('input',previewBirth);
for (const topic of topics) {
  const label = document.createElement('label');
  const box = document.createElement('input');
  box.type='checkbox'; box.value=topic; label.append(box,topic); $('options').append(label);
}
$('openProfile').onclick=()=>{
  $('birth').value=profile.birth || '';
  for(const box of $('options').querySelectorAll('input')) box.checked=(profile.interests || []).includes(box.value);
  previewBirth(); $('profile').showModal();
};
$('closeProfile').onclick=()=>$('profile').close();
$('settings').onsubmit=e=>{
  e.preventDefault();
  previewBirth();
  if(!$('settings').reportValidity()) return;
  const next={birth:$('birth').value,interests:[...$('options').querySelectorAll(':checked')].map(b=>b.value)};
  try {localStorage.setItem(key,JSON.stringify(next));} catch { $('age').textContent='Браузер заблокировал сохранение профиля.';return; }
  profile=next;
  $('profile').close(); refreshDay(); mountNews($('news'),profile.interests);
  $('notice').textContent='Профиль сохранён'; setTimeout(()=>{$('notice').textContent='';},2400);
};
drawSky($('sky'));
const refreshDay=mountDay($('calendar'),$('habits'),$('fun'),()=>details(profile.birth)?.sign || '', d=>{
  const pieces = new Intl.DateTimeFormat('ru-RU',{day:'numeric',month:'long'}).formatToParts(d);
  $('folioDay').textContent = String(d.getDate()).padStart(2,'0');
  $('folioMonth').textContent = pieces.find(part=>part.type==='month').value;
  $('folioWeek').textContent = d.toLocaleDateString('ru-RU',{weekday:'long'})+' · '+d.getFullYear();
});
mountNews($('news'),profile.interests || []);


