// Plays the part of Chrome: the popup and the timetable page are frames that
// share this storage, and pressing Export runs the real export script in the page.
(() => {
  const area = (data) => ({
    async get(keys) {
      const list = keys == null ? Object.keys(data) : [].concat(keys);
      return Object.fromEntries(list.filter((key) => key in data).map((key) => [key, structuredClone(data[key])]));
    },
    async set(values) {
      Object.assign(data, structuredClone(values));
      if ('export-history' in values) showEvents();
    },
  });
  // The sample timetable is for Winter 2027. The other settings skip first-run notices.
  const local = {
    carleton: ['10', '2027', true],
    'selected-calendar': 'ics',
    privacy_policy_agreement: [true, 'demo', false],
    'seen-version': { version: '3.0.0', opens: 3 },
  };
  const storage = { local: area(local), session: area({}) };
  const frame = (id) => document.getElementById(id).contentWindow;

  function runExport() {
    const page = frame('central');
    const script = page.document.createElement('script');
    script.src = 'src/carleton.js';
    script.onload = () => script.remove();
    page.document.body.append(script);
    if (matchMedia('(max-width: 800px)').matches) {
      const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
      document.getElementById('central').scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'center' });
    }
  }

  const DAYS = { MO: 'Mon', TU: 'Tue', WE: 'Wed', TH: 'Thu', FR: 'Fri', SA: 'Sat', SU: 'Sun' };
  const NAMES = { ics: 'in the .ics file', google: 'sent to Google Calendar (simulated)', outlook: 'sent to Outlook (simulated)' };
  const day = (iso) => new Date(`${iso}T12:00:00`).toLocaleDateString('en-CA', { month: 'short', day: 'numeric' });

  function showEvents() {
    const page = frame('central');
    const { schedule, parseSchedulePage } = page.ScheduleScoop;
    const [code, year] = local.carleton;
    const { events } = schedule.buildEvents(parseSchedulePage(page.document), { code, year, labsBiweekly: local['labs-biweekly'] !== false });
    document.getElementById('result-title').textContent = `${events.length} events ${NAMES[local['selected-calendar']]}`;
    document.getElementById('events').replaceChildren(...events.map((event) => {
      const row = document.createElement('tr');
      const cells = [
        event.title,
        `${DAYS[event.byDay]} ${event.start}–${event.end}`,
        `${event.interval === 2 ? 'Every 2 weeks' : 'Weekly'}, ${day(event.date)} to ${day(event.until)}`,
        event.location || 'TBA',
        event.exDates.map(day).join(', ') || 'None',
      ];
      for (const text of cells) row.append(Object.assign(document.createElement('td'), { textContent: text }));
      return row;
    }));
    document.getElementById('result').hidden = false;
  }

  window.demo = { storage, runExport, reopenPopup: () => frame('popup').location.reload() };
})();
