'use strict';

const weeks = window.trainingWeeks;
const get = id => document.getElementById(id);
const set = (id, content) => { get(id).textContent = content; };
const date = value => new Date(value + 'T12:00:00');
const formatDate = new Intl.DateTimeFormat('en-US', {month:'short', day:'numeric'});
const today = new Date();
const todayKey = [today.getFullYear(), today.getMonth()+1, today.getDate()]
  .map(n => String(n).padStart(2,'0')).join('-');
const race = weeks.at(-1).plan.Sunday;
const daysLeft = Math.max(0, Math.round((Date.parse(race)-Date.parse(todayKey))/86400000));
set('countdown', daysLeft);
set('count-label', daysLeft === 1 ? 'day to race' : daysLeft ? 'days to race' : todayKey === race ? 'race day' : 'days remaining');

function readSetting(key, fallback) {
  try { return JSON.parse(localStorage.getItem('oregon703.' + key)) ?? fallback; }
  catch { return fallback; }
}
function saveSetting(key, value) {
  try { localStorage.setItem('oregon703.' + key, JSON.stringify(value)); }
  catch { /* The schedule still works with storage disabled. */ }
}

let selected = weeks.findIndex(({plan}) => todayKey <= plan.Sunday);
if (selected < 0) selected = weeks.length - 1;
const completed = readSetting('completed', {});
get('ftp').value = readSetting('ftp', '');

function element(tag, value) {
  const node = document.createElement(tag);
  node.textContent = value;
  return node;
}

weeks.forEach(({plan}, i) => {
  const option = element('option', 'Week ' + plan.Week + ' · ' + plan.Phase);
  option.value = i;
  get('week-select').append(option);
});

function distanceEstimate(day, plan) {
  const rideMinutes = Number(plan['Long bike minutes']);
  const runMinutes = Number(plan['Long run minutes']);
  if (day === 'Sat' && rideMinutes > 0) {
    return [16, 18, 20, 21].map(speed =>
      `${(rideMinutes * speed / 60).toFixed(1)} mi at ${speed} mph`
    ).join(' · ');
  }
  if (day === 'Sun' && runMinutes > 0 && !plan['Sunday route miles']) {
    return [['8:45', 525], ['9:15', 555], ['9:45', 585]].map(([pace, seconds]) =>
      `${(runMinutes * 60 / seconds).toFixed(1)} mi at ${pace}/mi`
    ).join(' · ');
  }
  return '';
}

function showSchedule(plan, bike) {
  const week = Number(plan.Week);
  const fridayRun = plan['Friday run main set'];
  const hasFridayRun = fridayRun && fridayRun !== 'No Friday run';
  const sundayMiles = plan['Sunday route miles'];
  const sundayQuality = Boolean(plan['Sunday run steps']);
  const dayList = [
    ['Mon','Rest or mobility',''],
    ['Tue','Key bike · ' + bike['Total minutes'] + ' min',plan['Tuesday bike main set']],
    ['Wed','Lunch run club + swim',plan['Wednesday lunch run'] + ' · ' + plan['Weekly swim']],
    ['Thu','Aerobic ride',week <= 4 ? '30 min easy or rest' : week === 33 ? 'Short easy spin or rest' : '45–75 min easy or rest if Wednesday was hard'],
    ['Fri',hasFridayRun ? 'Run workout' : 'Rest or mobility',hasFridayRun ? '' : 'No scheduled run',hasFridayRun ? fridayRun : ''],
    ['Sat',plan['Long bike minutes'] ? 'Long bike · ' + plan['Long bike minutes'] + ' min' : 'Bike shakeout',plan['Saturday bike focus']],
    ['Sun',sundayMiles ? (sundayQuality ? 'Long run with race pace · ' : 'Easy long run · ') + sundayMiles + ' mi' : plan['Long run minutes'] ? 'Easy long run · ' + plan['Long run minutes'] + ' min' : 'IRONMAN 70.3 Oregon',week === 33 ? 'Race day in Salem' : sundayQuality ? 'Goal blocks at 7:20/mi · about ' + plan['Long run minutes'] + ' min total' : plan['Sunday run guidance'] || 'Shorten after a demanding Saturday brick.']
  ];
  const stepsByDay = workoutDetails(plan, bike, hasFridayRun ? fridayRun : '');
  const done = completed[plan.Week] ??= {};
  const updateProgress = () => set('progress', Object.values(done).filter(Boolean).length + ' / 7 days logged');
  get('days').replaceChildren(...dayList.map(([day,title,detail,run], i) => {
    const dayDate = date(plan.Monday);
    dayDate.setDate(dayDate.getDate() + i);
    const row = element('li','');
    row.className = 'day';
    row.classList.toggle('done',Boolean(done[day]));
    const time = element('time',day);
    time.title = formatDate.format(dayDate);
    const description = element('details','');
    const summary = element('summary','');
    summary.append(element('strong',title));
    const mileage = distanceEstimate(day,plan);
    if (mileage) summary.append(element('span','Est. ' + mileage));
    if (detail) summary.append(element('span',detail));
    if (run) {
      const runLabel = element('span','Run: ' + run);
      runLabel.className = 'run-label';
      summary.append(runLabel);
    }
    const steps = element('ol','');
    steps.className = 'day-steps';
    for (const [label,instruction] of stepsByDay[i]) {
      const step = element('li','');
      step.append(element('strong',label),element('p',instruction));
      steps.append(step);
    }
    description.append(summary,steps);
    if (day === 'Tue') {
      const download = element('a','Download Zwift workout ↓');
      download.href = 'workouts/' + bike['Zwift file'];
      download.download = '';
      description.append(download);
    }
    const check = document.createElement('input');
    check.type = 'checkbox';
    check.checked = Boolean(done[day]);
    check.setAttribute('aria-label','Mark ' + day + ' complete');
    check.addEventListener('change', () => {
      done[day] = check.checked;
      row.classList.toggle('done',check.checked);
      saveSetting('completed',completed);
      updateProgress();
    });
    row.append(time,description,check);
    return row;
  }));
  updateProgress();
}

