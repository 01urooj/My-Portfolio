# Mars Walk

An independent NASA Space Apps project for exploring Jezero Crater with real NASA and USGS data. This is not NASA flight software and must not be used to make actual astronaut safety decisions.

## Run With Live NASA Mission Feeds

```sh
npm install
npm run build
node server.mjs
```

Open `http://localhost:4173`. Set `PORT` to change the port. The small Node server serves the built site and proxies three fixed NASA MMGIS datasets through the same origin, because NASA's rover GeoJSON files do not allow cross-origin browser requests. The server caches these responses for five minutes. The map's surface and elevation tiles and weather feed come directly from NASA.

The home page opens the mission workspace. Its sidebar links to `/workspace/map`, `/workspace/route`, `/workspace/science` and `/workspace/sources`, and each URL can be opened directly. Hosting the built site elsewhere requires a server fallback to `index.html` for these routes.

`npm run dev` also runs the interface, but without the Node proxy it uses the bundled NASA rover and sample snapshots. A date and the word `snapshot` are shown in the interface. If a source fails, the app falls back to its snapshot rather than inventing data. Refresh the snapshots with `node scripts/update-nasa-data.mjs`.

## Data And Limitations

- The CTX surface mosaic and Viking fallback are from NASA Mars Trek. A small CTX mosaic is included locally for offline use. Orbital images are historical, not a real-time video feed.
- The MOLA elevation basemap is NASA Mars Global Surveyor data, with approximately 463 m native resolution.
- Perseverance's drive path, last reported waypoint and sample locations are NASA/JPL-Caltech Mars 2020 MMGIS data. Data is timestamped; a live feed means a fresh request to NASA's published data, not a real-time rover connection.
- The weather reading is fetched from NASA's Perseverance weather feed, with a bundled fallback. Its observation date is displayed. The feed currently contains older observations, not current conditions.
- The terrain slope layer comes from the public-domain 2017 USGS/MRO CTX 20 m slope product. `scripts/prepare-slope.py` creates a nearest-neighbor approximately 80 m grid; the browser renders its visual overlay. `public/data/jezero-slope-meta.json` records the source, original resolution and SHA-256. No-data cells are transparent. The sampled route maximum can miss hazards and must not be treated as an astronaut safety assessment.
- The planner measures the great-circle distance between user-selected points and samples the historical slope grid along a straight line. Its optional A* route avoids no-data cells and slopes over a user-selected assumption, and weights lower slopes. The resampled grid is too coarse to detect rocks or many local hazards; neither the assumption nor the calculated route is a certified safety assessment.

Sources: [NASA Mars Trek](https://trek.nasa.gov/mars/), [Perseverance location map](https://science.nasa.gov/mission/mars-2020-perseverance/location-map/), [NASA weather feed](https://mars.nasa.gov/rss/api/?feed=weather&category=mars2020&feedtype=json), and [USGS slope product](https://astrogeology.usgs.gov/search/map/topographic_slopes_of_mars_2020_landing_site_jezero_west).

Home page Mars image: [Zelch Csaba / Pexels](https://www.pexels.com/photo/planet-in-cosmos-20337601/).