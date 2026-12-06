'use strict';

const easyRun = '8:45–9:45/mi on flat ground at RPE 2–4/10. Slow down on hills or when you cannot speak in full sentences.';
const easyBike = '55–70% FTP at RPE 2–4/10. Use the low end on tired days.';
const easySpin = '45–55% FTP for easy spins between outdoor efforts or during cooldown.';
const easySwim = 'RPE 3–4/10. Keep breathing and stroke mechanics relaxed.';

function withEasyRun(steps) {
  return [...steps, ['Easy segments', easyRun + ' Warm-ups, cooldowns and recovery jogs can be slower.']];
}

function fridayRunSteps(prescription, pace) {
  if (prescription === '6 × 45 sec fast') {
    return [
      ['Warm-up', '15 min easy, then 4 × 15 sec relaxed strides with 45 sec easy after each.'],
      ['Work', '6 × 45 sec fast on flat ground. ' + pace],
      ['Recovery', '75 sec easy jog between reps.'],
      ['Cooldown', '10 min easy. About 40 min total.']
    ];
  }
  const vo2 = prescription.match(/^(\d+) × ([34]) min at VO₂ effort(?: if recovered)?$/);
  if (vo2) {
    const [, reps, duration] = vo2;
    const count = Number(reps);
    const minutes = Number(duration);
    const recovery = minutes - 1;
    const total = count * minutes + (count - 1) * recovery + 10;
    return [
      ['Warm-up', '12–15 min easy.'],
      ['Work', `${count} × ${minutes} min at a hard, repeatable effort. ${pace}`],
      ['Recovery', `${recovery} min easy jog between reps.`],
      ['Cooldown', `10 min easy. About ${total + 12}–${total + 15} min total for the full set.`]
    ];
  }
  const threshold = prescription.match(/^(\d+) × (\d+) min at (threshold effort|goal race pace)$/);
  if (threshold) {
    const [, count, minutes, effort] = threshold;
    const total = 25 + Number(count) * Number(minutes) + (Number(count) - 1) * 3;
    return [
      ['Warm-up', '15 min easy, starting gently.'],
      ['Work', `${count} × ${minutes} min at ${effort}. ${pace || 'Keep the effort controlled and repeatable.'}`],
      ['Recovery', '3 min easy jog between reps.'],
      ['Cooldown', `10 min easy. ${total} min total.`]
    ];
  }
  if (/time trial|run test/.test(prescription)) {
    return [
      ['Warm-up', '15 min easy, then 4 × 15 sec relaxed strides with 45 sec easy after each.'],
      ['Test', 'Run a 5K or a 20-minute time trial. Use the same format and a comparable route for each retest. Start controlled and build to your best sustainable effort.'],
      ['Cooldown', '10 min easy. Record time, distance, average pace and how it felt.']
    ];
  }
  const [easy, strides] = prescription.split(/ \+ | with (?=\d+ ×)/);
  const steps = [
    ['Easy run', easy + '. Start with 5 min gently, stay conversational through the middle, and ease off over the last 3–5 min.']
  ];
  if (strides) {
    steps.push(['Strides', strides + ' on flat ground. Accelerate smoothly and jog easy for about 60 sec between reps. Finish with 3 min easy.']);
  }
  return steps;
}

function sundayRunSteps(plan) {
  if (plan['Sunday run steps']) {
    const blocks = plan['Sunday run steps'].split(' | ').map((block, i) => [`Block ${i + 1}`, block]);
    return [...blocks, ['Pacing', easyRun], ['Progression', plan['Sunday run guidance']]];
  }
  const minutes = plan['Long run minutes'];
  if (!minutes) {
    return [['Race', 'Start the swim relaxed. Settle into your rehearsed aero effort and fueling on the bike, then start the run controlled before building effort.']];
  }
  const route = plan['Sunday route miles'];
  const main = route ? `Run your ${route}-mile loop at conversational effort.` : `Keep the middle of the ${minutes}-minute run conversational.`;
  return [
    ['Warm-up', 'First 10 min easy.'],
    ['Main run', `${main} ${easyRun}`],
    ['Cooldown', 'Last 5 min easy, within the planned run.'],
    ['Adjustment', plan['Sunday run guidance'] || 'Shorten after a demanding Saturday brick.']
  ];
}

function workoutDetails(plan, bike, fridayRun) {
  const week = Number(plan.Week);
  const longBike = plan['Long bike minutes'];
  const earlySwim = week <= 4 || week === 33;
  const swim = [
    ['Swim warm-up', '200 yd relaxed. ' + easySwim],
    ['Swim main set', earlySwim ? '6 × 100 yd easy with 15–25 sec rest. Stop the set if form deteriorates.' : '3 × 400 yd controlled with 30 sec rest. Shorten the repeats if needed to stay relaxed.'],
    ['Swim cooldown', '100 yd relaxed. Add easy lengths if time and form allow.']
  ];
  const friday = fridayRun
    ? withEasyRun(fridayRunSteps(fridayRun, plan['Friday pace guidance']))
    : [['Recovery', 'No scheduled run. Keep Friday easy.']];
  return [
    [['Recovery', 'Take the day off or do light mobility.']],
    bike['Full workout'].split(' | ').map(step => ['Zwift step', step]),
    [
      ['Warm-up', 'Start with 5–10 min easy.'],
      ['Main run', plan['Wednesday lunch run'] + '. ' + easyRun],
      ['Finish', 'Jog the last 5 min easy. If spin was hard, keep this run short and easy.'],
      ...swim
    ],
    [
      ['Start', '8–10 min easy spin.'],
      ['Main ride', week <= 4 ? 'Ride easy for the middle of the 30-minute session.' : week === 33 ? 'Short easy spin or rest.' : 'Ride at conversational effort. Keep the whole session within 45–75 min or rest if Wednesday was hard.'],
      ['Easy bike targets', easyBike + ' ' + easySpin],
      ['Finish', '5 min easy spin, included in the ride time.']
    ],
    friday,
    [
      ['Easy bike targets', easyBike + ' ' + easySpin],
      ['Warm-up', longBike ? 'First 15 min easy and gradually settle into the ride.' : 'Start gently.'],
      ['Main ride', plan['Saturday bike focus'] + '. Keep remaining bike time aerobic. For repeated aero blocks, ride easy for 5–10 min between them.'],
      ['Finish', longBike ? 'Last 5–10 min easy within the listed bike duration. Any prescribed brick is additional. Start the brick gently.' : 'Finish feeling fresh.'],
      ...(week === 29 ? [['Brick run', '20 min total: 5 min easy, 10 min toward 7:20/mi if controlled, then 5 min easy. ' + easyRun]] : []),
      ...(week === 30 ? [['Brick run', '25–35 min total: 5 min easy, 15–25 min toward 7:20/mi if controlled, then 5 min easy. ' + easyRun]] : []),
    ],
    sundayRunSteps(plan)
  ];
}
