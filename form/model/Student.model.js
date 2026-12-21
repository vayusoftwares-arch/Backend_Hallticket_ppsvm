
import mongoose from "mongoose";

const formSchema = new mongoose.Schema(
    {
        fullName: {
            type: String,
            required: true,
            trim: true
        },

        className: {
            type: String,
            required: true
        },

        medium: {
            type: String,
            required: true
        },

        schoolName: {
            type: String,
            required: true,
            trim: true
        },

        address: {
            type: String,
            required: true
        },

        phone: {
            type: String,
            required: true,
            minlength: 10,
            maxlength: 10
        },

        email: {
            type: String,
            required: true,
            trim: true,
            lowercase: true
        }
    },
    {
        timestamps: true
    }
);

const form_model = mongoose.model("StudentForm", formSchema);

export default form_model;
