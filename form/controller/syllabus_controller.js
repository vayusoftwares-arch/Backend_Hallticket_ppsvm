import FormRepository from "../repository/form_repo.js";

class syllabus_controller {
    async findeStudents(req, res) {
        try {
            const rawPhone = req.body?.Phone ?? req.body?.phone ?? "";
            const phone = String(rawPhone).replace(/\D/g, "").trim();

            if (phone.length !== 10) {
                return res.status(400).json({
                    success: false,
                    message: "Please enter a valid 10-digit mobile number"
                });
            }

            const phoneStatus = await FormRepository.checkPhone(phone);
            if (!phoneStatus) {
                return res.status(404).json({
                    success: false,
                    message: "Sorry Phone Number Not Registered"
                });
            }

            return res.status(200).json({
                success: true,
                data: phoneStatus
            });
        } catch (error) {
            return res.status(500).json({
                success: false,
                message: "Oops something went wrong",
                error: error.message
            });
        }
    }
}

export default new syllabus_controller();