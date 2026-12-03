import { test } from "node:test";
import assert from "node:assert/strict";
import {
  CT_HUB_2,
  buildPlacesRequest,
  formatPlaces,
  formatForecast,
  toolDefinitions,
} from "../src/tools.js";

test("buildPlacesRequest centres the search on CT Hub 2", () => {
  const body = buildPlacesRequest("chicken rice", true);
  assert.deepEqual(body.locationBias.circle.center, CT_HUB_2);
  assert.equal(body.textQuery, "chicken rice");
  assert.equal(body.openNow, true);
  assert.equal(buildPlacesRequest("x").openNow, false);
});

test("formatPlaces measures distance from the given origin", () => {
  const [p] = formatPlaces(
    [{ displayName: { text: "A" }, location: CT_HUB_2 }],
    CT_HUB_2,
  );
  assert.equal(p.distance_m, 0);
});

test("formatPlaces surfaces open_now as true, false or null", () => {
  const mk = (currentOpeningHours) => ({
    displayName: { text: "X" },
    location: CT_HUB_2,
    currentOpeningHours,
  });
  const out = formatPlaces(
    [mk({ openNow: true }), mk({ openNow: false }), mk(undefined), mk({})],
    CT_HUB_2,
  );
  assert.deepEqual(
    out.map((p) => p.open_now),
    [true, false, null, null],
  );
});

test("formatPlaces tolerates a place with no location or name", () => {
  const [p] = formatPlaces([{}], CT_HUB_2);
  assert.deepEqual(p, {
    name: "Unnamed",
    rating: null,
    distance_m: null,
    open_now: null,
  });
});

test("formatForecast tolerates missing forecasts", () => {
  const out = formatForecast({ data: { items: [{}] } }, "Kallang");
  assert.equal(out.forecast, "Unknown");
});

test("find_lunch_places description mentions open_now", () => {
  const d = toolDefinitions.find((t) => t.function.name === "find_lunch_places");
  assert.match(d.function.description, /open_now/);
});
