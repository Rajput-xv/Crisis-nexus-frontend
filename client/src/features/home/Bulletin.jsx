import { useEffect, useRef, useState } from "react";
import { Dots, Glyph } from "../../components/Dots";
import { usePlace } from "../../context/place";

const canSpeak = "speechSynthesis" in window;

const readClock = () => new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });

function Clock() {
  const [time, setTime] = useState(readClock);

  useEffect(() => {
    const timer = setInterval(() => setTime(readClock()), 1000);
    return () => clearInterval(timer);
  }, []);

  return <Dots text={time} label={`The time is ${time}`} />;
}

export default function Bulletin({ lines, voice, isReady }) {
  const { place, status, locate } = usePlace();
  const [reading, setReading] = useState(null);
  const [isMute, setIsMute] = useState(false);
  const queue = useRef([]);
  const transcript = useRef();

  const text = reading?.lines ?? lines;
  const at = reading?.at;

  function stop() {
    queue.current = [];
    speechSynthesis.cancel();
    setReading(null);
  }

  function play() {
    const voices = speechSynthesis.getVoices();
    const accent = voices.find(({ lang }) => lang.replace("_", "-") === "en-IN");
    // Some browsers have the function but no voice, and never say so.
    const silence = setTimeout(fail, 5000);

    function fail() {
      if (queue.current !== sentences) return;
      stop();
      setIsMute(true);
    }

    speechSynthesis.cancel();
    setIsMute(false);
    setReading({ lines, at: 0 });
    // Chrome stops long utterances after 15 seconds and drops ones nobody holds on to, so each sentence is its own.
    const sentences = lines.map((line, i) => {
      const sentence = new SpeechSynthesisUtterance(line.replace("112", "1 1 2"));
      sentence.lang = "en-IN";
      if (accent) sentence.voice = accent;
      sentence.onstart = () => {
        clearTimeout(silence);
        setReading({ lines, at: i });
      };
      sentence.onboundary = () => {
        voice.current = performance.now();
      };
      if (i === lines.length - 1) sentence.onend = stop;
      // Sentences that were stopped report it late, when the next reading may already have started.
      sentence.onerror = fail;
      return sentence;
    });
    queue.current = sentences;
    sentences.forEach((sentence) => speechSynthesis.speak(sentence));
  }

  useEffect(() => {
    if (reading && reading.lines.join(" ") !== lines.join(" ")) stop();
  }, [lines, reading]);

  useEffect(() => () => canSpeak && speechSynthesis.cancel(), []);

  useEffect(() => {
    const line = transcript.current.children[at];
    if (line) transcript.current.scrollTo({ top: line.offsetTop - transcript.current.offsetTop - 12 });
  }, [at]);

  return (
    <section className="lcd bulletin" aria-label="Bulletin" data-solid>
      <div className="bulletin-clock">
        <Clock />
        <p>{place.name ?? "Your location"}</p>
        <p role="status">{isMute ? "This browser can’t read it out loud." : status}</p>
        {!place.isMine && (
          <button className="link" onClick={locate}>
            Use my location
          </button>
        )}
      </div>
      <p className="bulletin-text" ref={transcript} tabIndex={0}>
        {text.map((line, i) => (
          <span key={i} className={i === at ? "spoken" : undefined}>
            {line}{" "}
          </span>
        ))}
      </p>
      {canSpeak && (
        <button className="key bulletin-key" disabled={!isReady} onClick={reading ? stop : play}>
          <Glyph name={reading ? "stop" : "play"} />
          {reading ? "Stop" : "Play bulletin"}
        </button>
      )}
    </section>
  );
}
