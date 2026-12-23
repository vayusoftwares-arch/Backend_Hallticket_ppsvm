import fs from "fs";
import path from "path";
import puppeteer from "puppeteer";
import download_repo from "../repository/download_repo.js";

// ==========================================
// 1. EXAM CONFIGURATION
// ==========================================

const EXAM_DATE = "31/01/2027";
const EXAM_CENTER = "P.P.SAVANI VIDHYAMANDIR (KATGADH)";

function getExamTime(student) {
  if (student?.ExamTime) return student.ExamTime;

  const num = Number(String(student?.SeatNumber ?? "").replace(/\D/g, ""));
  if (!Number.isFinite(num) || num <= 0) return "10:00 AM";

  return num <= 1400 ? "8:00 AM" : "10:00 AM";
}

// ==========================================
// 2. COMMON HELPER FUNCTIONS
// ==========================================

function escapeHtml(value) {
    return String(value ?? "-")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
}

function toBase64DataUrl(filePath, mime = "image/png") {
  if (!fs.existsSync(filePath)) return null;

  const base64 = fs.readFileSync(filePath).toString("base64");

  return `data:${mime};base64,${base64}`;
}

function generateRows(rows) {
  return rows.map(([label, value]) => `
        <tr>
            <th>${escapeHtml(label)}</th>
            <td>${escapeHtml(value)}</td>
        </tr>
    `).join("");
}

// ==========================================
// 3. EXAM INSTRUCTIONS
// ==========================================

const instructions = [
  "દરેક પરીક્ષાર્થીએ પરીક્ષા દરમિયાન પોતાનું હોલ ટિકિટ સાથે રાખવું ફરજિયાત છે.",
  "પરીક્ષાર્થીએ પરીક્ષા શરૂ થવાના ઓછામાં ઓછા ૩૦ મિનિટ પહેલાં પરીક્ષા ખંડમાં હાજર રહેવું.",
  "પરીક્ષા ખંડમાં મોબાઇલ ફોન, સ્માર્ટ વોચ અથવા અન્ય ઇલેક્ટ્રોનિક ઉપકરણો લાવવાની મનાઈ છે.",
  "પરીક્ષામાં ગેરરીતિ કે નકલ કરતાં પકડાશે તો પરીક્ષાર્થી સામે નિયમ મુજબ કાર્યવાહી કરવામાં આવશે.",
  "પરીક્ષા દરમિયાન પ્રશ્નપત્રમાં આપેલી સૂચનાઓનું ધ્યાનપૂર્વક પાલન કરવું.",
  "પરીક્ષા દરમિયાન શિક્ષક કે નિરીક્ષકની પરવાનગી વિના પરીક્ષા ખંડ છોડવો નહીં.",
  "પરીક્ષામાં લખવા માટે માત્ર વાદળી અથવા કાળી શાહીવાળી પેનનો જ ઉપયોગ કરવો."
];

function generateInstructions() {
  return instructions.map((item, index) => `
        <li>
            <span class="num">${index + 1}.</span>
            <span>${escapeHtml(item)}</span>
        </li>
    `).join("");
}

// ==========================================
// 4. HALL TICKET HTML TEMPLATE
// ==========================================

