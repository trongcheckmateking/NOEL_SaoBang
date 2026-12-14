// Chạy bằng Node.js, không cần cài thư viện.
import { readFile, writeFile } from "node:fs/promises";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(fileURLToPath(import.meta.url));
const read = name => readFile(join(root, name), "utf8");
const indent = (text, prefix) => text.replace(/^(.+)$/gm, prefix + "$1");
const loaded = new Set();
const sections = [];

// Dự án dùng named import trên một dòng. Đọc phụ thuộc trước lớp sử dụng nó.
async function bundle(file) {
  if (loaded.has(file)) return;
  loaded.add(file);

  const source = await readFile(file, "utf8");
  const imports = /^import \{[^}\n]+\} from "(\.[^"]+)";\r?\n/gm;
  for (const match of source.matchAll(imports)) {
    await bundle(join(dirname(file), match[1]));
  }
  const body = source.replace(imports, "").replace(/^export (?=class |const |function )/gm, "");
  if (/^(import|export)\s/m.test(body)) {
    throw new Error("Cú pháp module chưa hỗ trợ trong " + file);
  }

  const name = relative(root, file).replaceAll("\\", "/");
  sections.push("// #region " + name + "\n" + body.trim() + "\n// #endregion");
}

async function embed(name) {
  const data = await readFile(join(root, "assets", name));
  const lines = data.toString("base64").match(/.{1,96}/g);
  return [
    '    <script type="application/octet-stream" id="asset-' + name + '">',
    ...lines.map(line => "      " + line),
    "    </script>",
  ].join("\n");
}

await bundle(join(root, "src", "main.js"));
const css = indent((await read("style.css")).trim(), "      ");
const script = indent(sections.join("\n\n"), "        ");
const media = await Promise.all(["music.m4a", "sky.webp", "lake.webp"].map(embed));
const inline = [
  "    <!--",
  "      Noel · Sao băng",
  "      Bắt đầu đọc từ src/main.js. Tìm tên tệp bằng Ctrl + F.",
  "      src/config.js lưu mốc thời gian và số lượng hạt.",
  "      src/scenes/ chứa hiệu ứng. src/player/ xử lý nhạc và tương tác.",
  "      Ảnh hồ và nhạc lấy từ clip của 一叶子秋",
  "      https://www.douyin.com/video/7718711942433864930",
  "    -->",
  "    <script>",
  "      (() => {",
  '        "use strict";',
  "",
  script,
  "      })();",
  "    </script>",
  "",
  "    <!-- Dữ liệu nhúng để mở ngoại tuyến. Có thể thu gọn ba khối này. -->",
  ...media,
].join("\n");

const page = (await read("index.html"))
  .replace('    <link rel="stylesheet" href="style.css">', () => "    <style>\n" + css + "\n    </style>")
  .replace('    <script type="module" src="./src/main.js"></script>', () => inline);

await writeFile(join(root, "Noel-Sao-Bang.html"), page);
console.log("Đã đóng gói Noel-Sao-Bang.html");
