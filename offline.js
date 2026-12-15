import fs from "node:fs";
const files = fs.readdirSync("dist/assets");
const read = (ext) =>
  fs.readFileSync("dist/assets/" + files.find((x) => x.endsWith(ext)), "utf8");
const assets = Object.fromEntries(
  fs
    .readdirSync("public")
    .filter((x) => x.endsWith(".jpg"))
    .map((x) => [
      x.slice(0, -4),
      "data:image/jpeg;base64," +
        fs.readFileSync("public/" + x).toString("base64"),
    ]),
);
const html = fs
  .readFileSync("index.html", "utf8")
  .replace(
    /<script.*?<\/script>/s,
    () =>
      "<style>" +
      read(".css") +
      "</style><script>window.assets=" +
      JSON.stringify(assets) +
      '</script><script type="module">' +
      read(".js").replaceAll("</script", "<\\/script") +
      "</script>",
  );
fs.writeFileSync("Cosmos-AI.html", html);
