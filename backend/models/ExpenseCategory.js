const mongoose = require("mongoose");

// Custom expense categories created by each user

const expenseCategorySchema = new mongoose.Schema({

    userId: {
        type: String,
        required: true
    },

    name: {
        type: String,
        required: true,
        trim: true
    },

    // Lower-case copy of the name, used to block duplicates like "Rent" and "rent"
    nameLower: {
        type: String,
        required: true
    }

}, {
    timestamps: true
});

expenseCategorySchema.index({ userId: 1, nameLower: 1 }, { unique: true });

const ExpenseCategory = mongoose.model("ExpenseCategory", expenseCategorySchema);

module.exports = ExpenseCategory;
