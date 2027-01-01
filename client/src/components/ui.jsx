import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router";
import { PAGES } from "../pages";
import { Dots, Glyph, dotPath } from "./Dots";

const LEVELS = ["Low", "Medium", "High"];
const BARS = LEVELS.map((_, bar) => dotPath(Array.from({ length: bar + 1 }, (_, up) => [bar, 2 - up])));

export const INCIDENT_TYPES = ["Flood", "Earthquake", "Fire", "Cyclone", "Accident", "Others"];

export const STATUS = {
  pending: "Unconfirmed",
  active: "Active",
  resolved: "Resolved",
  closed: "Closed",
  inactive: "Inactive",
};

export const isOpen = ({ status }) => status === "pending" || status === "active";

export const Lamp = ({ status, children = STATUS[status] }) => (
  <span className="lamp" data-status={status}>
    {children}
  </span>
);

export function Urgency({ level }) {
  const lit = LEVELS.indexOf(level) + 1;
  return (
    <span className="urgency">
      <svg className="dots" viewBox="0 0 30 30" aria-hidden="true">
        <path className="unlit" d={BARS.slice(lit).join("")} />
        <path d={BARS.slice(0, lit).join("")} />
      </svg>
      {level} urgency
    </span>
  );
}

function Password(input) {
  const [isShown, setIsShown] = useState(false);
  return (
    <span className="password">
      <input {...input} type={isShown ? "text" : "password"} />
      <button type="button" className="link" onClick={() => setIsShown(!isShown)}>
        {isShown ? "Hide" : "Show"}
        <span className="sr"> password</span>
      </button>
    </span>
  );
}

// The key inside a password field would become part of its name, so that one is named apart.
export const Field = ({ label, hint, children, ...input }) => (
  <label className="field">
    <span>{label}</span>
    {children ??
      (input.type === "password" ? (
        <Password {...input} aria-label={[label, hint].filter(Boolean).join(", ")} />
      ) : (
        <input {...input} />
      ))}
    {hint && <small>{hint}</small>}
  </label>
);

// The button that was pressed is gone, so the focus moves to what came in its place.
export function Landing({ children, className }) {
  const box = useRef();

  useEffect(() => box.current.focus(), []);

  return (
    <div className={className} ref={box} tabIndex={-1}>
      {children}
    </div>
  );
}

export const Problem = ({ children }) =>
  children && (
    <p className="problem" role="alert">
      {children}
    </p>
  );

export function Load({ from: { data, error, reload }, empty, children }) {
  return (
    <>
      {error && (
        <div className="blank" role="alert">
          <p>{error}</p>
          <button className="key plain" onClick={reload}>
            Try again
          </button>
        </div>
      )}
      {!data && !error && (
        <p className="blank" role="status">
          Loading…
        </p>
      )}
      {data && (empty && !data.length ? <div className="blank">{empty}</div> : children(data))}
    </>
  );
}

export function Masthead({ title, readout, children }) {
  const page = PAGES[useLocation().pathname];

  return (
    <header className="masthead">
      <title>{page?.heading === title ? page.title : `${title} · Crisis Nexus`}</title>
      <div>
        <h1>{title}</h1>
        {children ?? <p>{page?.text}</p>}
      </div>
      {readout && (
        <p className="lcd readout">
          <Dots text={readout.value} />
          <span>{readout.label}</span>
        </p>
      )}
    </header>
  );
}

export function Modal({ title, onClose, children }) {
  const dialog = useRef();
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    dialog.current.showModal();
    setIsOpen(true);
  }, []);

  return (
    <dialog ref={dialog} className="modal" onClose={onClose} aria-label={title}>
      <header>
        <h2>{title}</h2>
        <button className="key plain square" aria-label="Close" onClick={() => dialog.current.close()}>
          <Glyph name="close" />
        </button>
      </header>
      {/* A map measures its box when it mounts, so it has to wait until the box is on the screen. */}
      {isOpen && children}
    </dialog>
  );
}
