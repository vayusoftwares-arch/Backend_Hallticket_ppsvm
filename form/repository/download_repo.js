import form_model from "../model/Student.model.js"

class download_repo{
    async getStudentByPhone(phone) {
    return await form_model.findOne({
        Phone: phone
    });
}
}
export default new download_repo();