
const mongoose = require("mongoose");

const salarySchema = new mongoose.Schema({

    userId: {
        type: String,
        required: true
    },

    amount: {
        type: Number,
        required: true
    },

    date: {
        type: Date,
        required: true
    },

    description: {
        type: String
    }

}, {
    timestamps: true
});

const Salary = mongoose.model("Salary", salarySchema);

module.exports = Salary;
