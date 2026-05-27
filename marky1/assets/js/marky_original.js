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
  setupIframeScrollSync();
  if (view) updatePreview(currentMode);
});

function syncScrollToTextarea(sourceDoc, textarea) {
  const source = sourceDoc.documentElement || sourceDoc.body;
  const ratio = source.scrollTop / (source.scrollHeight - source.clientHeight);
  console.log("Source:", source, ", ratio", ratio)
  textarea.scrollTop = ratio * (textarea.scrollHeight - textarea.clientHeight);
}

function syncScrollToSourceDoc(source, targetDoc) {
  const ratio = source.scrollTop / (source.scrollHeight - source.clientHeight);
  const target = targetDoc.documentElement || targetDoc.body;
  console.log("Target:", target, ", ratio", ratio)
  target.scrollTop = ratio * (target.scrollHeight - target.clientHeight);
}

function setupIframeScrollSync() {
  const syncToggle = document.getElementById('syncScrollToggle');

  editor.addEventListener('scroll', () => {
    if (!syncToggle.checked) return;
    const doc = preview.contentDocument || preview.contentWindow.document;
    console.log("Editor Sync scroll:", editor, doc);
    syncScrollToSourceDoc(editor, doc);
  });

  preview.addEventListener('load', () => {
    const doc = preview.contentDocument || preview.contentWindow.document;
    console.log("Load:", doc);
    doc.addEventListener('scroll', () => {
      if (!syncToggle.checked) return;
      console.log("IFrame Sync scroll:", doc, editor);
      syncScrollToTextarea(doc, editor);
    });
  });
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

function htmlTemplateHighlight(content, cssUrl) {
  const html = `
    <!DOCTYPE html>\n
    <html>\n
    <head>\n
    <link rel="stylesheet" href="${cssUrl}">\n
    <script src="https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.11.1/highlight.min.js"></script>
    </head>\n
    <body>\n
    ${content}
    <script>hljs.highlightAll();</script>
    </body>\n
    </html>\n
  `;

  return html;
}

function updatePreview(mode) {
  if (raw) {
    console.log("Rendering", mode, "HTML ...");
  } else {
    console.log("Rendering", mode, "...");
  }
  let finalHtml = '';

  if (mode === "markdown") {
    const markdown = editor.value;
    const rawHtml = marked.parse(markdown);
    const safeHtml = DOMPurify.sanitize(rawHtml);
    const cssUrl = cssMap[currentStyle];
    finalHtml = htmlTemplateHighlight(safeHtml, cssUrl);
  } else if (mode === "html") {
    const rawHtml = editor.value;
    const safeHtml = DOMPurify.sanitize(rawHtml);
    const cssUrl = cssMap[currentStyle];
    finalHtml = htmlTemplateHighlight(safeHtml, cssUrl);
  } else if(mode === "slml") {
    rawHtml = editor.value;
    const safeHtml = DOMPurify.sanitize(rawHtml);
    if (raw) {
      preview.srcdoc = `<pre><code>${safeHtml}</code></pre>`;
    } else {
      preview.srcdoc = safeHtml;
    }
    return;
  }

  if (raw) {
    console.log("Raw HTML")
    const formatted = formatHtml2(finalHtml);
    const escaped = escapeHtml(formatted);
    preview.srcdoc = `<pre><code>${escaped}</code></pre>`;
  } else {
    console.log("Rendered HTML")
    preview.srcdoc = finalHtml;
  }

  //console.log(finalHtml)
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