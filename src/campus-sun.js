import { getPosition, getTimes } from "suncalc";

const latitude = 40.73082;
const longitude = -73.99733;
const campusTime = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/New_York",
  timeZoneName: "shortOffset",
});

export const twilightElevation = -8;
export const fullDayElevation = 14;

/** Sun direction in degrees, and the light schedule for the New York civil day. */
export function campusSun(date) {
  const zone = campusTime
    .formatToParts(date)
    .find(({ type }) => type === "timeZoneName").value;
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
    phase:
      elevation >= fullDayElevation
        ? "day"
        : elevation > twilightElevation
          ? "dusk"
          : "night",
  };
}
