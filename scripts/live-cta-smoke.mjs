import assert from 'node:assert/strict';

const baseUrl = (process.env.ONTHELOOP_API_BASE || 'http://localhost:3100').replace(/\/$/, '');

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

function formatAgentReply(arrivals) {
  if (!arrivals.length) {
    return 'UIC-Halsted Blue Line is resolved, but CTA returned no upcoming arrivals right now.';
  }

  const top = arrivals.slice(0, 3);
  const times = top.map((arrival) => {
    if (arrival.isApproaching) return 'approaching';
    return `${arrival.minutesAway} min`;
  });
  const destination = top[0]?.destination || 'the listed destination';

  return `Live CTA check: Blue Line from UIC-Halsted toward ${destination}: ${times.join(', ')}. From UIC Student Center, use this with a walking estimate before recommending whether the first train is realistic.`;
}

async function main() {
  console.log(`Using OnTheLoop API: ${baseUrl}`);

  const health = await getJson('/health');
  assert.equal(health.status, 'ok');
  console.log('Health check: ok');

  const stations = await getJson('/api/cta/train/Blue/stations');
  const uicHalsted = stations.stations.find((station) => station.station_name === 'UIC-Halsted');
  assert.ok(uicHalsted, 'UIC-Halsted should resolve from Blue Line station lookup');
  assert.equal(uicHalsted.map_id, '40350');
  console.log(`Resolved station: ${uicHalsted.station_name} (${uicHalsted.map_id})`);

  const arrivalsResponse = await getJson(
    `/api/cta/arrivals?type=TRAIN&routeId=Blue&stopId=${encodeURIComponent(uicHalsted.map_id)}`
  );
  const arrivals = arrivalsResponse.arrivals || [];
  assert.ok(Array.isArray(arrivals), 'arrivals should be an array');

  console.log(formatAgentReply(arrivals));
}

main().catch((error) => {
  console.error('Live CTA smoke test failed.');
  console.error(error.message);
  if (/Invalid API key/i.test(error.message)) {
    console.error('Configure valid CTA_TRAIN_API_KEY and CTA_BUS_API_KEY in the running OnTheLoop app, then restart the app and rerun npm run test:live.');
  }
  process.exit(1);
});
