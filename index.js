import express from "express"
import dotenv from "dotenv";
import cors from "cors"

import form_router from "./form/router/form_router.js";

dotenv.config();
const app=express();
app.use(cors({
    origin: "https://hallticketapp.vercel.app/"
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use("/ExamApi",form_router)

export default app