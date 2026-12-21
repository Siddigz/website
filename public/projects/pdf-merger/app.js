const { PDFDocument, StandardFonts } = PDFLib;
const MAX_BYTES = 50 * 1024 * 1024;
const $ = (id) => document.getElementById(id);
const dropZone = $('drop-zone');

/** @type {File[]} */
let files = [];
let dragged = null;
let busy = false;

function say(text, kind = '') {
  $('message').textContent = text;
  $('message').className = kind;
}

function move(from, to) {
  const [file] = files.splice(from, 1);
  files.splice(to, 0, file);
  render();
  // The list is drawn again, so put keyboard focus back on the file that moved.
  const [up, down] = $('file-list').children[to].querySelectorAll('button');
  const same = to < from ? up : down;
  (same.disabled ? (same === up ? down : up) : same).focus();
}

function button(text, label, onClick, disabled = false) {
  const element = Object.assign(document.createElement('button'), { type: 'button', className: 'icon', textContent: text, onclick: onClick, disabled });
  element.setAttribute('aria-label', label);
  return element;
}

function render() {
  $('empty').hidden = files.length > 0;
  $('hint').hidden = files.length === 0;
  $('merge').disabled = busy || files.length < 2;
  $('file-list').replaceChildren(...files.map((file, index) => {
    const row = document.createElement('li');
    row.draggable = true;
    row.append(
      Object.assign(document.createElement('span'), { textContent: file.name, title: file.name }),
      button('↑', `Move ${file.name} up`, () => move(index, index - 1), index === 0),
      button('↓', `Move ${file.name} down`, () => move(index, index + 1), index === files.length - 1),
      button('✕', `Remove ${file.name}`, () => { files.splice(index, 1); render(); }),
    );
    row.ondragstart = (event) => { dragged = index; event.dataTransfer.effectAllowed = 'move'; };
    row.ondragend = () => { dragged = null; };
    row.ondragover = (event) => { if (dragged !== null) { event.preventDefault(); row.classList.add('over'); } };
    row.ondragleave = () => row.classList.remove('over');
    row.ondrop = (event) => {
      row.classList.remove('over');
      if (dragged === null) return;
      event.preventDefault();
      move(dragged, index);
    };
    return row;
  }));
}

function add(incoming) {
  const isPdf = (file) => file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
  const rejected = incoming.filter((file) => !isPdf(file)).map((file) => file.name);
  files.push(...incoming.filter(isPdf));
  say(rejected.length ? `Skipped files that aren’t PDFs: ${rejected.join(', ')}` : '', 'error');
  render();
}

async function sample(name, pages) {
  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.HelveticaBold);
  for (let page = 1; page <= pages; page++) {
    pdf.addPage([420, 300]).drawText(`${name}, page ${page} of ${pages}`, { x: 50, y: 150, size: 22, font });
  }
  return new File([await pdf.save()], `${name}.pdf`, { type: 'application/pdf' });
}

async function merge() {
  if (files.reduce((sum, file) => sum + file.size, 0) > MAX_BYTES) return say('These files add up to more than 50 MB.', 'error');
  busy = true;
  render();
  $('merge').textContent = 'Merging…';
  say('');
  try {
    const merged = await PDFDocument.create();
    for (const file of files) {
      try {
        const source = await PDFDocument.load(await file.arrayBuffer());
        for (const page of await merged.copyPages(source, source.getPageIndices())) merged.addPage(page);
      } catch (error) {
        const locked = /encrypted/i.test(error.message);
        return say(locked ? `${file.name} is password-protected, so it can’t be merged.` : `Couldn’t read ${file.name}.`, 'error');
      }
    }
    const url = URL.createObjectURL(new Blob([await merged.save()], { type: 'application/pdf' }));
    Object.assign(document.createElement('a'), { href: url, download: 'merged.pdf' }).click();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
    say(`Merged ${files.length} files into merged.pdf (${merged.getPageCount()} pages).`, 'ok');
  } finally {
    busy = false;
    $('merge').textContent = 'Merge PDFs';
    render();
  }
}

// A file dropped beside the box would otherwise replace the page.
addEventListener('dragover', (event) => event.preventDefault());
addEventListener('drop', (event) => {
  event.preventDefault();
  dropZone.classList.remove('over');
  if (event.dataTransfer.files.length) add([...event.dataTransfer.files]);
});
dropZone.ondragover = () => { if (dragged === null) dropZone.classList.add('over'); };
dropZone.ondragleave = () => dropZone.classList.remove('over');
$('file-input').onchange = (event) => { add([...event.target.files]); event.target.value = ''; };
$('samples').onclick = async () => add([await sample('Report', 2), await sample('Appendix', 1)]);
$('merge').onclick = merge;
