
const path = require("path");

require("dotenv").config({
    path: path.join(__dirname, ".env")
});

const express = require("express");
const cors = require("cors");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const db = require("./db");

console.log(
    "JWT SECRET LOADED:",
    Boolean(process.env.JWT_SECRET)
);

const app = express();

app.use(cors(
    {origin: "https://task-buddy-frontend-y8id.onrender.com"}
));
app.use(express.json());

// VERIFY LOGIN TOKEN
const verifyToken = (req, res, next) => {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return res.status(401).json({
            message: "Please login first"
        });
    }

    const token = authHeader.split(" ")[1];

    try {
        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        req.user = decoded;
        next();

    } catch (error) {
        return res.status(401).json({
            message: "Invalid or expired token"
        });
    }
};

// REGISTER API
app.post("/api/register", (req, res) => {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
        return res.status(400).json({
            message: "All fields are required"
        });
    }

    if (password.length < 8) {
        return res.status(400).json({
            message: "Password must be at least 8 characters"
        });
    }

    const checkSql = "SELECT id FROM users WHERE email = ?";

    db.query(checkSql, [email.trim()], async (error, results) => {
        if (error) {
            return res.status(500).json({
                message: error.message
            });
        }

        if (results.length > 0) {
            return res.status(409).json({
                message: "Email already registered"
            });
        }

        try {
            const hashedPassword = await bcrypt.hash(password, 10);

            const insertSql =
                "INSERT INTO users (name, email, password) VALUES (?, ?, ?)";

            db.query(
                insertSql,
                [name.trim(), email.trim(), hashedPassword],
                (error, result) => {
                    if (error) {
                        return res.status(500).json({
                            message: error.message
                        });
                    }

                    res.status(201).json({
                        message: "Registration successful!",
                        userId: result.insertId
                    });
                }
            );

        } catch (error) {
            res.status(500).json({
                message: "Registration failed"
            });
        }
    });
});

// LOGIN API
app.post("/api/login", (req, res) => {
    const { email, password } = req.body;

    if (!email || !password) {
        return res.status(400).json({
            message: "Email and password are required"
        });
    }

    const sql = "SELECT * FROM users WHERE email = ?";

    db.query(sql, [email.trim()], async (error, results) => {
        if (error) {
            console.log("LOGIN SQL ERROR:", error.message);
            console.log("ERROR CODE:", error.code);
            console.log("SQL STATE:", error.sqlState);

            return res.status(500).json({
                message: "Database error"
            });
        }

        if (results.length === 0) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        const user = results[0];

        try {
            const isMatch = await bcrypt.compare(
                password,
                user.password
            );

            if (!isMatch) {
                return res.status(401).json({
                    message: "Invalid email or password"
                });
            }

            const token = jwt.sign(
                {
                    id: user.id,
                    email: user.email
                },
                process.env.JWT_SECRET,
                {
                    expiresIn: "1d"
                }
            );

            return res.json({
                message: "Login successful!",
                token: token,
                user: {
                    id: user.id,
                    name: user.name,
                    email: user.email
                }
            });

        } catch (error) {
            console.log("Login error:", error);

            return res.status(500).json({
                message: "Login failed"
            });
        }
    });
});

// ADD TASK API
app.post("/api/tasks", verifyToken, (req, res) => {
    const { title } = req.body;

    if (!title || !title.trim()) {
        return res.status(400).json({
            message: "Task title is required"
        });
    }

    const sql =
        "INSERT INTO tasks (title, completed, user_id) VALUES (?, 0, ?)";

    db.query(
        sql,
        [title.trim(), req.user.id],
        (error, result) => {
            if (error) {
                console.log("ADD TASK SQL ERROR:", {
                    message: error.message,
                    code: error.code,
                    errno: error.errno,
                    sqlState: error.sqlState,
                    fatal: error.fatal
                });

                return res.status(500).json({
                    error: error.message
                });
            }

            res.status(201).json({
                id: result.insertId,
                title: title.trim(),
                completed: false,
                user_id: req.user.id
            });
        }
    );
});

// GET TASKS API
app.get("/api/tasks", verifyToken, (req, res) => {
    const sql =
        "SELECT * FROM tasks WHERE user_id = ? ORDER BY id DESC";

    db.query(sql, [req.user.id], (error, results) => {
        if (error) {
            return res.status(500).json({
                error: error.message
            });
        }

        res.json(results);
    });
});

// UPDATE TASK API
app.put("/api/tasks/:id", verifyToken, (req, res) => {
    const { completed } = req.body;
    const { id } = req.params;

    if (typeof completed !== "boolean") {
        return res.status(400).json({
            message: "Valid completed status is required"
        });
    }

    const sql =
        "UPDATE tasks SET completed = ? WHERE id = ? AND user_id = ?";

    db.query(
        sql,
        [completed, id, req.user.id],
        (error, result) => {
            if (error) {
                return res.status(500).json({
                    error: error.message
                });
            }

            if (result.affectedRows === 0) {
                return res.status(404).json({
                    message: "Task not found"
                });
            }

            res.json({
                message: "Task updated successfully!"
            });
        }
    );
});

// DELETE ONE TASK API
app.delete("/api/tasks/:id", verifyToken, (req, res) => {
    const sql =
        "DELETE FROM tasks WHERE id = ? AND user_id = ?";

    db.query(
        sql,
        [req.params.id, req.user.id],
        (error, result) => {
            if (error) {
                return res.status(500).json({
                    error: error.message
                });
            }

            if (result.affectedRows === 0) {
                return res.status(404).json({
                    message: "Task not found"
                });
            }

            res.json({
                message: "Task deleted successfully!"
            });
        }
    );
});

// DELETE ALL TASKS API
app.delete("/api/tasks", verifyToken, (req, res) => {
    const sql = "DELETE FROM tasks WHERE user_id = ?";

    db.query(sql, [req.user.id], (error, result) => {
        if (error) {
            return res.status(500).json({
                error: error.message
            });
        }

        res.json({
            message: "All your tasks deleted successfully!"
        });
    });
});

// TEST API
app.get("/", (req, res) => {
    res.send("TaskBuddy Backend is running!");
});

app.get("/api/test", (req, res) => {
    res.json({
        message: "Backend connected successfully!"
    });
});

// START SERVER
const PORT = 5000;
const HOST = "0.0.0.0";

app.listen(PORT, HOST, () => {
    console.log(`Server running on port ${PORT}`);
});