import FormRepository from "../repository/form_repo.js";

class form_controller {

    async formData(req, res) {
        try {

            const studentData = req.body;
            const phoneStatus = await FormRepository.checkPhone(studentData.Phone)
            if (phoneStatus) {
                return res.status(409).json({
                    success: false,
                    message: "Phone number already exists"
                });
            }
            const response = await FormRepository.createStudent(studentData);

            return res.status(201).json({
                success: true,
                message: "Student registration successful",
                data: response
            });

        }
        catch (error) {
            return res.status(500).json({
                success: false,
                message: "Oops something went wrong",
                error: error.message
            });
        }
    }
}

export default new form_controller();