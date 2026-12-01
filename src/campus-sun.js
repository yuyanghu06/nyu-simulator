import { getPosition, getTimes } from "suncalc";

const latitude = 40.73082;
const longitude = -73.99733;
const campusTime = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/New_York",
  hour: "numeric",
  hourCycle: "h23",
  timeZoneName: "shortOffset",
});

export const twilightElevation = -8;
export const fullDayElevation = 14;

/** Sun direction in degrees, and the light schedule for the New York civil day. */
export function campusSun(date) {
  const parts = campusTime.formatToParts(date);
  const zone = parts.find(({ type }) => type === "timeZoneName").value;
  const hour = Number(parts.find(({ type }) => type === "hour").value);
  const offsetMinutes = Number(zone.slice(3)) * 60;
  const { sunrise, sunset } = getTimes(
    date,
    latitude,
    longitude,
    0,
    offsetMinutes,
  );
  const { altitude: elevation, azimuth } = getPosition(
    date,
    latitude,
    longitude,
  );
  return {
    elevation,
    azimuth,
    sunrise,
    sunset,
    lightsOn: date < sunrise || date >= sunset,
    buildingLightsOn: date >= sunset && hour < 22,
    phase:
      elevation >= fullDayElevation
        ? "day"
        : elevation > twilightElevation
          ? "dusk"
          : "night",
  };
}
