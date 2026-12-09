import { execSync } from "child_process";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, "..");

// Read questions from src/lib/assessmentQuestions.ts
const tsSource = fs.readFileSync(path.join(rootDir, "src/lib/assessmentQuestions.ts"), "utf8");
const match = tsSource.match(/export const HARDWARE_NETWORKING_QUESTIONS[^=]*=\s*(\[[\s\S]*?\n\]);/);
if (!match) {
  throw new Error("Could not find HARDWARE_NETWORKING_QUESTIONS");
}

const questions = new Function(`return ${match[1]}`)();

const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<title>Computer Hardware and Networking - Question & Answer Key</title>
<style>
  @page { size: A4; margin: 14mm 14mm; }
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif; color: #1e293b; font-size: 11px; line-height: 1.45; margin: 0; }
  .header { border-bottom: 2px solid #123A6B; padding-bottom: 8px; margin-bottom: 14px; }
  .header h1 { margin: 0; font-size: 16px; color: #123A6B; }
  .header p { margin: 3px 0 0; font-size: 11px; color: #475569; }
  .q-card { margin-bottom: 10px; padding: 8px 10px; border: 1px solid #e2e8f0; border-radius: 6px; page-break-inside: avoid; }
  .q-title { font-weight: 700; margin-bottom: 5px; color: #0f172a; }
  .q-sec { font-size: 9.5px; font-weight: 600; color: #64748b; text-transform: uppercase; margin-bottom: 2px; }
  .opts { display: grid; grid-template-columns: 1fr 1fr; gap: 4px 10px; }
  .opt { padding: 3px 6px; border-radius: 4px; border: 1px solid #e2e8f0; background: #f8fafc; }
  .opt.correct { background: #dcfce7; border-color: #16a34a; color: #14532d; font-weight: 700; }
</style>
</head>
<body>
  <div class="header">
    <h1>Computer Hardware and Networking — Question &amp; Answer Key</h1>
    <p>Total Questions: ${questions.length} &bull; Total Marks: ${questions.length * 2} (2 Marks Each) &bull; Correct answers are marked in green</p>
  </div>
  ${questions
    .map((q) => {
      const letters = ["A", "B", "C", "D"];
      return `<div class="q-card">
        <div class="q-sec">${q.section}</div>
        <div class="q-title">${q.number}. ${q.question}</div>
        <div class="opts">
          ${q.options
            .map(
              (opt, idx) =>
                `<div class="opt${idx === q.correctIndex ? " correct" : ""}">${letters[idx]}. ${opt}</div>`,
            )
            .join("")}
        </div>
      </div>`;
    })
    .join("\n")}
</body>
</html>`;

const htmlPath = path.join(rootDir, "scripts/_hw_networking_temp.html");
const pdfPath = path.join(rootDir, "Computer_Hardware_and_Networking_QA.pdf");
fs.writeFileSync(htmlPath, html, "utf8");

const chromePath = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
execSync(`"${chromePath}" --headless --disable-gpu --no-pdf-header-footer --print-to-pdf="${pdfPath}" "file://${htmlPath}"`, {
  stdio: "inherit",
});
fs.unlinkSync(htmlPath);
console.log("Generated PDF:", pdfPath);
