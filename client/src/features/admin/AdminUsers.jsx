import { useState } from "react";
import { useOutletContext } from "react-router";
import { Field, Load, Modal, Problem } from "../../components/ui";
import { useApi, useSubmit } from "../../utils/api";
import { formatDate, formatMoney, formatNumber, plural } from "../../utils/format";

const AREAS = { incidents: "Incidents", events: "Events", resources: "Supplies", users: "People and pledges" };

function Access({ person, onClose, refresh }) {
  const { request } = useOutletContext();
  const { submit, busy, error } = useSubmit(async (values, form) => {
    const access = Object.fromEntries(Object.entries(values).filter(([, level]) => level));
    await request(`/api/admin/users/${person.id}/access`, { method: "PUT", body: { access } });
    form.closest("dialog").close();
    refresh();
  });
  return (
    <Modal title={`Team access · ${person.username}`} onClose={onClose}>
      <form onSubmit={submit}>
        <p>{person.email}</p>
        <p>
          Read/write includes edits and removal where available. People includes contact information and pledge reviews. Only
          you can assign access.
        </p>
        {Object.entries(AREAS).map(([name, label]) => (
          <Field key={name} label={label}>
            <select name={name} defaultValue={person.access?.[name] ?? ""}>
              <option value="">No access</option>
              <option value="read">Read only</option>
              <option value="write">Read and write</option>
            </select>
          </Field>
        ))}
        <p>Set all areas to No access to revoke team membership. Saving ends the current team session.</p>
        <Problem>{error}</Problem>
        <button className="key" disabled={busy}>
          Save access
        </button>
      </form>
    </Modal>
  );
}

function ReviewPledge({ pledge, onClose, refresh }) {
  const { request } = useOutletContext();
  const { submit, busy, error } = useSubmit(async ({ status }, form) => {
    await request(`/api/admin/pledges/${pledge.id}`, { method: "PUT", body: { status } });
    form.closest("dialog").close();
    refresh();
  });
  return (
    <Modal title="Review pledge" onClose={onClose}>
      <form onSubmit={submit}>
        <p>
          {pledge.username} · {formatMoney(pledge.amount, pledge.currency)} · {formatDate(pledge.createdAt)}
        </p>
        <p>Only confirm after checking an independent receipt. This records the outcome without charging anyone.</p>
        <Problem>{error}</Problem>
        <div className="keys">
          <button name="status" value="completed" disabled={busy} className="key">
            Received
          </button>
          <button name="status" value="failed" disabled={busy} className="key plain">
            Decline
          </button>
        </div>
      </form>
    </Modal>
  );
}

function Given({ pledges, gifts, onReview }) {
  if (!pledges?.length && !gifts?.length) return "Nothing yet";

  const sums = {};
  pledges?.forEach(({ currency, amount, status }) => {
    if (status === "failed") return;
    sums[currency] = (sums[currency] ?? 0) + amount;
  });
  const items = gifts
    ?.filter(({ status }) => ["received", "legacy"].includes(status))
    .reduce((sum, { quantity }) => sum + quantity, 0);

  return (
    <details>
      <summary>
        {[
          items ? plural(items, "item") : gifts?.length ? "Offers" : null,
          ...Object.entries(sums).map(([currency, sum]) => formatMoney(sum, currency)),
        ]
          .filter(Boolean)
          .join(" + ") || "Past pledges"}
      </summary>
      <ul className="plain-list">
        {gifts?.map(({ id, item, quantity, donatedAt, status }) => (
          <li key={id}>
            {formatNumber(quantity)} {item}, {status}, {formatDate(donatedAt)}
          </li>
        ))}
        {pledges?.map(({ id, amount, currency, status, createdAt }) => (
          <li key={id}>
            {formatMoney(amount, currency)}, {status}, {formatDate(createdAt)}{" "}
            {status === "pending" && onReview && (
              <button className="link" onClick={() => onReview({ id, amount, currency, createdAt })}>
                Review
              </button>
            )}
          </li>
        ))}
      </ul>
    </details>
  );
}

export default function AdminUsers() {
  const { request, team, canWrite } = useOutletContext();
  const users = useApi("/api/admin/users", request);
  const [person, setPerson] = useState(null);
  const [pledge, setPledge] = useState(null);
  const [search, setSearch] = useState("");
  const wanted = search.trim().toLowerCase();
  const found = users.data?.filter(({ username, email }) => `${username} ${email}`.toLowerCase().includes(wanted)) ?? [];

  return (
    <>
      <div className="title-row">
        <h1>People</h1>
        <Field label="Find by name or email" type="search" value={search} onChange={(event) => setSearch(event.target.value)} />
      </div>
      <p className="from" role="status">
        {users.data?.length > 0 && (found.length ? plural(found.length, "person", "people") : `Nobody matches “${search}”.`)}
      </p>
      <Load from={users} empty="Nobody has signed up yet.">
        {() =>
          found.length > 0 && (
            <div className="table">
              <table>
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Role</th>
                    <th>Joined</th>
                    <th>Points</th>
                    <th>Events</th>
                    <th>Offers and pledges</th>
                  </tr>
                </thead>
                <tbody>
                  {found.map(({ id, username, email, role, joinedAt, points, level, eventCount, pledges, gifts, access }) => (
                    <tr key={id}>
                      <th scope="row">
                        {username}
                        <a href={`mailto:${email}`}>{email}</a>
                      </th>
                      <td>
                        {role}
                        {team.role === "super_admin" && (
                          <div>
                            <button className="link" onClick={() => setPerson({ id, username, email, access })}>
                              {Object.keys(access ?? {}).length ? "Admin access" : "Assign access"}
                            </button>
                          </div>
                        )}
                      </td>
                      <td>{formatDate(joinedAt)}</td>
                      <td>
                        {formatNumber(points)}, level {level}
                      </td>
                      <td>{eventCount}</td>
                      <td>
                        <Given
                          pledges={pledges}
                          gifts={gifts}
                          onReview={canWrite("users") && ((item) => setPledge({ ...item, username }))}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        }
      </Load>
      {person && <Access person={person} onClose={() => setPerson(null)} refresh={users.reload} />}
      {pledge && <ReviewPledge pledge={pledge} onClose={() => setPledge(null)} refresh={users.reload} />}
    </>
  );
}
