import form_model from "../model/Student.model.js";

class form_repository {

    async createStudent(studentData) {
        try {
            const response = await form_model.create(studentData);
            return response;
        }
        catch (error) {
            throw error;
        }
    }

}

export default new form_repository();