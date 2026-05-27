// https://copilot.microsoft.com/chats/rixeTo1Z6iM82SGaFf4uT
const editor = document.getElementById('editor');
const preview = document.getElementById('preview');
//const doc = preview.contentDocument || preview.contentWindow.document;
//const syncToggle = document.getElementById('syncScrollToggle');
let currentMode = "markdown";
let currentTemplate = "basic";
let currentStyle = "default";
let live = true;
let raw = false;
let dseps = true;
let slml = true;
let edit = true;
let view = true;

window.addEventListener('DOMContentLoaded', () => {
  // Load saved content if available
  editor.value = sessionStorage.getItem('editorContent') || getDefaultEditorData();
  live = document.getElementById("liveToggle").checked;
  //document.getElementById('statusLabel').textContent = live ? "[On]" : "[Off]";
  raw = document.getElementById("rawToggle").checked;
  dseps = document.getElementById("datasepsToggle").checked;
  slml = document.getElementById("slmlToggle").checked;
  edit = document.getElementById("editToggle").checked;
  view = document.getElementById("viewToggle").checked;
  currentMode = document.getElementById("modeSelector").value;
  currentStyle = document.getElementById("styleSelector").value;
  currentTemplate = document.getElementById("templateSelector").value;
  console.log("Edit:", edit, ", View:", view, ", Raw:", raw, ", Live:", live);
  showWindowState(edit, view);
  setupIframeScrollSync();
  if (view) updatePreview(currentMode);
});

function getDefaultEditorData() {
  if (currentMode === "markdown") {
    //editor.value = "# Hello, Joel!\n### This is your live markup viewer.";
    return defaultMarkdown;
  }
  else if (currentMode === "html") {
    //editor.value = "<h1>Hello, Joel!</h1>\n<p>This is your live markup viewer.</p>";
    return defaultHTML;
  }
  else if (currentMode === "slml") {
    //editor.value = "Title: Live Markup Viewer\nGreeting: Hello Joel!";
    return defaultSLML;
  }
}

/*
function syncScroll(source, targetDoc) {
  const ratio = source.scrollTop / (source.scrollHeight - source.clientHeight);
  //console.log(source.scrollTop, source.scrollHeight, source.clientHeight);
  console.log("Source:", source, ", ratio", ratio);
  const target = targetDoc.documentElement || targetDoc.body;
  target.scrollTop = ratio * (target.scrollHeight - target.clientHeight);
}
*/

function syncScrollToSourceDoc(source, targetDoc) {
  console.log(source.scrollTop, source.scrollHeight, source.clientHeight);
  const ratio = source.scrollTop / (source.scrollHeight - source.clientHeight);
  const target = targetDoc.body;
  console.log("Target:", target, ", ratio:", ratio, ", sum:", ratio * (target.scrollHeight - target.clientHeight));
  //BUG: this is not working, sum is always zero and target does not scroll to top
  target.scrollTop = ratio * (target.scrollHeight - target.clientHeight);
}

function syncScrollToTextarea(sourceDoc, textarea) {
  const source = sourceDoc.body;
  console.log(source.scrollTop, source.scrollHeight, source.clientHeight);
  const ratio = source.scrollTop / (source.scrollHeight - source.clientHeight);
  console.log("Source:", source, ", ratio:", ratio, ", sum:", ratio * (textarea.scrollHeight - textarea.clientHeight));
  //BUG: this is not working, sum is always zero (target will scroll to top)
  textarea.scrollTop = ratio * (textarea.scrollHeight - textarea.clientHeight);
}

