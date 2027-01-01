import React, { useState, useEffect } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import "./App.css";

// API connection
const api = axios.create({
    baseURL: "https://task-buddy-tqwe.onrender.com/api/dashboard",
});

// Automatically attach login token
api.interceptors.request.use((config) => {
    const token = localStorage.getItem("token");

    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
});

function Dashboard() {
    const navigate = useNavigate();

    const [task, setTask] = useState("");
    const [tasks, setTasks] = useState([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    // Load logged-in user's tasks
    useEffect(() => {
        const token = localStorage.getItem("token");

        if (!token) {
            navigate("/Login");
            return;
        }

        const loadTasks = async () => {
            try {
                const response = await api.get("/tasks");
                setTasks(response.data);
            } catch (error) {
                console.log("Error loading tasks:", error);

                if (error.response?.status === 401) {
                    localStorage.removeItem("token");
                    localStorage.removeItem("user");
                    navigate("/Login");
                } else {
                    alert("Unable to load tasks. Please try again.");
                }
            } finally {
                setLoading(false);
            }
        };

        loadTasks();
    }, [navigate]);

    // Add Task
    const addTask = async () => {
        const taskTitle = task.trim();

        if (!taskTitle || saving) {
            return;
        }

        setSaving(true);

        try {
            const response = await api.post("/tasks", {
                title: taskTitle
            });

            setTasks((previousTasks) => [
                response.data,
                ...previousTasks
            ]);

            setTask("");
        } catch (error) {
            console.log("Error saving task:", error);
            alert(
                error.response?.data?.message ||
                "Unable to save task"
            );
        } finally {
            setSaving(false);
        }
    };

    // Complete or Undo Task
    const toggleTask = async (id) => {
        const selectedTask = tasks.find(
            (item) => item.id === id
        );

        if (!selectedTask) return;

        const updatedStatus = !Boolean(selectedTask.completed);

        try {
            await api.put(`/tasks/${id}`, {
                completed: updatedStatus
            });

            setTasks((previousTasks) =>
                previousTasks.map((item) =>
                    item.id === id
                        ? {
                            ...item,
                            completed: updatedStatus
                        }
                        : item
                )
            );
        } catch (error) {
            console.log("Error updating task:", error);
            alert("Unable to update task");
        }
    };

    // Delete Single Task
    const deleteTask = async (id) => {
        if (!window.confirm("Do you want to delete this task?")) {
            return;
        }

        try {
            await api.delete(`/tasks/${id}`);

            setTasks((previousTasks) =>
                previousTasks.filter(
                    (item) => item.id !== id
                )
            );
        } catch (error) {
            console.log("Error deleting task:", error);
            alert("Unable to delete task");
        }
    };

    // Delete All Tasks
    const deleteAllTasks = async () => {
        if (tasks.length === 0) return;

        if (!window.confirm("Delete all your tasks?")) {
            return;
        }

        try {
            await api.delete("/tasks");
            setTasks([]);
        } catch (error) {
            console.log("Error deleting all tasks:", error);
            alert("Unable to delete tasks");
        }
    };

    // Task Progress
    const completedTasks = tasks.filter(
        (item) => Boolean(item.completed)
    ).length;

    const totalTasks = tasks.length;

    const progress = totalTasks === 0
        ? 0
        : Math.round(
            (completedTasks / totalTasks) * 100
        );

    // Logout
    const logout = () => {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        navigate("/Login");
    };

    return (
        <div className="app">

            <header className="header">
                <h1>Task Buddy</h1>
                <p>Your friendly task manager</p>

                <button
                    className="logout-btn"
                    onClick={logout}
                >
                    Logout
                </button>
            </header>

            <main className="dashboard">

                <h2>My Tasks</h2>

                <p>
                    Organize your day. Achieve your goals.
                </p>

                {/* Add Task */}
                <div className="task-input">

                    <input
                        type="text"
                        placeholder="Enter your task..."
                        value={task}
                        onChange={(e) =>
                            setTask(e.target.value)
                        }
                        onKeyDown={(e) => {
                            if (e.key === "Enter") {
                                addTask();
                            }
                        }}
                    />

                    <button
                        onClick={addTask}
                        disabled={saving || !task.trim()}
                    >
                        {saving ? "Saving..." : "Add Task"}
                    </button>

                </div>

                {/* Progress */}
                <div className="progress-section">

                    <div className="progress-heading">
                        <h3>Task Progress</h3>
                        <span>{progress}%</span>
                    </div>

                    <div className="progress-bar">
                        <div
                            className="progress-fill"
                            style={{
                                width: `${progress}%`
                            }}
                        ></div>
                    </div>

                    <p>
                        {completedTasks} completed out of{" "}
                        {totalTasks} tasks
                    </p>

                </div>

                {/* Task List Heading */}
                <div className="list-heading">
                    <h3>
                        My Task List ({totalTasks})
                    </h3>
                </div>

                {/* Display Tasks */}
                <div className="task-list">

                    {loading ? (
                        <p className="empty-message">
                            Loading your tasks...
                        </p>
                    ) : tasks.length === 0 ? (
                        <p className="empty-message">
                            No tasks yet. Add your first task!
                        </p>
                    ) : (
                        tasks.map((item) => (
                            <div
                                className="task-item"
                                key={item.id}
                            >

                                <span
                                    className={
                                        Boolean(item.completed)
                                            ? "task-title completed"
                                            : "task-title"
                                    }
                                >
                                    {item.title}
                                </span>

                                <div className="task-actions">

                                    <button
                                        className="complete-btn"
                                        onClick={() =>
                                            toggleTask(item.id)
                                        }
                                    >
                                        {Boolean(item.completed)
                                            ? "Undo"
                                            : "Complete"}
                                    </button>

                                    <button
                                        className="delete-btn"
                                        onClick={() =>
                                            deleteTask(item.id)
                                        }
                                    >
                                        Delete
                                    </button>

                                </div>

                            </div>
                        ))
                    )}

                </div>

                {/* Delete All Tasks */}
                {totalTasks > 0 && (
                    <div className="delete-all-section">

                        <button
                            className="delete-all"
                            onClick={deleteAllTasks}
                        >
                            Delete All Tasks
                        </button>

                    </div>
                )}

            </main>

        </div>
    );
}

export default Dashboard;