import express from "express"
import dotenv from "dotenv";
import cors from "cors"

import form_router from "./form/router/form_router.js";
import download_router from "./form/router/download_router.js"
import syllabus_router from "./form/router/syllabus_router.js"
import status_router from "./form/router/status_router.js"
import statusRoutes from "./form/router/exceldata.routes.js"
dotenv.config();
const vercelPath=process.env.VEREL_PATH
const app=express();
app.use(cors({
    origin:[
    "http://localhost:3000",
    vercelPath
    ]
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use("/ExamApi",form_router)
app.use("/ExamApi",download_router)
app.use("/ExamApi",syllabus_router)
app.use("/ExamApi",status_router)
app.use("/ExamApi",statusRoutes);
export default app