function generateHallTicketHTML(student, logoUrl, signUrl, examTime) {

  const rows = [
    ["Full Name", student.FullName],
    ["Class", student.ClassName],
    ["Medium", student.Medium],
    ["School Name", student.SchoolName],
    ["Phone", student.Phone],
    ["Email", student.Email],
    ["Address", student.Address],
    ["Exam Center", EXAM_CENTER]
  ];

  return `<!DOCTYPE html>
<html lang="gu">

<head>
<meta charset="UTF-8" />

<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />

<link href="https://fonts.googleapis.com/css2?family=Noto+Sans+Gujarati:wght@400;600;700&display=swap" rel="stylesheet" />

<style>

    :root {
        --navy: #13294B;
        --gold: #C59B27;
        --white: #FFFFFF;
        --background: #FAF8F2;
        --border: #CBD5E1;
        --text: #1A1F2C;
        --muted: #5A6577;
        --light: #F4F6FA;
    }

    * {
        box-sizing: border-box;
        font-family: "Noto Sans Gujarati", "Nirmala UI", "Shruti", sans-serif;
    }

    @page {
        size: A4;
        margin: 12mm;
    }

    html, body {
        width: 100%;
        height: 100%;
        margin: 0;
        padding: 0;
        background: var(--background);
        color: var(--text);
    }

    .frame {
        width: 100%;
        height: 273mm;
        padding: 14px;
        border: 4px solid var(--navy);
        outline: 1.5px solid var(--gold);
        outline-offset: -9px;
        display: flex;
        flex-direction: column;
        overflow: hidden;
    }

    /* Header */

    .header {
        display: flex;
        align-items: center;
        gap: 16px;
        padding: 12px 16px;
        background: var(--white);
        border: 1px solid var(--border);
        border-bottom: 5px solid var(--navy);
    }

    .logo,
    .logo-fallback {
        width: 88px;
        height: 88px;
        flex-shrink: 0;
    }

    .logo {
        object-fit: contain;
    }

    .logo-fallback {
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 20px;
        font-weight: 700;
        color: var(--navy);
    }

    .header-text {
        flex: 1;
        text-align: center;
    }

    .school {
        margin: 0;
        font-size: 19px;
        font-weight: 700;
        color: var(--navy);
    }

    .exam {
        margin: 3px 0;
        font-size: 11px;
        font-weight: 700;
        color: var(--gold);
    }

    .ht-badge {
        display: inline-block;
        margin: 4px 0 3px;
        padding: 2px 16px;
        font-size: 13px;
        font-weight: 700;
        letter-spacing: 1.5px;
        color: var(--navy);
        background: var(--background);
        border: 1.5px solid var(--gold);
        border-radius: 3px;
    }

    .sub {
        margin: 0;
        font-size: 9.5px;
        color: var(--muted);
    }

    /* Seat Number, Date and Time */

    .seat-box {
        margin-top: 12px;
        padding: 10px 14px;
        background: var(--white);
        border: 1.5px solid var(--gold);
        border-left: 6px solid var(--navy);
    }

    .seat-details {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 10px;
    }

    .seat-item {
        flex: 1;
        text-align: center;
    }

    .seat-label {
        font-size: 10px;
        font-weight: 700;
        color: var(--muted);
        text-align: center;
    }

    .seat-val,
    .seat-val-small {
        font-size: 18px;
        font-weight: 700;
        color: var(--navy);
        text-align: center;
        line-height: 1.3;
    }

    /* Student Details Table */

    table {
        width: 100%;
        margin-top: 12px;
        border-collapse: collapse;
        background: var(--white);
    }

    th, td {
        padding: 9px 12px;
        border: 1px solid var(--border);
        font-size: 12px;
        text-align: left;
        vertical-align: top;
        word-break: break-word;
    }

    th {
        width: 28%;
        font-weight: 700;
        color: var(--navy);
        border-right: 2px solid var(--gold);
    }

    tr:nth-child(even) td {
        background: var(--light);
    }

    /* Instructions */

    .below-table {
        flex: 1;
        min-height: 0;
        margin-top: 12px;
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        gap: 12px;
        break-inside: avoid;
    }

    .inst-area {
        flex: 1;
        min-height: 0;
        padding: 12px 14px;
        display: flex;
        flex-direction: column;
        background: var(--white);
        border: 1px solid var(--border);
        border-left: 4px solid var(--navy);
    }

    .inst-title {
        margin: 0 0 8px;
        font-size: 12px;
        font-weight: 700;
        color: var(--navy);
    }

    .inst-list {
        flex: 1;
        margin: 0;
        padding: 0;
        display: flex;
        flex-direction: column;
        justify-content: space-evenly;
        list-style: none;
    }

    .inst-list li {
        display: flex;
        align-items: flex-start;
        gap: 8px;
        font-size: 11px;
        line-height: 1.45;
        color: var(--text);
    }

    .num {
        flex-shrink: 0;
        font-weight: 700;
        color: var(--navy);
    }

    /* Signatures */

    .sigs {
        display: flex;
        justify-content: space-between;
        align-items: flex-end;
        padding-top: 10px;
        background: var(--background);
        border-top: 1px solid var(--border);
    }

    .sig {
        width: 225px;
        font-size: 11px;
        text-align: center;
    }

    .sig img {
        display: block;
        max-width: 210px;
        max-height: 82px;
        margin: 0 auto 4px;
        object-fit: contain;
    }

    .line {
        padding-top: 4px;
        border-top: 1px solid var(--navy);
    }

</style>
</head>

<body>

    <div class="frame">

        <!-- Header -->

        <div class="header">

            ${logoUrl
      ? `<img class="logo" src="${logoUrl}" alt="Logo" />`
      : `<div class="logo-fallback">PPSV</div>`
    }

            <div class="header-text">

                <p class="school">
                    P.P. SAVANI VIDHYAMANDIR
                </p>

                <p class="exam">
                    TAPI TALLENT SEARCH EXAMINATION-2026-2027
                </p>

                <div class="ht-badge">
                    HALL TICKET
                </div>

                <p class="sub">
                    Examination Admit Card • Present this copy at the exam center
                </p>

            </div>

        </div>

        <!-- Exam Details -->

        <div class="seat-box">

            <div class="seat-details">

                <div class="seat-item">
                    <div class="seat-label">SEAT NUMBER</div>
                    <div class="seat-val">
                        ${escapeHtml(student.SeatNumber)}
                    </div>
                </div>

                <div class="seat-item">
                    <div class="seat-label">EXAM DATE</div>
                    <div class="seat-val">
                        ${escapeHtml(EXAM_DATE)}
                    </div>
                </div>

                <div class="seat-item">
                    <div class="seat-label">EXAM TIME</div>
                    <div class="seat-val">
                        ${escapeHtml(examTime)}
                    </div>
                </div>

            </div>

        </div>

        <!-- Student Information -->

        <table>
            ${generateRows(rows)}
        </table>

        <!-- Instructions -->

        <div class="below-table">

            <div class="inst-area">

                <p class="inst-title">
                    સૂચનાઓ (Instructions):
                </p>

                <ul class="inst-list">
                    ${generateInstructions()}
                </ul>

            </div>

            <!-- Signatures -->

            <div class="sigs">

                <div class="sig">
                    <div class="line">
                        Candidate Signature
                    </div>
                </div>

                <div class="sig">

                    ${signUrl ? `<img src="${signUrl}" alt="Seal" />` : ""}

                    <div class="line">
                        Principal / Controller Seal
                    </div>

                </div>

            </div>

        </div>

    </div>

</body>
</html>`;
}