function setupIframeScrollSync() {
  const toggle = document.getElementById('syncScrollToggle');

  editor.addEventListener('scroll', () => {
    if (!toggle.checked) return;
    const doc = preview.contentWindow.document;
    //const doc = preview.contentDocument || preview.contentWindow.document;
    console.log("Editor Scroll Sync:", editor, doc);
    syncScrollToSourceDoc(editor, doc);
  });

  preview.addEventListener('load', () => {
    const doc = preview.contentWindow.document;
    //const doc = preview.contentDocument || preview.contentWindow.document;
    console.log("Load:", doc);
    doc.addEventListener('scroll', () => {
      if (!toggle.checked) return;
      console.log("IFrame Scroll Sync:", doc, editor);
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

document.getElementById('datasepsToggle').addEventListener('change', (e) => {
  dseps = e.target.checked;
  updatePreview(currentMode);
});

document.getElementById('slmlToggle').addEventListener('change', (e) => {
  slml = e.target.checked;
  updatePreview(currentMode);
});

// Save content on input
editor.addEventListener('input', () => {
  sessionStorage.setItem('editorContent', editor.value);
  if (live) updatePreview(currentMode);
});

function setMode(modeName) {
  currentMode = modeName;
  console.log("Mode:", currentMode);
  updatePreview(currentMode);
}

function setTemplate(templateName) {
  currentTemplate = templateName;
  console.log("Template:", currentTemplate);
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
  console.log("Style:", currentStyle);
  updatePreview(currentMode);
  //document.getElementById('statusLabel').textContent = `Style: ${styleName}`;
}

function updatePreview(mode) {
  let content = "";
  
  if (raw) {
    console.log("Rendering", mode, "HTML ...");
  } else {
    console.log("Rendering", mode, "...");
  }
  let finalHtml = '';

  if (mode === "markdown") {
    content = editor.value;
    if (dseps) content = formatDataseps(content);
    if (slml) content = formatSLMLdecorators(content);
    content = marked.parse(content);
    content = DOMPurify.sanitize(content);
    const cssUrl = cssMap[currentStyle];
    finalHtml = htmlTemplates[currentTemplate](content, cssUrl);
  } else if (mode === "html") {
    content = editor.value;
    //content = DOMPurify.sanitize(content);
    const cssUrl = cssMap[currentStyle];
    finalHtml = htmlTemplates[currentTemplate](content, cssUrl);
  } else if(mode === "slml") {
    content = editor.value;
    if (dseps) content = formatDataseps(content);
    if (slml) content = formatSLMLdecorators(content);
    console.log("SLML", content)
    //content = DOMPurify.sanitize(content);
    if (raw) {
      preview.srcdoc = `<pre><code>${content}</code></pre>`;
    } else {
      preview.srcdoc = content;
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

//
// HTML Parsing and escaping
//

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

//
// Dataseps and SLML Parsers
//

function formatSLMLdecorators(inputText) {
  const lines = inputText.split('\n');
  const output = [];

  for (let line of lines) {
    //line = line.trim();

    if (line.startsWith('> ++Prompt:')) {
      const slml = line.slice(4).trim();
      //output.push(`\n[data-label="${slml}"]`);
      output.push("> " + slml);
      //console.log("SLML:", ">" + slml);
      continue;
    }

    if (line.startsWith('>> ++Response:')) {
      const slml = line.slice(5).trim();
      //output.push(`\n[data-label="${slml}"]`);
      output.push(">> " + slml);
      //console.log("SLML:", ">>" + slml);
      continue;
    }

    if (line.startsWith('## --Title:')) {
      const slml = line.slice(11).trim();
      //output.push(`\n[data-label="${slml}"]`);
      output.push("## " + slml);
      //console.log("SLML:", ">>" + slml);
      continue;
    }

    if (line.startsWith('### --Subtitle:')) {
      const slml = line.slice(15).trim();
      //output.push(`\n[data-label="${slml}"]`);
      output.push("### " + slml);
      //console.log("SLML:", ">>" + slml);
      continue;
    }

    // >, >>, #, ##, ###, ####, ##### ...
    /*
    if (line.startsWith('++')) {
      const slml = line.slice(2).trim();
      //output.push(`\n[data-label="${slml}"]`);
      output.push(slml);
      //console.log("SLML:", slml);
      continue;
    }
    */

    // >, >>, #, ##, ###, ####, ##### ...
    /*
    if (line.startsWith('--')) {
      const slml = line.slice(2).trim();
      //output.push(`\n[data-label="${slml}"]`);
      output.push(slml);
      //console.log("SLML:", slml);
      continue;
    }
    */

    /*
    // Handle provenance or metadata tags (optional)
    if (line.startsWith('##PROV:')) {
      const prov = line.slice(7).trim();
      output.push(`<div data-provenance="${prov}"></div>`);
      continue;
    }
    */

    // Default: pass through as Markdown
    output.push(line);
  }

  return output.join('\n');
}

function isAlphaNumeric(str) {
    return /^[a-zA-Z0-9]+$/.test(str);
}

function isAlpha(str) {
    return /^[a-zA-Z]+$/.test(str);
}

function isNumeric(str) {
    return /^[0-9]+$/.test(str);
}

function formatDataseps(inputText, sep = "-".repeat(72)) {
  const lines = inputText.split('\n');
  const output = [];
  let prev = '';
  let count = 1;

  for (let line of lines) {
    // dataseps needs to start at the begining of a line
    line = line.trimEnd();
    /*
    if (prev.length === 0) {
      console.log("Empty", count, prev, line);
    } else {
      console.log(count, prev, line);
    }
    */

    if (!(line.trim().length === 0) && (prev === sep || prev === "---")) {
      //console.log("+", line)
      output.push("\n");
    } else if (!(prev.trim().length === 0) && (line === sep || line === "---")) {
      //console.log("+", line)
      output.push("\n");
    }
    // Handle Dataseps
    if (line === sep) {
      output.push('<hr class="dataseps">');
      prev = line;
      count += 1;
      continue;
    }
    if (line.trim().length > 0 && isAlpha(line.trim()[0])) {
      //console.log("Alpha:", line);
      line += " <br>";
    }

    // Default: pass through as Markdown
    output.push(line);
    prev = line;
    count += 1;
  }

  return output.join('\n');
}

function isDashLine(str, count) {
  const pattern = new RegExp(`^-{${count}}$`);
  return pattern.test(str);
}