import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function read(relativePath) {
  return fs.readFileSync(path.join(root, relativePath), 'utf8');
}

function assertPackageShape() {
  const skill = read('SKILL.md');
  const openai = read('agents/openai.yaml');

  assert.match(skill, /^name: ontheloop-agent$/m);
  assert.match(openai, /\$ontheloop-agent/);

  for (const file of [
    'references/conversation-workflow.md',
    'references/tool-contracts.md',
    'references/timer-policy.md',
  ]) {
    assert.ok(fs.existsSync(path.join(root, file)), `${file} should exist`);
  }
}

const mockTools = {
  resolve_place(query) {
    assert.equal(query, 'UIC Student Center');
    return {
      name: 'UIC Student Center East',
      lat: 41.8719,
      lng: -87.6482,
      confidence: 0.9,
    };
  },

  resolve_station_or_stop(query, route) {
    assert.equal(query, 'UIC-Halsted');
    assert.equal(route, 'Blue Line');
    return {
      id: 'UIC-Halsted',
      name: 'UIC-Halsted',
      route: 'Blue Line',
      directions: ["O'Hare", 'Forest Park'],
    };
  },

  get_arrivals(stopId, direction) {
    assert.equal(stopId, 'UIC-Halsted');
    assert.equal(direction, "O'Hare");
    return {
      checkedAtLocal: '8:42 PM',
      arrivals: [
        { destination: "O'Hare", minutes: 5 },
        { destination: "O'Hare", minutes: 13 },
        { destination: "O'Hare", minutes: 22 },
      ],
      alerts: [],
    };
  },

  estimate_walk_time(originName, stationName) {
    assert.equal(originName, 'UIC Student Center East');
    assert.equal(stationName, 'UIC-Halsted');
    return { minutes: 7 };
  },

  get_user_context() {
    return {
      timezone: 'America/Chicago',
      usualCommute: {
        origin: 'UIC Student Center',
        route: 'Blue Line',
        station: 'UIC-Halsted',
        direction: "O'Hare",
      },
      deliveryPreference: 'user_default',
    };
  },

  create_commute_timer(timer) {
    assert.deepEqual(timer.schedule, {
      time: '08:20',
      daysOfWeek: [1, 2, 3, 4, 5],
      timezone: 'America/Chicago',
    });
    assert.equal(timer.query.station, 'UIC-Halsted');
    return { id: 'timer-1', ...timer };
  },
};

function answerNextDeparture({ direction }) {
  const calls = [];

  if (!direction) {
    return {
      calls,
      response: "I can check UIC-Halsted Blue Line arrivals, but I need your direction: toward O'Hare or Forest Park?",
    };
  }

  calls.push('resolve_place');
  const origin = mockTools.resolve_place('UIC Student Center');

  calls.push('resolve_station_or_stop');
  const station = mockTools.resolve_station_or_stop('UIC-Halsted', 'Blue Line');

  calls.push('get_arrivals');
  const arrivals = mockTools.get_arrivals(station.id, direction);

  calls.push('estimate_walk_time');
  const walk = mockTools.estimate_walk_time(origin.name, station.name);

  return {
    calls,
    response: `As of ${arrivals.checkedAtLocal}, Blue Line from ${station.name} toward ${direction}: 5 min, 13 min, 22 min. You're about a ${walk.minutes} min walk from UIC Student Center, so the 5 min train is tight. Leave now and aim for the 13 min train.`,
  };
}

function createWeekdayCommuteTimer() {
  const calls = ['get_user_context', 'create_commute_timer'];
  const context = mockTools.get_user_context();
  const timer = mockTools.create_commute_timer({
    name: 'Morning Blue Line commute',
    schedule: {
      time: '08:20',
      daysOfWeek: [1, 2, 3, 4, 5],
      timezone: context.timezone,
    },
    query: context.usualCommute,
    deliveryPreference: context.deliveryPreference,
  });

  return {
    calls,
    timer,
    response: "Done. I'll check Blue Line arrivals from UIC-Halsted toward O'Hare every weekday at 8:20 AM and message you on your default channel.",
  };
}

function assertNextDepartureFlow() {
  const result = answerNextDeparture({ direction: "O'Hare" });
  assert.deepEqual(result.calls, [
    'resolve_place',
    'resolve_station_or_stop',
    'get_arrivals',
    'estimate_walk_time',
  ]);
  assert.match(result.response, /Blue Line from UIC-Halsted toward O'Hare/);
  assert.match(result.response, /aim for the 13 min train/);
}

function assertAmbiguousDirectionFlow() {
  const result = answerNextDeparture({});
  assert.deepEqual(result.calls, []);
  assert.match(result.response, /toward O'Hare or Forest Park/);
}

function assertTimerFlow() {
  const result = createWeekdayCommuteTimer();
  assert.deepEqual(result.calls, ['get_user_context', 'create_commute_timer']);
  assert.equal(result.timer.id, 'timer-1');
  assert.match(result.response, /every weekday at 8:20 AM/);
}

assertPackageShape();
assertNextDepartureFlow();
assertAmbiguousDirectionFlow();
assertTimerFlow();

console.log('OnTheLoop Agent skill tests passed.');
