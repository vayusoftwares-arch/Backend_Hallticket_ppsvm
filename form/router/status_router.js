import express from "express"
import stats_controller from "../controller/status_controller.js"

const status_router=express.Router()


status_router.get("/status",stats_controller.getExamStats)
export default status_router;
