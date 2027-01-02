import { useState } from "react";
import { Dots, dotPath } from "../../components/Dots";
import { Load } from "../../components/ui";
import { usePlace } from "../../context/place";
import { dayName, formatDate, formatHour, formatTime } from "../../utils/format";

const TEMPERATURE_ROWS = 8;
const RAIN_ROWS = 10;

const percent = (share) => `${Math.round(share * 100)}%`;

function Plot({ hours, rows, lit }) {
  const cells = hours.flatMap((hour, x) => Array.from({ length: rows }, (_, up) => [x, rows - 1 - up, lit(hour, up)]));
  return (
    <svg className="dots plot" viewBox={`0 0 ${hours.length * 10} ${rows * 10}`} aria-hidden="true">
      <path className="unlit" d={dotPath(cells.filter(([, , on]) => !on))} />
      <path d={dotPath(cells.filter(([, , on]) => on))} />
    </svg>
  );
}

function Hours({ hours, days }) {
  const [at, setAt] = useState(0);
  const { time, temperature, feelsLike, humidity, windSpeed, pressure, rainChance, description } = hours[at] ?? hours[0];
  const all = hours.map((hour) => hour.temperature);
  const low = Math.min(...all);
  const high = Math.max(...all);
  const level = (hour) => Math.round(((hour.temperature - low) / (high - low || 1)) * (TEMPERATURE_ROWS - 1));
  const sun = days?.find((day) => new Date(day.time).toDateString() === new Date(time).toDateString());
  const when = at ? `${dayName(time)}, ${formatHour(time)}` : "now";

  return (
    <div className="lcd tuner">
      <div className="tuner-now">
        <p>{when}</p>
        <Dots text={`${Math.round(temperature)}°`} label={`${Math.round(temperature)} degrees`} />
        <p className="tuner-sky">{description}</p>
        <dl>
          <dt>Rain</dt>
          <dd>{percent(rainChance)}</dd>
          <dt>Feels like</dt>
          <dd>{Math.round(feelsLike)}°</dd>
          <dt>Wind</dt>
          <dd>{Math.round(windSpeed * 3.6)} km/h</dd>
          <dt>Humidity</dt>
          <dd>{humidity}%</dd>
          <dt>Pressure</dt>
          <dd>{pressure} hPa</dd>
          {sun && (
            <>
              <dt>Sunrise</dt>
              <dd>{formatTime(sun.sunrise)}</dd>
              <dt>Sunset</dt>
              <dd>{formatTime(sun.sunset)}</dd>
            </>
          )}
        </dl>
      </div>

      <div className="tuner-plots" style={{ "--hours": hours.length }}>
        <p>
          Temperature, {Math.round(low)}° to {Math.round(high)}°
        </p>
        <Plot hours={hours} rows={TEMPERATURE_ROWS} lit={(hour, up) => level(hour) === up} />
        <p>Chance of rain, each dot is 10%</p>
        <Plot hours={hours} rows={RAIN_ROWS} lit={(hour, up) => up < Math.round(hour.rainChance * RAIN_ROWS)} />
        <div className="tuner-scale" aria-hidden="true">
          {hours.map((hour, i) =>
            i % 6 ? null : (
              <span key={hour.time} style={{ "--i": i }}>
                {i ? formatHour(hour.time) : "Now"}
              </span>
            ),
          )}
        </div>
        <input
          type="range"
          min="0"
          max={hours.length - 1}
          value={at}
          onChange={(event) => setAt(Number(event.target.value))}
          aria-label="Hour of the forecast"
          aria-valuetext={`${when}: ${Math.round(temperature)} degrees, ${description}, ${percent(rainChance)} chance of rain`}
        />
      </div>
    </div>
  );
}

export default function Weather({ forecast }) {
  const { place } = usePlace();

  return (
    <section className="weather">
      <h2>Weather in {place.name ?? "your location"}</h2>
      {forecast.loadedAt && (
        <p>
          Weather data from {formatTime(forecast.data.now?.time ?? forecast.loadedAt)} ·{" "}
          <button className="link" onClick={forecast.reload}>
            Refresh
          </button>
        </p>
      )}
      <Load from={forecast}>
        {({ hourly, daily, alerts }) => (
          <>
            {alerts
              ?.filter(({ end }) => end > Date.now())
              .map(({ event, from, start, end, description }) => (
                <details key={`${event}-${start}`} className="warning">
                  <summary>
                    <strong>{event}</strong>
                    <span>
                      until {formatHour(end)} {dayName(end)}, from {from}
                    </span>
                  </summary>
                  <p>{description}</p>
                </details>
              ))}
            {hourly?.length > 0 && <Hours hours={hourly} days={daily} />}
            <ol className="days">
              {daily?.map(({ time, min, max, description, rainChance }) => (
                <li key={time}>
                  <strong>{formatDate(time, { weekday: "short", day: "numeric" })}</strong>
                  <span>
                    {Math.round(max)}° <i>{Math.round(min)}°</i>
                  </span>
                  <span>{description}</span>
                  <span>{percent(rainChance)} rain</span>
                </li>
              ))}
            </ol>
          </>
        )}
      </Load>
    </section>
  );
}
