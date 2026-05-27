const editor = document.getElementById('editor');
const preview = document.getElementById('preview');
let currentMode = "markdown";
let currentStyle = "default";
let live = true;
let raw = false;
let edit = true;
let view = true;

const cssMap = {
  default: "css/preview.css",
  dark: "css/preview_dark.css",
  slml: "css/preview_slml.css",
  slate: "css/preview_slate.css",
  none: "css/preview_none.css"
};

window.addEventListener('DOMContentLoaded', () => {
  // Load saved content if available
  editor.value = sessionStorage.getItem('editorContent') || "# Hello, Joel!\n\nThis is **live Markdown** preview.";
  //editor.value = "<h1>Hello, Joel!</h1>\n<p>This is your live markup viewer.</p>";
  live = document.getElementById("liveToggle").checked;
  //document.getElementById('statusLabel').textContent = live ? "[On]" : "[Off]";
  raw = document.getElementById("rawToggle").checked;
  edit = document.getElementById("editToggle").checked;
  view = document.getElementById("viewToggle").checked;
  currentMode = document.getElementById("modeSelector").value;
  currentStyle = document.getElementById("styleSelector").value;
  console.log("Edit:", edit, ", View:", view, ", Raw:", raw, ", Live:", live);
  showWindowState(edit, view);
  setupScrollSync();
  if (view) updatePreview(currentMode);
});

function syncScroll(source, target) {
  const ratio = source.scrollTop / (source.scrollHeight - source.clientHeight);
  target.scrollTop = ratio * (target.scrollHeight - target.clientHeight);
}

function setupScrollSync() {
  const editor = document.getElementById('editor');
  const preview = document.getElementById('preview');
  const toggle = document.getElementById('syncScrollToggle');

  let isSyncing = false;

  function handleScroll(source, target) {
    if (!toggle.checked || isSyncing) return;
    isSyncing = true;
    syncScroll(source, target);
    isSyncing = false;
  }

  editor.addEventListener('scroll', () => handleScroll(editor, preview));
  preview.addEventListener('scroll', () => handleScroll(preview, editor));
}

//
// EDIT
//
document.getElementById('editToggle').addEventListener('change', (e) => {
  edit = e.target.checked;
  showWindowState(edit, view)
});

// Save content on input
editor.addEventListener('input', () => {
  sessionStorage.setItem('editorContent', editor.value);
  if (live) {
    updatePreview(currentMode);
  }
});

function setMode(modeName) {
  currentMode = modeName;
  updatePreview(currentMode);
}

//
// PREVIEW
//

document.getElementById('viewToggle').addEventListener('change', (e) => {
  view = e.target.checked;
  showWindowState(edit, view)
  updatePreview(currentMode);
});

document.getElementById('liveToggle').addEventListener('change', (e) => {
  live = e.target.checked;
  // refresh if going live
  if (live) {
    updatePreview(currentMode);
  }
});

document.getElementById('rawToggle').addEventListener('change', (e) => {
  raw = e.target.checked;
  updatePreview(currentMode);
});

function showWindowState(showEditor, showPreview) {
  // Adjust flex layout
  console.log(showEditor, showPreview)

  editor.style.flex = showEditor ? "1" : "0";
  preview.style.flex = showPreview ? "1" : "0";

  // toggle hidden
  editor.classList.toggle('hidden', !showEditor);
  preview.classList.toggle('hidden', !showPreview);

  console.log(editor.style.flex, ",", preview.style.flex)
}

function setStyle(styleName) {
  currentStyle = styleName;
  updatePreview(currentMode);
  //document.getElementById('statusLabel').textContent = `Style: ${styleName}`;
}

function htmlTemplateNoCSS(content) {
  const html = `
    <!DOCTYPE html>\n
    <html>\n
    <head>\n
    </head>\n
    <body>\n
    ${content}
    </body>\n
    </html>\n
  `;

  return html;
}

function htmlTemplateBasic(content, cssUrl) {
  const html = `
    <!DOCTYPE html>\n
    <html>\n
    <head>\n
    <link rel="stylesheet" href="${cssUrl}">\n
    </head>\n
    <body>\n
    ${content}
    </body>\n
    </html>\n
  `;

  return html;
}

function updatePreview(mode) {
  console.log("Rendering...");
  let finalHtml = '';

  // Preserve scroll position
  const scrollTop = preview.scrollTop;

  if (mode === "markdown") {
    const markdown = editor.value;
    const dataseps = formatDataseps(markdown);
    const slml = formatSLMLdecorators(dataseps);
    const rawHtml = marked.parse(slml);
    const safeHtml = DOMPurify.sanitize(rawHtml);
    const cssUrl = cssMap[currentStyle];
    finalHtml = htmlTemplateNoCSS(safeHtml);
  } else if (mode === "html") {
    const rawHtml = editor.value;
    const safeHtml = DOMPurify.sanitize(rawHtml);
    const cssUrl = cssMap[currentStyle];
    finalHtml = htmlTemplateNoCSS(safeHtml);
  } else if(mode === "slml") {
    rawHtml = editor.value;
    const safeHtml = DOMPurify.sanitize(rawHtml);
    if (raw) {
      preview.innerHTML = `<pre><code>${safeHtml}</code></pre>`;
    } else {
      preview.innerHTML = safeHtml;
    }
    hljs.highlightAll();
    return;
  }

  if (raw) {
    console.log("Raw HTML")
    const formatted = formatHtml2(finalHtml);
    const escaped = escapeHtml(formatted);
    // Replace body content only
    preview.innerHTML = `<pre><code>${escaped}</code></pre>`;
  } else {
    console.log("Rendered HTML")
    // Replace body content only
    preview.innerHTML = finalHtml;
  }

  //console.log(finalHtml)

  hljs.highlightAll();

  // Restore scroll position
  preview.scrollTop = scrollTop;
}

function formatHtml(html) {
  const tab = '  ';
  let result = '';
  let indent = '';

  html.split(/>\s*</).forEach((element) => {
    if (element.match(/^\/\w/)) {
      indent = indent.slice(0, -tab.length);
    }

    result += `${indent}<${element}>\n`;

    if (element.match(/^<?\w[^>]*[^\/]$/)) {
      indent += tab;
    }
  });

  return result.trim();
}

function escapeHtml(str) {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function formatHtml2(html) {
  // https://regex101.com/
  const tab = '  ';
  let result = '';
  let indent = '';
  const parts = html.split(/>\s*</);

  console.log("Parts:", parts)

  for (let i = 0; i < parts.length; i++) {
    let element = parts[i];

    // Restore angle brackets
    if (i === 0) {
      element = element + '>';
    } else if (i === parts.length - 1) {
      element = '<' + element;
    } else {
      element = '<' + element + '>';
    }

    // Adjust indentation
    if (element.match(/^<\/\w/)) {
      indent = indent.slice(0, -tab.length);
    }

    //result += `${indent}<${element}>\n`;
    result += indent + element + '\n';

    if (element.match(/^<\w[^>]*[^\/]>$/)) {
      indent += tab;
    }
  }

  return result.trim();
}