import form_model from "../model/Student.model.js";
import counter_model from "../model/rollnumber.js";

class form_repository {

    async checkPhone(phone) {
        return await form_model.findOne({
            Phone: phone
        });
    }

    async createStudent(studentData) {

        try {
            const counter = await counter_model.findByIdAndUpdate(
                "studentRollNumber",
                {
                    $inc: { SeatNumber: 1 }
                },
                {
                    returnDocument: "after",
                    upsert: true,
                    setDefaultsOnInsert: true
                }
            );
            const serialNumber = counter.SeatNumber; // 1, 2, 3...
            const SeatNumber = `PPSVM-${counter.SeatNumber + 999}`;
            const ExamTime = serialNumber <= 1400 ? "8:00 AM" : "10:00 AM";
            console.log("Generated SeatNumber:", SeatNumber);

            const response = await form_model.create({
                ExamTime,
                SeatNumber,
                FullName: studentData.FullName,
                ClassName: studentData.ClassName,
                Medium: studentData.Medium,
                SchoolName: studentData.SchoolName,
                Address: studentData.Address,
                Phone: studentData.Phone,
                Email: studentData.Email
            });

            console.log("Student Saved:", response);

            return response;

        } catch (error) {
            throw error;
        }
    }
}

export default new form_repository();