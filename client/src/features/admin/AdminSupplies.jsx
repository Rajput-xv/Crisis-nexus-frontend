import { Fragment, useState } from "react";
import { useOutletContext } from "react-router";
import { Glyph } from "../../components/Dots";
import { Field, Load, Modal, Problem } from "../../components/ui";
import { useApi, useSubmit } from "../../utils/api";
import { timeAgo } from "../../utils/format";
import { SUPPLIES } from "../resources/supplies";

const STATUSES = [
  ["available", "Available"],
  ["in-use", "In use"],
  ["depleted", "Used up"],
];

function Supply({ supply, onSaved, onRemove }) {
  const { request } = useOutletContext();
  const { id, name, quantity, status, updatedAt } = supply;
  const { submit, busy, error } = useSubmit(async (form) => {
    await request(`/api/admin/resources/${id}`, {
      method: "PUT",
      body: { quantity: Number(form.quantity), status: form.status },
    });
    onSaved(`${name} is saved.`);
  });

  return (
    <li>
      <form onSubmit={submit} aria-label={name}>
        <Glyph name={SUPPLIES.includes(name) ? name : "box"} />
        <div>
          <h2>{name}</h2>
          <p>Updated {timeAgo(updatedAt)}</p>
        </div>
        {/* Somebody may have given more since, so new numbers replace what the fields hold. */}
        <Fragment key={updatedAt}>
          <Field label="Quantity" type="number" name="quantity" min="0" defaultValue={quantity} inputMode="numeric" required />
          <Field label="Status">
            <select name="status" defaultValue={status}>
              {STATUSES.map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </Field>
        </Fragment>
        <div className="keys">
          <button className="key" aria-disabled={busy}>
            {busy ? "Saving…" : "Save"}
          </button>
          <button type="button" className="key plain" onClick={onRemove}>
            Remove
          </button>
        </div>
        <Problem>{error}</Problem>
      </form>
    </li>
  );
}

function RemoveSupply({ supply, onSaved, onClose }) {
  const { request } = useOutletContext();
  const { submit, busy, error } = useSubmit(async (_, form) => {
    await request(`/api/admin/resources/${supply.id}`, { method: "DELETE" });
    form.closest("dialog").close();
    onSaved(`${supply.name} is removed.`);
  });

  return (
    <Modal title={`Remove ${supply.name}?`} onClose={onClose}>
      <form onSubmit={submit}>
        <p>The stock count is deleted. What people gave stays on their record.</p>
        <Problem>{error}</Problem>
        <button className="key" aria-disabled={busy}>
          Remove
        </button>
      </form>
    </Modal>
  );
}

export default function AdminSupplies() {
  const resources = useApi("/api/resources");
  const [removing, setRemoving] = useState(null);
  const { say } = useOutletContext();

  function refresh(news) {
    resources.reload();
    say(news);
  }

  return (
    <>
      <h1>Supplies</h1>
      <p className="from">New items appear here when somebody gives them on the Supplies page.</p>
      <Load from={resources} empty="Nobody has given anything yet.">
        {(stock) => (
          <ul className="rows stock">
            {stock.map((supply) => (
              <Supply key={supply.id} supply={supply} onSaved={refresh} onRemove={() => setRemoving(supply)} />
            ))}
          </ul>
        )}
      </Load>
      {removing && <RemoveSupply supply={removing} onClose={() => setRemoving(null)} onSaved={refresh} />}
    </>
  );
}
