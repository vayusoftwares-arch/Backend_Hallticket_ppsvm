import ExcelJS from "exceljs";
import form_model from "../model/Student.model.js";

function buildFilter(query = {}) {
  const type = String(query.type || "all").toLowerCase();
  const medium = String(query.medium || "all").toLowerCase();
  const cls = query.class;
  const filter = {};

  if (type === "unmatched") {
    filter.$or = [
      { ClassName: { $in: [null, "", undefined] } },
      { Medium: { $in: [null, "", undefined] } },
    ];
    return filter;
  }

  if (medium === "gujarati" || medium === "english") {
    filter.Medium = new RegExp(`^${medium}$`, "i");
  }

  if (type === "class" && cls !== undefined && cls !== "") {
    const classNum = String(cls).trim();
    // Handles values like "5", "Class 5", "C5"
    filter.ClassName = new RegExp(`(^|\\s|c|class\\s*)${classNum}$`, "i");
  }

  return filter;
}

function buildFilename(query = {}) {
  const type = String(query.type || "all").toLowerCase();
  const medium = String(query.medium || "all").toLowerCase();
  const cls = query.class;

  if (type === "unmatched") return "unmatched-candidates.xlsx";
  if (type === "medium") return `${medium}-medium-candidates.xlsx`;
  if (type === "class") return `class-${cls}-${medium}-candidates.xlsx`;
  return "all-candidates.xlsx";
}

export async function exportStatusExcel(req, res) {
  try {
    console.log("EXPORT QUERY:", req.query);

    const filter = buildFilter(req.query);
    const candidates = await form_model
      .find(filter)
      .sort({ ClassName: 1, FullName: 1 })
      .lean();

    console.log("EXPORT FILTER:", filter, "FOUND:", candidates.length);

    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet("Candidates");

    worksheet.columns = [
      { header: "Sr No", key: "srNo", width: 10 },
      { header: "Seat Number", key: "SeatNumber", width: 18 },
      { header: "Full Name", key: "FullName", width: 28 },
      { header: "Class", key: "ClassName", width: 14 },
      { header: "Medium", key: "Medium", width: 14 },
      { header: "School Name", key: "SchoolName", width: 30 },
      { header: "Phone", key: "Phone", width: 16 },
      { header: "Exam Time", key: "ExamTime", width: 18 },
      { header: "Address", key: "Address", width: 34 },
    ];

    worksheet.getRow(1).font = { bold: true };

    candidates.forEach((item, index) => {
      worksheet.addRow({
        srNo: index + 1,
        SeatNumber: item.SeatNumber || "",
        FullName: item.FullName || "",
        ClassName: item.ClassName || "",
        Medium: item.Medium || "",
        SchoolName: item.SchoolName || "",
        Phone: item.Phone || "",
        ExamTime: item.ExamTime || "",
        Address: item.Address || "",
      });
    });

    const filename = buildFilename(req.query);

    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    );
    res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);

    const buffer = await workbook.xlsx.writeBuffer();
    return res.status(200).send(Buffer.from(buffer));
  } catch (err) {
    console.error("Export error:", err);
    return res.status(500).json({ message: "Excel export nahi ho paya." });
  }
}

export default exportStatusExcel;