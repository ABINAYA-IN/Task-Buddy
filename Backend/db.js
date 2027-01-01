const mysql = require("mysql2");

const db = mysql.createPool({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT) || 4000,
    user: process.env.DB_USERNAME,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,

    ssl: {
        minVersion: "TLSv1.2",
        rejectUnauthorized: true
    },

    // TCP KeepAlive settings
    enableKeepAlive: true,
    keepAliveInitialDelay: 10000,

    // Connection pool settings
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

// Test database connection
db.getConnection((error, connection) => {
    if (error) {
        console.log("TiDB connection failed:", error.message);
    } else {
        console.log("TiDB Cloud connected successfully!");
        connection.release();
    }
});

module.exports = db;
