const fs = require("fs");
const path = require("path");
const filePath =
  process.platform === "linux"
    ? "/dev/stdin"
    : path.join(__dirname, "input.txt");
const N = fs.readFileSync(filePath).toString().trim();

for (let i = 0; i < N; i++) {
  console.log(" ".repeat(i) + "*".repeat(2 * N - 2 * i - 1));
}

for (let i = 1; i < N; i++) {
  console.log(" ".repeat(N - 1 - i) + "*".repeat(2 * i + 1));
}
