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

const CACHED_LOGO_URL = toBase64DataUrl(path.join(process.cwd(), "public/slogo.png"));
const CACHED_SIGN_URL = toBase64DataUrl(path.join(process.cwd(), "public/stampSign.png"));

// Singleton browser reuse (no disk/PDF cache)
let browserPromise = null;

async function getBrowser() {
    if (browserPromise) {
        const browser = await browserPromise;
        if (browser.connected) return browser;
        browserPromise = null;
    }

    browserPromise = puppeteer
        .launch({
            headless: true,
            args: [
                "--no-sandbox",
                "--disable-setuid-sandbox",
                "--disable-dev-shm-usage",
                "--disable-gpu",
                "--no-zygote"
            ]
        })
        .then((browser) => {
            browser.on("disconnected", () => {
                browserPromise = null;
            });
            return browser;
        })
        .catch((err) => {
            browserPromise = null;
            throw err;
        });

    return browserPromise;
}

// Concurrency limit (max 2 PDFs rendered at once)
let activeJobs = 0;
const MAX_CONCURRENT = 2;
const waitQueue = [];

function acquireSlot() {
    if (activeJobs < MAX_CONCURRENT) {
        activeJobs++;
        return Promise.resolve();
    }
    return new Promise((resolve) => waitQueue.push(resolve));
}

function releaseSlot() {
    activeJobs--;
    const next = waitQueue.shift();
    if (next) {
        activeJobs++;
        next();
    }
}

// Inline SVG symbols (safe in headless Puppeteer PDFs)
const ICONS = {
    seat: `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 3h10v4H7z"/><path d="M5 7h14v9H5z"/><path d="M7 16v5M17 16v5"/></svg>`,
    calendar: `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>`,
    clock: `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>`,
    user: `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 3.6-6 8-6s8 2 8 6"/></svg>`,
    book: `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>`,
    globe: `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a15 15 0 0 1 0 18M12 3a15 15 0 0 0 0 18"/></svg>`,
    school: `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10l9-6 9 6-9 6-9-6z"/><path d="M7 12.5V18c0 1.5 2.2 2.5 5 2.5s5-1 5-2.5v-5.5"/></svg>`,
    phone: `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.6a2 2 0 0 1-.4 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.8.3 1.7.6 2.6.7a2 2 0 0 1 1.8 2.3z"/></svg>`,
    pin: `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s7-6.2 7-11.5a7 7 0 1 0-14 0C5 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>`,
    building: `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="3" width="16" height="18" rx="1"/><path d="M9 7h2M13 7h2M9 11h2M13 11h2M9 15h2M13 15h2"/></svg>`,
    info: `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 16v-4M12 8h.01"/></svg>`
};

function generateRows(rows) {
    return rows.map(([iconKey, label, value]) => `
        <tr>
            <th>
                <span class="th-inner">
                    ${ICONS[iconKey] || ""}
                    <span>${escapeHtml(label)}</span>
                </span>
            </th>
            <td>${escapeHtml(value)}</td>
        </tr>
    `).join("");
}

// ==========================================
// 3. EXAM INSTRUCTIONS
// ==========================================

const instructions = [
    {
        en: "Every candidate must carry their hall ticket during the examination.",
        gu: "દરેક પરીક્ષાર્થીએ પરીક્ષા દરમિયાન પોતાનું હોલ ટિકિટ સાથે રાખવું ફરજિયાત છે."
    },
    {
        en: "Candidates must report to the exam hall at least 30 minutes before the exam starts.",
        gu: "પરીક્ષાર્થીએ પરીક્ષા શરૂ થવાના ઓછામાં ઓછા ૩૦ મિનિટ પહેલાં પરીક્ષા ખંડમાં હાજર રહેવું."
    },
    {
        en: "Mobile phones, smartwatches, and other electronic devices are strictly prohibited inside the exam hall.",
        gu: "પરીક્ષા ખંડમાં મોબાઇલ ફોન, સ્માર્ટ વોચ અથવા અન્ય ઇલેક્ટ્રોનિક ઉપકરણો લાવવાની મનાઈ છે."
    },
    {
        en: "Any malpractice or cheating will result in disciplinary action as per the rules.",
        gu: "પરીક્ષામાં ગેરરીતિ કે નકલ કરતાં પકડાશે તો પરીક્ષાર્થી સામે નિયમ મુજબ કાર્યવાહી કરવામાં આવશે."
    },
    {
        en: "Carefully follow all instructions printed on the question paper during the exam.",
        gu: "પરીક્ષા દરમિયાન પ્રશ્નપત્રમાં આપેલી સૂચનાઓનું ધ્યાનપૂર્વક પાલન કરવું."
    },
    {
        en: "Do not leave the exam hall without permission from the teacher or invigilator.",
        gu: "પરીક્ષા દરમિયાન શિક્ષક કે નિરીક્ષકની પરવાનગી વિના પરીક્ષા ખંડ છોડવો નહીં."
    },
    {
        en: "Use only a blue or black ink pen for writing in the exam.",
        gu: "પરીક્ષામાં લખવા માટે માત્ર વાદળી અથવા કાળી શાહીવાળી પેનનો જ ઉપયોગ કરવો."
    }
];

