import express from "express"
import form_controller from "../controller/form_controller.js"

const form_router=express.Router()


form_router.post("/form",form_controller.formData)
export default form_router;
