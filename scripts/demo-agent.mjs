import assert from 'node:assert/strict';

const baseUrl = (process.env.ONTHELOOP_API_BASE || 'http://localhost:3100').replace(/\/$/, '');
const routeId = process.env.DEMO_ROUTE_ID || 'Blue';
const stationName = process.env.DEMO_STATION_NAME || 'UIC-Halsted';
const originName = process.env.DEMO_ORIGIN_NAME || 'UIC Student Center';
const preferredDirection = process.env.DEMO_DIRECTION || "O'Hare";
const walkingMinutes = Number.parseInt(process.env.DEMO_WALK_MINUTES || '7', 10);

async function getJson(path) {
  const url = `${baseUrl}${path}`;
  const response = await fetch(url);
  let body;
  try {
    body = await response.json();
  } catch {
    body = { error: await response.text() };
  }

  if (!response.ok || body?.error) {
    const message = body?.error || `${response.status} ${response.statusText}`;
    throw new Error(`${url} failed: ${message}`);
  }

  return body;
}

function formatNow() {
  return new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Chicago',
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date());
}

function formatArrivalTime(arrival) {
  if (arrival.isApproaching) return 'approaching';
  if (Number.isFinite(arrival.minutesAway)) return `${arrival.minutesAway} min`;
  return 'time unavailable';
}

function chooseArrivals(arrivals) {
  const matchingDirection = arrivals.filter((arrival) =>
    String(arrival.destination || '').toLowerCase().includes(preferredDirection.toLowerCase())
  );
  return (matchingDirection.length ? matchingDirection : arrivals).slice(0, 3);
}

function buildRecommendation(arrivals) {
  if (!arrivals.length) {
    return `As of ${formatNow()}, I found ${stationName} on the ${routeId} Line, but CTA is not returning upcoming arrivals right now.`;
  }

  const times = arrivals.map(formatArrivalTime);
  const destination = arrivals[0]?.destination || preferredDirection;
  const first = arrivals[0];
  const firstIsTight = first.isApproaching || first.minutesAway <= walkingMinutes + 1;
  const target = firstIsTight && arrivals[1] ? arrivals[1] : first;
  const targetTime = formatArrivalTime(target);

  const advice = firstIsTight
    ? `The first train is tight from ${originName}. Leave now and aim for the ${targetTime} train.`
    : `Leave in the next couple minutes and you should have enough time for the ${targetTime} train.`;

  return `As of ${formatNow()}, ${routeId} Line from ${stationName} toward ${destination}: ${times.join(', ')}. You're about a ${walkingMinutes} min walk from ${originName}. ${advice}`;
}

async function main() {
  const userPrompt = `hey ai agent. when is the next blue line from uic halsted station im near uic student centre rn`;

  console.log(`Using OnTheLoop API: ${baseUrl}`);
  console.log('');
  console.log(`USER: ${userPrompt}`);
  console.log('');
  console.log('TOOLS:');

  const health = await getJson('/health');
  assert.equal(health.status, 'ok');
  console.log('- health: ok');

  const stations = await getJson(`/api/cta/train/${encodeURIComponent(routeId)}/stations`);
  const station = stations.stations.find((candidate) => candidate.station_name === stationName);
  assert.ok(station, `${stationName} should resolve from ${routeId} Line station lookup`);
  console.log(`- resolve_station_or_stop: ${station.station_name} (${station.map_id})`);

  const arrivalsResponse = await getJson(
    `/api/cta/arrivals?type=TRAIN&routeId=${encodeURIComponent(routeId)}&stopId=${encodeURIComponent(station.map_id)}`
  );
  const arrivals = arrivalsResponse.arrivals || [];
  assert.ok(Array.isArray(arrivals), 'train arrivals should be an array');
  const selectedArrivals = chooseArrivals(arrivals);
  console.log(`- get_arrivals: ${selectedArrivals.length} upcoming train(s) selected`);
  console.log(`- estimate_route: demo walking estimate ${walkingMinutes} min from ${originName}`);
  console.log('');
  console.log(`AGENT: ${buildRecommendation(selectedArrivals)}`);
}

main().catch((error) => {
  console.error('OnTheLoop Agent demo failed.');
  console.error(error.message);
  console.error('');
  console.error('Make sure the OnTheLoop app is running, CTA_TRAIN_API_KEY is configured there, and ONTHELOOP_API_BASE points to it.');
  process.exit(1);
});
