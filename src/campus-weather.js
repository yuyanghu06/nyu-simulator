const weatherURL =
  "https://api.open-meteo.com/v1/forecast?latitude=40.73082&longitude=-73.99733&current=weather_code";
const refreshInterval = 15 * 60 * 1000;
const requestTimeout = 6500;

const weatherCodes = new Map(
  Object.entries({
    clear: [0, 1],
    cloudy: [2, 3],
    fog: [45, 48],
    rain: [51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82, 95, 96, 97, 99],
    snow: [71, 73, 75, 77, 85, 86],
  }).flatMap(([condition, codes]) => codes.map((code) => [code, condition])),
);

export function createCampusWeather(onChange, fetchWeather = fetch) {
  let nextRefresh = -Infinity;
  let condition = "clear";

  async function readWeather() {
    let next;
    try {
      const response = await fetchWeather(weatherURL, {
        signal: AbortSignal.timeout(requestTimeout),
      });
      if (!response.ok) return;
      const { current } = await response.json();
      next = weatherCodes.get(current?.weather_code);
    } catch {
      // A failed weather request leaves the last known condition in place.
      return;
    }
    if (!next || next === condition) return;
    condition = next;
    onChange(condition);
  }

  return {
    refresh(now) {
      if (now < nextRefresh) return;
      nextRefresh = now + refreshInterval;
      return readWeather();
    },
  };
}
