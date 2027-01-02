import { useState } from "react";
import { useOutletContext } from "react-router";
import { Glyph } from "../../components/Dots";
import { Field, Load, Modal, Problem } from "../../components/ui";
import { useApi, useSubmit } from "../../utils/api";
import { timeAgo } from "../../utils/format";
import { SUPPLIES, UNITS, supplyLevel } from "../resources/supplies";

function Record({ supply, gift, remove, onClose, onSaved }) {
  const { request } = useOutletContext();
  const { id, name, quantity, status, centre, updatedAt } = supply;
  const [declining, setDeclining] = useState(false);
  const { submit, busy, error } = useSubmit(async (fields, form) => {
    const body = { ...fields, quantity: Number(fields.quantity), name, updatedAt };
    if (remove) {
      await request(`/api/admin/resources/${id}`, { method: "DELETE" });
    } else if (gift) {
      await request(`/api/admin/gifts/${gift.id}`, {
        method: "PUT",
        body: declining ? { decision: "declined" } : { ...body, decision: "received" },
      });
    } else {
      await request(id ? `/api/admin/resources/${id}` : "/api/admin/resources", { method: id ? "PUT" : "POST", body });
    }
    form.closest("dialog").close();
    onSaved();
  });
  return (
    <Modal title={`${remove ? "Remove" : gift ? "Delivery" : "Count"} · ${name}`} onClose={onClose}>
      <form onSubmit={submit}>
        {remove && <p>Remove this count from the board? Delivery records will remain.</p>}
        {gift && (
          <>
            <p>
              {gift.donor} offered {gift.quantity} {UNITS[name]}. Confirm only after receiving the full delivery.
            </p>
            <label className="check">
              <input type="checkbox" checked={declining} onChange={(e) => setDeclining(e.target.checked)} /> Decline this offer
            </label>
          </>
        )}
        {!remove && !declining && (
          <>
            <p>
              Enter the full physical count including new deliveries. This replaces the published count for this item for 24
              hours.
            </p>
            <Field label="Public relief centre and locality" name="centre" maxLength={120} defaultValue={centre} required />
            <Field
              label={`Count in ${UNITS[name] ?? "items"}`}
              name="quantity"
              type="number"
              min={gift?.quantity ?? 0}
              defaultValue={gift ? undefined : quantity}
              required
            />
            {!gift && (
              <Field label="Status">
                <select name="status" defaultValue={status}>
                  <option value="available">Available</option>
                  <option value="in-use">In use</option>
                  <option value="depleted">Used up</option>
                </select>
              </Field>
            )}
          </>
        )}
        <Problem>{error}</Problem>
        <button className="key" disabled={busy}>
          {remove ? "Remove" : declining ? "Decline" : gift ? "Confirm delivery and count" : "Verify count"}
        </button>
      </form>
    </Modal>
  );
}

export default function AdminSupplies() {
  const { request, say, canWrite } = useOutletContext();
  const resources = useApi("/api/admin/resources", request);
  const [edit, setEdit] = useState(null);
  const writable = canWrite("resources");
  function refresh() {
    resources.reload();
    say("Inventory updated.");
  }

  return (
    <>
      <h1>Supplies</h1>
      <Load from={resources}>
        {({ stock, pending }) => {
          const rows = [
            ...stock,
            ...SUPPLIES.filter((name) => !stock.some((item) => item.name === name)).map((name) => ({ name })),
          ];
          return (
            <>
              <h2>Pending offers</h2>
              {!pending.length && <p>No pending offers.</p>}
              <ul className="rows">
                {pending.map((gift) => (
                  <li key={gift.id} className="stock-line">
                    <span>
                      {gift.donor} · {gift.item} · {gift.quantity} {UNITS[gift.item]} · {timeAgo(gift.donatedAt)}
                    </span>
                    {writable && (
                      <button
                        className="key"
                        onClick={() => setEdit({ gift, supply: rows.find(({ name }) => name === gift.item) })}
                      >
                        Review
                      </button>
                    )}
                  </li>
                ))}
              </ul>
              <h2>Physical counts</h2>
              <p>One centre per item. Recount daily. Older or missing counts appear as unverified.</p>
              <ul className="rows">
                {rows.map((supply) => (
                  <li className="stock-line" key={supply.name}>
                    <div>
                      <Glyph name={SUPPLIES.includes(supply.name) ? supply.name : "box"} /> <strong>{supply.name}</strong> ·{" "}
                      {supplyLevel(supply)}
                      {supply.id && (
                        <p>
                          {supply.quantity} {supply.verifiedAt && UNITS[supply.name]} · {supply.centre || "No centre"} ·{" "}
                          {supply.updatedAt && timeAgo(supply.updatedAt)}
                        </p>
                      )}
                    </div>
                    {writable && (
                      <div className="keys">
                        <button className="key" onClick={() => setEdit({ supply })}>
                          Count
                        </button>
                        {supply.id && (
                          <button className="key plain" onClick={() => setEdit({ supply, remove: true })}>
                            Remove
                          </button>
                        )}
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            </>
          );
        }}
      </Load>
      {edit && writable && <Record {...edit} onClose={() => setEdit(null)} onSaved={refresh} />}
    </>
  );
}
