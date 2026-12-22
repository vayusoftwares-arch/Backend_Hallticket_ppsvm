import mongoose from "mongoose";

const counterSchema = new mongoose.Schema({
    _id: {
        type: String,
        required: true
    },
    SeatNumber: {
        type: Number,
        default: 0
    }
});

const counter_model = mongoose.model("Counter", counterSchema);

export default counter_model;