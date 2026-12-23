import express from "express"
import syllabus_controller from "../controller/syllabus_controller.js"
const syllabus_router=express.Router()


syllabus_router.post("/syllabus",syllabus_controller.findeStudents)
export default syllabus_router;