// ==========================================
// 5. DOWNLOAD CONTROLLER
// ==========================================

class download_controller {

  async candidatePhone(req, res) {

    let browser;

    try {

      // Phone Validation

      const phone = String(req.body?.Phone ?? "").trim();

      if (!/^\d{10}$/.test(phone)) {
        return res.status(400).json({
          success: false,
          message: "Valid 10 digit phone number required"
        });
      }

      // Find Student

      const student = await download_repo.getStudentByPhone(phone);

      if (!student) {
        return res.status(404).json({
          success: false,
          message: "Student not found"
        });
      }

      const examTime = getExamTime(student);

      // Load Images

      const logoUrl = toBase64DataUrl(
        path.resolve("public/slogo.png")
      );

      const signUrl = toBase64DataUrl(
        path.resolve("public/stampSign.png")
      );

      // Generate HTML

      const html = generateHallTicketHTML(
        student,
        logoUrl,
        signUrl,
        examTime
      );

      // Launch Browser

      browser = await puppeteer.launch({
        headless: true,
        args: [
          "--no-sandbox",
          "--disable-setuid-sandbox"
        ]
      });

      const page = await browser.newPage();

      // Load HTML

      await page.setContent(html, {
        waitUntil: "domcontentloaded",
        timeout: 60000
      });

      // Generate PDF

      const pdfBuffer = await page.pdf({
        format: "A4",
        printBackground: true,
        preferCSSPageSize: true
      });

      // Send PDF

      res.setHeader(
        "Content-Type",
        "application/pdf"
      );

      res.setHeader(
        "Content-Disposition",
        `attachment; filename="HallTicket_${student.SeatNumber || phone}.pdf"`
      );

      return res.send(pdfBuffer);

    } catch (error) {

      console.log("Download PDF Error:", error);

      if (!res.headersSent) {
        return res.status(500).json({
          success: false,
          message: "Unable to generate Hall Ticket"
        });
      }

      res.destroy(error);

    } finally {

      if (browser) {
        await browser.close().catch(() => { });
      }

    }
  }
}

export default new download_controller();