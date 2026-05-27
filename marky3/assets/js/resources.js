// https://emojidb.org/reset-emojis
const resetButtonText = "🔄"; //☰ 🔄 🔥 💥
const darkButtonText = ["☀️", "🌙"];
const syncButtonText = "⇄";

const defaultMarkdown = `
# Welcome to the Editor

This is your default markdown block.

* You can edit this
* Reset will restore it

\`\`\`js
console.log("Hello Markdown");
\`\`\`
`;

const defaultHTML = `
<h1>Welcome to the Editor</h1>
<p>This is the default HTML.</p>
<ul>
  <li>You can edit this.</li>
  <li>Reset will restore it.</li>
</ul>
`;

const defaultSLML = `
  Title: Live Markup Viewer
  Greeting: Hello Joel!
  This paragraph is not labeled and is the body of the data item. 
    1. You can edit this.
    2. Reset will restore it.
`;


const cssMap = {
  default: "./assets/css/preview.css",
  dark: "./assets/css/preview_dark.css",
  slml: "./assets/css/preview_slml.css",
  slate: "./assets/css/preview_slate.css",
  none: "./assets/css/preview_none.css"
};

function htmlTemplateNoCSS(content) {
  const html = `
    <!DOCTYPE html>\n
    <html>\n
    <head>\n
      <meta charset="UTF-8">
      <title>{{title}}</title>
    </head>\n
    <body>\n
      ${content}
    </body>\n
    </html>\n
  `;

  return html;
}

const htmlTemplates = {
  basic: htmlTemplateNoCSS
};