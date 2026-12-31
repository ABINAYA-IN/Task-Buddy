const mysql = require("mysql2");

const db = mysql.createConnection({
    host: "localhost",
    user: "root",
    password: "Vimalraj",
    database: "taskbuddy"
});

db.connect((error) => {
    if (error) {
        console.log("MySQL connection failed:", error.message);
    } else {
        console.log("MySQL connected successfully!");
    }
});

module.exports = db;