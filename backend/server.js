
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
require("dotenv").config({ path: __dirname + "/.env" });

const userRoutes = require("./routes/userRoutes");
const salaryRoutes = require("./routes/salaryRoutes");
const expenseRoutes = require("./routes/expenseRoutes");
const loanRoutes = require("./routes/loanRoutes");
const recurringExpenseRoutes = require("./routes/recurringExpenseRoutes");
const otherIncomeRoutes = require("./routes/otherIncomeRoutes");
const groupSavingsRoutes = require("./routes/groupSavingsRoutes");
const dashboardRoutes = require("./routes/dashboardRoutes");
const reportRoutes = require("./routes/reportRoutes");
const transactionRoutes = require("./routes/transactionRoutes");
const notificationRoutes = require("./routes/notificationRoutes");




const { startLoanReminderScheduler } = require("./services/loanReminderService");

const app = express();

app.use(cors());
app.use(express.json());

app.get("/", function (req, res) {
    res.send("Cresendo Backend is Running");
});

app.use("/api/user", userRoutes);
app.use("/api/salary", salaryRoutes);
app.use("/api/expense", expenseRoutes);
app.use("/api/loan", loanRoutes);
app.use("/api/other-income", otherIncomeRoutes);
app.use("/api/recurring-expense", recurringExpenseRoutes);
app.use("/api/group-savings", groupSavingsRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/report", reportRoutes);
app.use("/api/transaction", transactionRoutes);
app.use("/api/notification", notificationRoutes);

mongoose.connect(process.env.MONGO_URL)
    .then(function () {

        console.log("MongoDB Connected Successfully");

        startLoanReminderScheduler();

        app.listen(5000, function () {
            console.log("Cresendo Server running on port 5000");
        });

    })
    .catch(function (error) {
        console.log(error);
    });
