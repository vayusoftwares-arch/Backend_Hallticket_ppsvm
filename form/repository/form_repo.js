import form_model from "../model/Student.model.js";
import counter_model from "../model/rollnumber.js";

class form_repository {

    async checkPhone(phone) {
        return await form_model.findOne({
            Phone: phone
        });
    }

    async createStudent(studentData) {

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

        const SeatNumber = `PPSVM-${String(counter.RollNumber+999).padStart(1, "0")}`;

        const response = await form_model.create({
            RollNumber: SeatNumber,
            FullName: studentData.FullName,
            ClassName: studentData.ClassName,
            Medium: studentData.Medium,
            SchoolName: studentData.SchoolName,
            Address: studentData.Address,
            Phone: studentData.Phone,
            Email: studentData.Email
        });

        return response;
    }
}

export default new form_repository();