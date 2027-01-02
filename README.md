# Crisis Nexus

Incident reports from people nearby, official weather warnings, the closest hospitals, relief supplies and training events, in one place. The home page reads the situation out loud.

The interface is built like an emergency radio. The speaker grille on the home page is a live map: you are in the middle, each marked ring is ten times farther away, and every lit hole is an open incident.

## Run it

Needs Node 22.22 or newer and the Crisis Nexus API running.

```sh
cd client
npm install
npm run dev      # http://localhost:3000
npm test         # bulletin, distance and stock logic
npm run build    # writes dist/
```

Create `client/.env`:

```sh
REACT_APP_API_URL=http://localhost:4000
```

The API only accepts requests from port 3000 in development.

## Where things are

```
client/src/
  App.jsx          every route
  pages.js         title, description and opening words of each public page
  base.css         colours, type, keys, forms and page layout
  components/      parts used by more than one page
    Layout.jsx     header, footer and page frame
    Dots.jsx       dot-matrix digits and icons
    Holes.jsx      the animated speaker grille
    Dial.jsx       the tuning scale that is the navigation
    Map.jsx        map with markers, and the map used to pick a place
    ui.jsx         fields, lamps, page heads, dialogs, loading and error states
  context/         who is signed in, and where the visitor is
  features/        one folder per area: pages, parts and styles together
    home  incidents  hospitals  resources  events  account  admin
  utils/           API client, formatting, distance and direction
```

A new page is a file in `client/src/features/<area>/` and one line in `App.jsx`, plus one of these:

- **Public page:** an entry in `pages.js`.
- **Page that needs an account:** its address in the `rewrites` of `vercel.json`, which keeps it out of search results.

Without either, the address answers 404 when someone opens it directly.

## Search and sharing

Search engines, AI assistants and link previews often read a page without running its code. `npm run build` therefore writes a plain HTML file for every page in `pages.js`, with its own title, description and text, and a `sitemap.xml` and `robots.txt` beside them. The app takes over once it has loaded.

If the domain changes, update `SITE` in `src/pages.js` and the `og:image` address in `index.html`.

## Outside services

| Service | Used for | Key |
| --- | --- | --- |
| OpenStreetMap | map tiles | none |
| Google Maps Embed | selected hospital or driving route, optional | browser-restricted Maps Embed key |
| BigDataCloud | name of the visitor’s own location | none |
| Browser speech | reading the bulletin | none |

Weather and hospitals come through the API, so their keys never reach the browser.

## Deploy

On Vercel the root directory is `client`. Set `REACT_APP_API_URL` to the API address and deploy. `vercel.json` holds the addresses, the caching and the security headers.

Set `VITE_MAPS_EMBED_KEY` only for an embedded Google map. Restrict it to Maps Embed API and the site's approved HTTP referrers. Without that key the directory, calling, and external Google Maps directions remain available. Server-side Places and Geocoding credentials belong only on the API. Variables starting with `REACT_APP_API_` or `VITE_MAPS_EMBED_KEY` are public.

## Rollout and team access

Deploy the updated API first, followed immediately by this client. Reopen old tabs and sign in again. Team sign-in is at `/admin/dashboard`. The environment super admin can select People → Assign access or Admin access. Set each area to no access, read only, or read and write. Saving invalidates that person's team sessions. Delegates sign in with their existing registered email and password. Only the super admin can delegate. People exposes contact details and pledge history. Grant it sparingly.

Review the operator, retention and contact policies on `/privacy` and `/terms` before release. The browser checks local incidents every minute while visible. Lack of reports does not establish safety. Unverified stock stays unknown until recounted. The offline banner requires an already loaded page.
