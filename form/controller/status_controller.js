import form_model from "../model/Student.model.js";

const TARGET_CLASSES = [6, 7, 8, 9, 10];

function extractClassNumber(className) {
  const match = String(className ?? "").match(/\b(5|6|7|8|9|10)\b/);
  return match ? Number(match[1]) : null;
}

function normalizeMedium(medium) {
  const m = String(medium ?? "").trim().toLowerCase();
  if (m.includes("guj")) return "gujarati";
  if (m.includes("eng")) return "english";
  return m;
}

class stats_controller {
  async getExamStats(req, res) {
    try {
      const rows = await form_model.aggregate([
        {
          $project: {
            ClassName: 1,
            Medium: 1,
          },
        },
      ]);

      const stats = {
        totalCandidates: rows.length,
        totalGujarati: 0,
        totalEnglish: 0,
        gujaratiByClass: {
          class6: 0,
          class7: 0,
          class8: 0,
          class9: 0,
          class10: 0,
        },
        englishByClass: {
          class6: 0,
          class7: 0,
          class8: 0,
          class9: 0,
          class10: 0,
        },
      };

      for (const row of rows) {
        const medium = normalizeMedium(row.Medium);
        const classNum = extractClassNumber(row.ClassName);

        if (medium === "gujarati") {
          stats.totalGujarati += 1;
          if (TARGET_CLASSES.includes(classNum)) {
            stats.gujaratiByClass[`class${classNum}`] += 1;
          }
        } else if (medium === "english") {
          stats.totalEnglish += 1;
          if (TARGET_CLASSES.includes(classNum)) {
            stats.englishByClass[`class${classNum}`] += 1;
          }
        }
      }

      return res.status(200).json({
        success: true,
        data: stats,
      });
    } catch (error) {
      console.error("Error in getExamStats:", error);
      return res.status(500).json({
        success: false,
        message: "Failed to fetch exam statistics",
        error: error.message,
      });
    }
  }
}

export default new stats_controller();