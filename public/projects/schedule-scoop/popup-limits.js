// Runs after the popup has loaded: only the sample's term can be picked, and feedback is off.
// The extension's window is always 360px wide; a phone's frame is a little narrower.
document.body.style.width = 'auto';
setTimeout(() => {
  for (const input of document.querySelectorAll('input[name="semester"]')) input.disabled = input.value !== '10';
  for (const label of document.querySelectorAll('label:has(input[name="semester"]:disabled)')) label.style.opacity = '.45';
  for (const option of document.getElementById('year').options) option.disabled = option.value !== '2027';
  document.getElementById('export-hint').textContent = 'The sample timetable is for Winter 2027.';
  const feedback = document.getElementById('feedback-open');
  feedback.previousElementSibling.remove();
  feedback.hidden = true;
  feedback.style.display = 'none';
}, 50);
