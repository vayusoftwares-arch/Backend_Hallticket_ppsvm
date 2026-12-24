
import mongoose from "mongoose";

const formSchema = new mongoose.Schema(
    {
        ExamTime:{
            type: String
        },
        SeatNumber: {
            type: String,
            unique: true,
            required: true
        },
        FullName: {
            type: String,
            required: true,
            trim: true
        },

        ClassName: {
            type: String,
            required: true
        },

        Medium: {
            type: String,
            required: true
        },

        SchoolName: {
            type: String,
            required: true,
            trim: true
        },

        Address: {
            type: String,
            required: true
        },

        Phone: {
            type: String,
            required: true,
            unique: true,
            minlength: 10,
            maxlength: 10
        },

        // Email: {
        //     type: String,
        //     required: true,
        //     trim: true,
        //     lowercase: true
        // }
    },
    {
        timestamps: true
    }
);

const form_model = mongoose.model("StudentForm", formSchema);

export default form_model;