function generateInstructions() {
    return instructions.map((item, index) => `
    <li>
      <span class="num">${index + 1}.</span>
      <span style="display:flex;flex-direction:column;gap:2px;">
        <span>${escapeHtml(item.en)}</span>
        <span>${escapeHtml(item.gu)}</span>
      </span>
    </li>
  `).join("");
}

// ==========================================
// 4. HALL TICKET HTML TEMPLATE
// ==========================================

function generateHallTicketHTML(student, logoUrl, signUrl, examTime) {

    const rows = [
        ["user", "Full Name", student.FullName],
        ["book", "Class", student.ClassName],
        ["globe", "Medium", student.Medium],
        ["school", "School Name", student.SchoolName],
        ["phone", "Phone", student.Phone],
        ["pin", "Address", student.Address],
        ["building", "Exam Center", EXAM_CENTER]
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

    .icon {
        width: 13px;
        height: 13px;
        flex-shrink: 0;
        display: inline-block;
        vertical-align: middle;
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
        font-size: 25px;
        font-weight: 700;
        line-height: 1.15;
        color: var(--navy);
    }

    .exam {
        margin: 4px 0 3px;
        font-size: 15px;
        font-weight: 700;
        line-height: 1.2;
        letter-spacing: 0.4px;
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
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 5px;
        font-size: 10px;
        font-weight: 700;
        color: var(--muted);
        text-align: center;
    }

    .seat-label .icon {
        color: var(--gold);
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

    .th-inner {
        display: inline-flex;
        align-items: center;
        gap: 7px;
    }

    .th-inner .icon {
        color: var(--gold);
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
        display: flex;
        align-items: center;
        gap: 6px;
        margin: 0 0 8px;
        font-size: 12px;
        font-weight: 700;
        color: var(--navy);
    }

    .inst-title .icon {
        color: var(--gold);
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
                    P.P. SAVANI VIDHYAMANDIR,VYARA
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
                    <div class="seat-label">${ICONS.seat}<span>SEAT NUMBER</span></div>
                    <div class="seat-val">
                        ${escapeHtml(student.SeatNumber)}
                    </div>
                </div>

                <div class="seat-item">
                    <div class="seat-label">${ICONS.calendar}<span>EXAM DATE</span></div>
                    <div class="seat-val">
                        ${escapeHtml(EXAM_DATE)}
                    </div>
                </div>

                <div class="seat-item">
                    <div class="seat-label">${ICONS.clock}<span>EXAM TIME</span></div>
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
                    ${ICONS.info}<span>Instructions (સૂચનાઓ):</span>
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

        let page;
        let slotAcquired = false;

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

            await acquireSlot();
            slotAcquired = true;

            // Generate HTML

            const html = generateHallTicketHTML(
                student,
                CACHED_LOGO_URL,
                CACHED_SIGN_URL,
                examTime
            );

            // Reuse Browser

            const browser = await getBrowser();

            page = await browser.newPage();

            // Load HTML

            await page.setContent(html, {
                waitUntil: "domcontentloaded",
                timeout: 30000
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

            if (page) {
                await page.close().catch(() => { });
            }

            if (slotAcquired) {
                releaseSlot();
            }

        }
    }
}

export default new download_controller();