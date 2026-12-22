import express from "express"
import download_controller from "../controller/download_controller.js"

const download_router=express.Router()


download_router.post("/download",download_controller.candidatePhone)
export default download_router;
