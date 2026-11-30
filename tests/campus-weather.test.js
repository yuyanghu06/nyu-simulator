import assert from "node:assert/strict";
import test from "node:test";
import { createCampusWeather } from "../src/campus-weather.js";

const refreshInterval = 15 * 60 * 1000;
const weatherResponse = (code) =>
  Response.json({ current: { weather_code: code } });

test("applies Open-Meteo's current weather categories for Washington Square", async () => {
  const codes = [0, 2, 45, 61, 71, 0];
  const requests = [];
  const changes = [];
  const weather = createCampusWeather(
    (condition) => changes.push(condition),
    async (input) => {
      requests.push(new URL(input));
      return weatherResponse(codes[requests.length - 1]);
    },
  );

  assert.equal(requests.length, 0);
  for (let i = 0; i < codes.length; i++)
    await weather.refresh(i * refreshInterval);

  const [request] = requests;
  assert.equal(request.origin, "https://api.open-meteo.com");
  assert.equal(request.pathname, "/v1/forecast");
  assert.equal(request.searchParams.get("current"), "weather_code");
  assert.ok(
    Math.abs(Number(request.searchParams.get("latitude")) - 40.73082) < 0.001,
  );
  assert.ok(
    Math.abs(Number(request.searchParams.get("longitude")) + 73.99733) < 0.001,
  );
  assert.equal(requests.length, codes.length);
  assert.deepEqual(changes, ["cloudy", "fog", "rain", "snow", "clear"]);
});

test("refreshes after 15 minutes and keeps the last weather when the service fails", async () => {
  const changes = [];
  const results = [
    weatherResponse(63),
    new Error("Network unavailable"),
    weatherResponse(1000),
    weatherResponse(75),
  ];
  let requests = 0;
  const weather = createCampusWeather(
    (condition) => changes.push(condition),
    async () => {
      const result = results[requests++];
      if (result instanceof Error) throw result;
      return result;
    },
  );

  const started = 572;
  await weather.refresh(started);
  await weather.refresh(started + 1);
  await weather.refresh(started + refreshInterval - 1);
  assert.equal(requests, 1);
  assert.deepEqual(changes, ["rain"]);

  await weather.refresh(started + refreshInterval);
  await weather.refresh(started + refreshInterval * 2);
  assert.equal(requests, 3);
  assert.deepEqual(changes, ["rain"]);

  await weather.refresh(started + refreshInterval * 3);
  assert.equal(requests, 4);
  assert.deepEqual(changes, ["rain", "snow"]);
});
