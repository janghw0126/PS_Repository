const fs = require("fs");
const path = require("path");
const filePath =
  process.platform === "linux"
    ? "/dev/stdin"
    : path.join(__dirname, "input.txt");
const input = fs.readFileSync(filePath).toString().trim();

const arr = input.trim();
const result = [];

for (let i = 97; i <= 122; i++) {
  const target = String.fromCharCode(i);
  let count = 0;
  for (const char of arr) {
    if (char === target) count++;
  }
  result.push(count);
}

console.log(result.join(" "));
