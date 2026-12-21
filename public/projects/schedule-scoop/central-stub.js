// The Chrome features the export script uses, and pretend calendar services.
// No request leaves the page: the site's security policy blocks them as well.
window.chrome = {
  storage: parent.demo.storage,
  runtime: {
    sendMessage(message, reply) {
      if (reply) setTimeout(() => reply({ success: true, token: 'demo' }), 600);
    },
  },
};
let made = 0;
window.fetch = async (url, options = {}) => {
  // Outlook asks for the class on a holiday, then deletes it.
  const from = /instances\?startDateTime=(\d{4}-\d{2}-\d{2})/.exec(url)?.[1];
  if (from) {
    const day = ScheduleScoop.schedule.addDays(from, 1);
    return Response.json({ value: [{ id: `holiday-${day}`, start: { dateTime: `${day}T00:00:00` } }] });
  }
  if (options.method === 'DELETE') return new Response(null, { status: 204 });
  return Response.json({ id: `event-${++made}` });
};
