import { competitionMark } from "./competition-marks.js?v=87a75cb9a922";
import { API, fetchJson, fetchLiveScore } from "./api.js?v=87a75cb9a922";
import { asTeam, dateLabel, localDate } from "./football-format.js?v=87a75cb9a922";
import { empty, node } from "./render.js?v=87a75cb9a922";
import { filterMatchday, fixtureState, matchesForLocalDay, providerMatchDates } from "./matchday-data.js?v=87a75cb9a922";

export function createMatchday({ getCatalogue, matchRow, matchesTeam, followsTeam }) {
  const picker = document.getElementById("matchday-date");
  const status = document.getElementById("matchday-status");
  const results = document.getElementById("matchday-results");
  const refreshButton = document.getElementById("matchday-refresh");
  const datesBar = document.querySelector("#matchday .date-shortcuts");
  const weekday = new Intl.DateTimeFormat(undefined, { weekday: "short" });
  const fullDate = new Intl.DateTimeFormat(undefined, { dateStyle: "full" });
  const dateButtons = [-3, -2, -1, 0, 1, 2, 3].map(days => {
    const button = node("button");
    button.type = "button";
    button.dataset.matchdayOffset = String(days);
    button.append(node("span"), node("strong"));
    return button;
  });
  datesBar.replaceChildren(...dateButtons);
  const collapsedLeagues = new Set();
  const filters = [...document.querySelectorAll("[data-matchday-filter]")];
  const feeds = new Map();
  let active = false, offset = 0, filter = "all", selected = "", request;

  function updateDate() {
    if (offset !== null) {
      const day = new Date();
      day.setDate(day.getDate() + offset);
      picker.value = localDate(day);
    }
    if (picker.value !== selected) {
      request?.abort();
      feeds.clear();
      selected = picker.value;
    }
    const today = new Date();
    for (const button of dateButtons) {
      const days = Number(button.dataset.matchdayOffset);
      const day = new Date(today);
      day.setDate(day.getDate() + days);
      const label = days === 0 ? "Today" : weekday.format(day);
      button.firstElementChild.textContent = label;
      button.lastElementChild.textContent = String(day.getDate());
      button.setAttribute("aria-label", (days === 0 ? "Today, " : "") + fullDate.format(day));
      button.setAttribute("aria-pressed", String(localDate(day) === selected));
    }
  }

  function providerDates() {
    const start = new Date(selected + "T00:00:00");
    const end = new Date(start);
    end.setDate(end.getDate() + 1);
    return providerMatchDates(start, end.getTime() - 1);
  }

  function fixturesFor(item, dates) {
    return matchesForLocalDay(dates.flatMap(day => feeds.get(item.id + "/" + day) || []), selected);
  }

  function render() {
    if (!active) return;
    const focused = document.activeElement?.dataset.fixture;
    const focusedLeague = document.activeElement?.dataset.leagueToggle;
    results.replaceChildren();
    let visible = 0;
    const dates = selected ? providerDates() : [];
    for (const item of getCatalogue()) {
      const events = filterMatchday(fixturesFor(item, dates), filter,
        team => matchesTeam(asTeam(team)), team => followsTeam(asTeam(team)));
      if (!events.length) continue;
      visible += events.length;
      const heading = node("h3", undefined, "match-group-heading");
      const toggle = node("button", undefined, "score-league-toggle");
      toggle.type = "button";
      toggle.dataset.leagueToggle = item.id;
      const tally = node("small", events.length + (events.length === 1 ? " match" : " matches"));
      const chevron = node("span", undefined, "score-chevron");
      chevron.setAttribute("aria-hidden", "true");
      toggle.append(competitionMark(item), node("span", item.name), tally, chevron);
      heading.append(toggle);
      const group = node("section", undefined, "matchday-competition");
      group.append(heading);
      const fixtures = node("div", undefined, "league-fixtures");
      fixtures.id = "fixtures-" + item.id;
      fixtures.hidden = collapsedLeagues.has(item.id);
      toggle.setAttribute("aria-controls", fixtures.id);
      toggle.setAttribute("aria-expanded", String(!fixtures.hidden));
      toggle.addEventListener("click", () => {
        fixtures.hidden = !fixtures.hidden;
        if (fixtures.hidden) collapsedLeagues.add(item.id);
        else collapsedLeagues.delete(item.id);
        toggle.setAttribute("aria-expanded", String(!fixtures.hidden));
      });
      group.append(fixtures);
      results.append(group);
      for (const event of events) {
        const row = matchRow(event, item.id);
        row.dataset.fixture = item.id + ":" + event.id;
        fixtures.append(row);
      }
    }
    if (!visible && !refreshButton.disabled) {
      results.append(empty(feeds.size ? "No matches in this view" : "Matchday feed unavailable",
        feeds.size ? "Try a different date or filter." : "Use Refresh to try again."));
    }
    if (focusedLeague) results.querySelector('[data-league-toggle="' + CSS.escape(focusedLeague) + '"]')?.focus({ preventScroll: true });
    if (focused) {
      [...results.querySelectorAll("[data-fixture]")].find(row => row.dataset.fixture === focused)?.focus({ preventScroll: true });
    }
  }

  async function refresh(liveOnly = false) {
    if (!active || document.hidden) return;
    updateDate();
    const catalogue = getCatalogue();
    if (!selected || !catalogue.length || (request && !request.signal.aborted)) return;
    const dates = providerDates();
    const competitions = liveOnly === true ? catalogue.filter(item => fixturesFor(item, dates).some(event => fixtureState(event) === "live")) : catalogue;
    if (!competitions.length) return;
    const signal = (request = new AbortController()).signal;
    refreshButton.disabled = true;
    if (liveOnly !== true) {
      status.textContent = feeds.size ? "Refreshing matchday…" : "Loading fixtures across competitions…";
      render();
    }
    const firstLoad = feeds.size === 0;
    let failed = 0;
    const queries = competitions.flatMap(item => dates.map(day => ({ id: item.id, day })));
    for (let index = 0; index < queries.length; index += 8) {
      const batch = queries.slice(index, index + 8);
      const responses = await Promise.allSettled(batch.map(item =>
        liveOnly === true ? fetchLiveScore(item.id + "/scoreboard?dates=" + item.day, signal) :
          fetchJson(API + item.id + "/scoreboard?dates=" + item.day, signal)));
      if (signal.aborted) return;
      responses.forEach((response, index) => {
        if (response.status === "fulfilled") feeds.set(batch[index].id + "/" + batch[index].day, response.value.events);
        else failed++;
      });
      if (firstLoad && active) render();
    }
    request = undefined;
    refreshButton.disabled = false;
    const events = catalogue.flatMap(item => fixturesFor(item, dates));
    const live = events.filter(event => fixtureState(event) === "live").length;
    status.textContent = !feeds.size ? "Could not load matchday scores. Use Refresh to retry."
      : dateLabel(selected + "T12:00:00") + " · " + events.length + (events.length === 1 ? " match" : " matches") +
        " · " + live + " live · Kickoffs in your local time" + (failed ? " · Some feeds could not refresh." : "");
    render();
  }

  function selectDate(nextOffset) {
    offset = nextOffset;
    updateDate();
    void refresh();
  }
  for (const button of dateButtons) {
    button.addEventListener("click", () => selectDate(Number(button.dataset.matchdayOffset)));
  }
  picker.addEventListener("change", () => selectDate(picker.value ? null : 0));
  for (const button of filters) {
    button.addEventListener("click", () => {
      filter = button.dataset.matchdayFilter;
      for (const choice of filters) choice.setAttribute("aria-pressed", String(choice === button));
      render();
    });
  }
  refreshButton.addEventListener("click", refresh);
  return {
    render, refresh, refreshLive: () => refresh(true),
    setActive(next) {
      if (active === next) { if (active) render(); return; }
      active = next;
      if (active) void refresh();
      else { request?.abort(); request = undefined; }
    },
  };
}
