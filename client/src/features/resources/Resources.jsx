import { useState } from "react";
import { Link, useSearchParams } from "react-router";
import { Dots, Glyph } from "../../components/Dots";
import { Field, Landing, Load, Masthead, Problem } from "../../components/ui";
import { EXPIRED, useSession } from "../../context/session";
import { useApi, useSubmit } from "../../utils/api";
import { formatMoney, formatNumber, timeAgo } from "../../utils/format";
import { SUPPLIES, UNITS, supplyLevel, withNeeds } from "./supplies";
import "./resources.css";

const CURRENCIES = ["INR", "USD", "EUR", "GBP"];

function Thanks({ children, onAgain }) {
  return (
    <Landing className="thanks">
      <Glyph name="check" />
      <p>{children}</p>
      <button className="link" onClick={onAgain}>
        Give something else
      </button>
    </Landing>
  );
}

function GiveSupplies({ item, onItem, given, onGiven }) {
  const { request } = useSession();
  const { submit, busy, error } = useSubmit(async ({ quantity }) => {
    const stock = await request("/api/resources", { method: "POST", body: { item, quantity: Number(quantity) } });
    onGiven({ quantity, stock });
  });

  if (given) {
    return (
      <Thanks onAgain={() => onGiven(null)}>
        Offer recorded for {formatNumber(given.quantity)} {UNITS[given.stock.name]} of {given.stock.name}. Stock changes only
        after the team confirms delivery.
      </Thanks>
    );
  }

  return (
    <form onSubmit={submit}>
      <Field label="Item">
        <select value={item} onChange={(event) => onItem(event.target.value)}>
          {SUPPLIES.map((name) => (
            <option key={name}>{name}</option>
          ))}
        </select>
      </Field>
      <Field
        label={`How many ${UNITS[item] ?? "items"}?`}
        type="number"
        name="quantity"
        min="1"
        max="10000"
        inputMode="numeric"
        required
      />
      <Problem>{error}</Problem>
      <button className="key" aria-disabled={busy}>
        {busy ? "Saving…" : "Offer supplies"}
      </button>
    </form>
  );
}

function PledgeMoney() {
  const { request } = useSession();
  const [pledge, setPledge] = useState(null);
  const { submit, busy, error } = useSubmit(async ({ amount, currency }) => {
    setPledge(await request("/api/donations", { method: "POST", body: { amount: Number(amount), currency } }));
  });

  if (pledge) {
    return (
      <Thanks onAgain={() => setPledge(null)}>
        Thank you. Your pledge of {formatMoney(pledge.amount, pledge.currency)} is saved. Nothing has been charged.
      </Thanks>
    );
  }

  return (
    <form onSubmit={submit}>
      <div className="pair">
        <Field label="Amount" type="number" name="amount" min="1" max="10000000" inputMode="numeric" required />
        <Field label="Currency">
          <select name="currency">
            {CURRENCIES.map((code) => (
              <option key={code}>{code}</option>
            ))}
          </select>
        </Field>
      </div>
      <Problem>{error}</Problem>
      <button className="key" aria-disabled={busy}>
        {busy ? "Saving…" : "Pledge money"}
      </button>
    </form>
  );
}

export default function Resources() {
  const { signedIn, expired } = useSession();
  const resources = useApi("/api/resources");
  const [params] = useSearchParams();
  const [item, setItem] = useState(SUPPLIES.includes(params.get("item")) ? params.get("item") : SUPPLIES[0]);
  const [given, setGiven] = useState(null);
  const board = resources.data && withNeeds(resources.data);
  const signIn = { from: `/resources?item=${item}#give`, reason: "Sign in to give supplies or pledge money." };

  function pick(name) {
    setItem(name);
    setGiven(null);
  }

  function save(gift) {
    setGiven(gift);
    if (gift) resources.reload();
  }

  return (
    <>
      <Masthead
        title="Supplies"
        readout={{
          value: board ? formatNumber(board.filter(({ quantity }) => quantity != null).length) : "-",
          label: "categories checked in 24 h",
        }}
      />

      <div className="page supplies">
        <section>
          <h2 className="sr">Stock</h2>
          <Load from={resources}>
            {() => (
              <ul className="lcd board">
                {board.map(({ name, quantity, status, updatedAt, centre, unit, validUntil }) => (
                  <li key={name} data-level={supplyLevel({ quantity, status, centre, validUntil })}>
                    <Glyph name={SUPPLIES.includes(name) ? name : "box"} />
                    <strong>{name}</strong>
                    <p>
                      <span>{supplyLevel({ quantity, status, centre, validUntil })}</span>{" "}
                      {quantity == null ? "No current count" : `${unit} · ${centre} · Checked ${timeAgo(updatedAt)}`}
                    </p>
                    <Dots text={quantity == null ? "-" : formatNumber(quantity)} />
                    {SUPPLIES.includes(name) && (
                      <a className="key plain" href="#give" onClick={() => pick(name)}>
                        Offer<span className="sr"> {name}</span>
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </Load>
        </section>

        <div className="give" id="give">
          <Problem>{expired && EXPIRED}</Problem>
          <section>
            <h2>Offer supplies</h2>
            <p>This records an offer. Wait for delivery arrangements with the team. Only a physical count updates stock.</p>
            {signedIn ? (
              <GiveSupplies item={item} onItem={setItem} given={given} onGiven={save} />
            ) : (
              <Link className="key" to="/login" state={signIn}>
                Sign in to give
              </Link>
            )}
          </section>
          <section>
            <h2>Pledge money</h2>
            <p>No payment is taken here. This only records what you plan to give.</p>
            {signedIn ? (
              <PledgeMoney />
            ) : (
              <Link className="key" to="/login" state={signIn}>
                Sign in to pledge
              </Link>
            )}
          </section>
        </div>
      </div>
    </>
  );
}
