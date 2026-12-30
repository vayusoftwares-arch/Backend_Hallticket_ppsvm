import express from "express"
import exportStatusExcel from "../controller/statusExport.controller.js";
const Excelrouter = express.Router();

// Aapka existing GET /status yahan hoga
Excelrouter.get("/export", exportStatusExcel);

export default Excelrouter