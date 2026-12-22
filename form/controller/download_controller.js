import fs from "fs";
import path from "path";
import puppeteer from "puppeteer";
import download_repo from "../repository/download_repo.js";

function toBase64DataUrl(filePath, mime = "image/png") {
    if (!fs.existsSync(filePath)) return null;
    const base64 = fs.readFileSync(filePath).toString("base64");
    return `data:${mime};base64,${base64}`;
}

function escapeHtml(value) {
    return String(value ?? "-")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
}

class download_controller {
    async candidatePhone(req, res) {
        let browser;
        try {
            const { Phone } = req.body;

            if (!Phone || !/^\d{10}$/.test(Phone)) {
                return res.status(400).json({
                    success: false,
                    message: "Valid 10 digit phone number required"
                });
            }

            const student = await download_repo.getStudentByPhone(Phone);

            if (!student) {
                return res.status(404).json({
                    success: false,
                    message: "Student not found"
                });
            }

            const logoUrl = toBase64DataUrl(path.resolve("public/slogo.png"), "image/png");
            const signUrl = toBase64DataUrl(path.resolve("public/stampSign.png"), "image/png");

            const rows = [
                ["Full Name", student.FullName],
                ["Class", student.ClassName],
                ["Medium", student.Medium],
                ["School Name", student.SchoolName],
                ["Phone", student.Phone],
                ["Email", student.Email],
                ["Address", student.Address],
                ["Exam Center", "P.P.SAVANI VIDHYAMANDIR (KATHGAD)"]
            ];

            const rowsHtml = rows
                .map(
                    ([label, val]) => `
                    <tr>
                        <th>${escapeHtml(label)}</th>
                        <td>${escapeHtml(val)}</td>
                    </tr>`
                )
                .join("");

            const instructions = [
                "દરેક પરીક્ષાર્થીએ પરીક્ષા દરમિયાન પોતાનું હોલ ટિકિટ સાથે રાખવું ફરજિયાત છે.",
                "પરીક્ષાર્થીએ પરીક્ષા શરૂ થવાના ઓછામાં ઓછા ૩૦ મિનિટ પહેલાં પરીક્ષા ખંડમાં હાજર રહેવું.",
                "પરીક્ષા ખંડમાં મોબાઇલ ફોન, સ્માર્ટ વોચ અથવા અન્ય ઇલેક્ટ્રોનિક ઉપકરણો લાવવાની મનાઈ છે.",
                "પરીક્ષામાં ગેરરીતિ કે નકલ કરતાં પકડાશે તો પરીક્ષાર્થી સામે નિયમ મુજબ કાર્યવાહી કરવામાં આવશે.",
                "પરીક્ષાર્થીએ પ્રશ્નપત્રમાં આપેલી સૂચનાઓનું ધ્યાનપૂર્વક પાલન કરવું.",
                "પરીક્ષા દરમિયાન શિક્ષક કે નિરીક્ષકની પરવાનગી વિના પરીક્ષા ખંડ છોડવો નહીં.",
                "પરીક્ષાર્થીએ પરીક્ષામાં લખવા માટે માત્ર વાદળી અથવા કાળી શાહીવાળી પેનનો જ ઉપયોગ કરવો."
            ];

            const instructionsHtml = instructions
                .map(
                    (item, idx) =>
                        `<li><span class="num">${idx + 1}.</span><span>${escapeHtml(item)}</span></li>`
                )
                .join("");

            const html = `<!DOCTYPE html>
<html lang="gu">
<head>
<meta charset="UTF-8" />
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link href="https://fonts.googleapis.com/css2?family=Noto+Sans+Gujarati:wght@400;600;700&display=swap" rel="stylesheet" />
<style>
  @page { size: A4; margin: 12mm; }
  * {
    box-sizing: border-box;
    font-family: "Noto Sans Gujarati", "Nirmala UI", "Shruti", sans-serif;
  }
  html, body {
    margin: 0;
    padding: 0;
    width: 100%;
    height: 100%;
    background: #FAF8F2;
    color: #1A1F2C;
  }
  .frame {
    width: 100%;
    height: 273mm;
    border: 4px solid #13294B;
    outline: 1.5px solid #C59B27;
    outline-offset: -9px;
    padding: 14px;
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }
  .header {
    display: flex;
    align-items: center;
    gap: 16px;
    background: #FFFFFF;
    border: 1px solid #CBD5E1;
    border-bottom: 5px solid #13294B;
    padding: 12px 16px;
  }
  .logo {
    width: 88px;
    height: 88px;
    object-fit: contain;
    flex-shrink: 0;
  }
  .logo-fallback {
    width: 88px;
    height: 88px;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 20px;
    font-weight: 700;
    color: #13294B;
    flex-shrink: 0;
  }
  .header-text {
    flex: 1;
    text-align: center;
  }
  .school {
    font-size: 19px;
    font-weight: 700;
    color: #13294B;
    margin: 0;
  }
  .exam {
    font-size: 11px;
    font-weight: 700;
    color: #C59B27;
    margin: 3px 0;
  }
  .ht-badge {
    display: inline-block;
    margin: 4px 0 3px;
    padding: 2px 16px;
    font-size: 13px;
    font-weight: 700;
    letter-spacing: 1.5px;
    color: #13294B;
    background: #FAF8F2;
    border: 1.5px solid #C59B27;
    border-radius: 3px;
  }
  .sub {
    font-size: 9.5px;
    color: #5A6577;
    margin: 0;
  }
  .seat-box {
    margin-top: 12px;
    background: #FFFFFF;
    border: 1.5px solid #C59B27;
    border-left: 6px solid #13294B;
    padding: 8px 14px;
  }
  .seat-label {
    font-size: 10px;
    font-weight: 700;
    color: #5A6577;
  }
  .seat-val {
    font-size: 20px;
    font-weight: 700;
    color: #13294B;
  }
  table {
    width: 100%;
    border-collapse: collapse;
    margin-top: 12px;
    background: #FFFFFF;
  }
  th, td {
    border: 1px solid #CBD5E1;
    padding: 9px 12px;
    font-size: 12px;
    text-align: left;
    vertical-align: top;
    word-break: break-word;
  }
  th {
    width: 28%;
    background: #FFFFFF;
    color: #13294B;
    font-weight: 700;
    border-right: 2px solid #C59B27;
  }
  tr:nth-child(even) td {
    background: #F4F6FA;
  }
  .below-table {
    flex: 1;
    margin-top: 12px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    gap: 12px;
    break-inside: avoid;
  }
  .inst-area {
    flex: 1;
    background: #FFFFFF;
    border: 1px solid #CBD5E1;
    border-left: 4px solid #13294B;
    padding: 12px 14px;
    display: flex;
    flex-direction: column;
  }
  .inst-title {
    margin: 0 0 8px 0;
    font-size: 12px;
    font-weight: 700;
    color: #13294B;
  }
  .inst-list {
    flex: 1;
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    justify-content: space-evenly;
  }
  .inst-list li {
    display: flex;
    align-items: flex-start;
    gap: 8px;
    font-size: 11px;
    line-height: 1.45;
    color: #1A1F2C;
  }
  .num {
    font-weight: 700;
    color: #13294B;
    flex-shrink: 0;
  }
  .sigs {
    display: flex;
    justify-content: space-between;
    align-items: flex-end;
    padding-top: 10px;
    border-top: 1px solid #CBD5E1;
    background: #FAF8F2;
  }
  .sig {
    width: 225px;
    text-align: center;
    font-size: 11px;
  }
  .sig img {
    max-height: 82px;
    max-width: 210px;
    object-fit: contain;
    display: block;
    margin: 0 auto 4px;
  }
  .line {
    border-top: 1px solid #13294B;
    padding-top: 4px;
  }
</style>
</head>
<body>
  <div class="frame">
    <div>
      <div class="header">
        ${logoUrl
                    ? `<img class="logo" src="${logoUrl}" alt="Logo" />`
                    : `<div class="logo-fallback">PPSV</div>`
                }
        <div class="header-text">
          <p class="school">P.P. SAVANI VIDHYAMANDIR</p>
          <p class="exam">TAPI TALLENT SEARCH EXAMINATION-2026-2027</p>
          <div class="ht-badge">HALL TICKET</div>
          <p class="sub">Examination Admit Card • Present this copy at the exam center</p>
        </div>
      </div>

      <div class="seat-box">
        <div class="seat-label">SEAT NUMBER</div>
        <div class="seat-val">${escapeHtml(student.SeatNumber)}</div>
      </div>

      <table>${rowsHtml}</table>
    </div>

    <div class="below-table">
      <div class="inst-area">
        <p class="inst-title">સૂચનાઓ (Instructions):</p>
        <ul class="inst-list">${instructionsHtml}</ul>
      </div>

      <div class="sigs">
        <div class="sig">
          <div class="line">Candidate Signature</div>
        </div>
        <div class="sig">
          ${signUrl ? `<img src="${signUrl}" alt="Seal" />` : ""}
          <div class="line">Principal / Controller Seal</div>
        </div>
      </div>
    </div>
  </div>
</body>
</html>`;
            console.log("Puppeteer Cache:", puppeteer.configuration.cacheDirectory);
            console.log("Chrome Path:", puppeteer.executablePath());
            browser = await puppeteer.launch({
                headless: true,
                args: ["--no-sandbox", "--disable-setuid-sandbox"]
            });

            const page = await browser.newPage();
            await page.setContent(html, { waitUntil: "networkidle0" });
            const pdfBuffer = await page.pdf({
                format: "A4",
                printBackground: true,
                preferCSSPageSize: true
            });

            res.setHeader("Content-Type", "application/pdf");
            res.setHeader(
                "Content-Disposition",
                `attachment; filename="HallTicket_${student.SeatNumber || Phone}.pdf"`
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