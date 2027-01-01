import { NavLink, useLocation, useNavigation } from "react-router";
import { Glyph } from "./Dots";

export default function Dial({ label, stations }) {
  const here = useLocation();
  // The needle moves on the tap. On a slow network the page itself can take seconds.
  const { pathname } = useNavigation().location ?? here;
  const path = pathname.replace(/(.)\/$/, "$1");
  const at = stations.findIndex(({ to, also }) => path === to || path === also);

  return (
    <nav className="dial" aria-label={label} style={{ "--count": stations.length, "--at": at }}>
      {stations.map(({ to, name, glyph }, i) => (
        <NavLink key={to} to={to} end className={i === at ? "tuned" : undefined}>
          <Glyph name={glyph} />
          {name}
        </NavLink>
      ))}
      <i className="needle" hidden={at < 0} />
    </nav>
  );
}
