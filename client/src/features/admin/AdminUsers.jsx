import { useState } from "react";
import { useOutletContext } from "react-router";
import { Field, Load } from "../../components/ui";
import { useApi } from "../../utils/api";
import { formatDate, formatMoney, formatNumber, plural } from "../../utils/format";

function Given({ pledges, gifts }) {
  if (!pledges?.length && !gifts?.length) return "Nothing yet";

  const sums = {};
  pledges?.forEach(({ currency, amount }) => {
    sums[currency] = (sums[currency] ?? 0) + amount;
  });
  const items = gifts?.reduce((sum, { quantity }) => sum + quantity, 0);

  return (
    <details>
      <summary>
        {[items && plural(items, "item"), ...Object.entries(sums).map(([currency, sum]) => formatMoney(sum, currency))]
          .filter(Boolean)
          .join(" + ")}
      </summary>
      <ul className="plain-list">
        {gifts?.map(({ id, item, quantity, donatedAt }) => (
          <li key={id}>
            {formatNumber(quantity)} {item}, {formatDate(donatedAt)}
          </li>
        ))}
        {pledges?.map(({ id, amount, currency, status, createdAt }) => (
          <li key={id}>
            {formatMoney(amount, currency)}, {status}, {formatDate(createdAt)}
          </li>
        ))}
      </ul>
    </details>
  );
}

export default function AdminUsers() {
  const users = useApi("/api/admin/users", useOutletContext().request);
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
                    <th>Given</th>
                  </tr>
                </thead>
                <tbody>
                  {found.map(({ id, username, email, role, joinedAt, points, level, eventCount, pledges, gifts }) => (
                    <tr key={id}>
                      <th scope="row">
                        {username}
                        <a href={`mailto:${email}`}>{email}</a>
                      </th>
                      <td>{role}</td>
                      <td>{formatDate(joinedAt)}</td>
                      <td>
                        {formatNumber(points)}, level {level}
                      </td>
                      <td>{eventCount}</td>
                      <td>
                        <Given pledges={pledges} gifts={gifts} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        }
      </Load>
    </>
  );
}
