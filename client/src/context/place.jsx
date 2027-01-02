import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

const START = { lat: 28.6139, lng: 77.209, name: "New Delhi" };
const PlaceContext = createContext();

export const usePlace = () => useContext(PlaceContext);

const findMe = () =>
  new Promise((found, failed) => navigator.geolocation.getCurrentPosition(found, failed, { timeout: 10_000 }));

async function nameOf({ lat, lng }) {
  const query = new URLSearchParams({ latitude: lat.toFixed(2), longitude: lng.toFixed(2), localityLanguage: "en" });
  const response = await fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?${query}`);
  const { locality, city, principalSubdivision } = await response.json();
  return [...new Set([locality, city || principalSubdivision])].filter(Boolean).join(", ");
}

export function PlaceProvider({ children }) {
  const [place, setPlace] = useState(START);
  const [status, setStatus] = useState("");

  // Resolves to the place, or to nothing when the browser doesn't give one.
  const locate = useCallback(async () => {
    setStatus("Finding you…");
    try {
      const { coords } = await findMe();
      const here = { lat: coords.latitude, lng: coords.longitude, isMine: true };
      setPlace(here);
      setStatus("");
      nameOf(here)
        .then((name) => name && setPlace({ ...here, name }))
        .catch(() => {});
      return here;
    } catch ({ code }) {
      setStatus(
        code === 1
          ? "Location is blocked for this site. Allow it in your browser settings."
          : "We couldn’t find your location. Please try again.",
      );
    }
  }, []);

  useEffect(() => {
    navigator.permissions
      ?.query({ name: "geolocation" })
      .then(({ state }) => state === "granted" && locate())
      .catch(() => {});
  }, [locate]);

  const value = useMemo(() => ({ place, status, locate }), [place, status, locate]);

  return <PlaceContext value={value}>{children}</PlaceContext>;
}