function showWorkout(bike) {
  const ftp = Number(get('ftp').value);
  const validFtp = ftp >= 50 && ftp <= 700;
  set('workout-duration',bike['Total minutes'] + ' min');
  set('main-set',bike['Original main set']);
  get('download').href = 'workouts/' + bike['Zwift file'];
  const list = get('blocks');
  const profile = get('profile');
  list.replaceChildren();
  profile.replaceChildren();
  for (const text of bike['Full workout'].split(' | ')) {
    const parts = text.match(/^(.*?) (\d+):(\d\d) (.*)$/);
    if (!parts) continue;
    const [,label,min,sec,target] = parts;
    const percentages = [...target.matchAll(/(\d+)%/g)].map(match => Number(match[1]));
    const row = element('li','');
    row.className = 'block';
    const watts = validFtp && percentages.length
      ? percentages.map(pct => Math.round(ftp*pct/100)).join('–') + ' W' : '';
    const power = percentages.length ? percentages.join('–') + '%' : 'ERG off';
    row.append(element('strong',label),element('span',min + ':' + sec),element('span',watts ? power + ' · ' + watts : power));
    list.append(row);
    const bar = element('i','');
    const intensity = percentages.length ? Math.max(...percentages) : 90;
    bar.style.flexGrow = Number(min)*60 + Number(sec);
    bar.style.flexBasis = '0px';
    bar.style.height = intensity/1.2 + '%';
    bar.title = text;
    bar.className = !percentages.length ? 'test' : intensity >= 85 ? 'hard' : '';
    profile.append(bar);
  }
}

function render() {
  const {plan,bike} = weeks[selected];
  const range = formatDate.format(date(plan.Monday)) + ' – ' + formatDate.format(date(plan.Sunday));
  set('week-title','Week ' + String(plan.Week).padStart(2,'0'));
  set('week-phase',plan.Phase);
  set('week-dates',range);
  set('volume',plan['Min hours'] + '–' + plan['Max hours'] + ' h');
  set('long-bike',plan['Long bike minutes'] ? plan['Long bike minutes'] + ' min' : 'Shakeout');
  set('long-run',plan['Sunday route miles'] ? plan['Sunday route miles'] + ' mi' : plan['Long run minutes'] ? plan['Long run minutes'] + ' min' : 'Race day');
  set('focus',plan.Focus);
  get('week-select').value = selected;
  get('previous').disabled = selected === 0;
  get('next').disabled = selected === weeks.length - 1;
  showSchedule(plan,bike);
  showWorkout(bike);
}

get('previous').addEventListener('click',() => { if (selected > 0) {selected--;render();} });
get('next').addEventListener('click',() => { if (selected < weeks.length-1) {selected++;render();} });
get('week-select').addEventListener('change',event => {selected = Number(event.target.value);render();});
get('ftp').addEventListener('input',event => {
  saveSetting('ftp',event.target.value);
  showWorkout(weeks[selected].bike);
});
render();
