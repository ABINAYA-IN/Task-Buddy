import React, { useState, useEffect } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import "./App.css";

const api = axios.create({
    baseURL: "http://localhost:5000/api"
});

function App() {
    const navigate = useNavigate();

    const [task, setTask] = useState("");
    const [tasks, setTasks] = useState([]);
    const [loading, setLoading] = useState(true);

    // Get login token
    const token = localStorage.getItem("token");

    // Add token to API requests
    api.defaults.headers.common["Authorization"] =
        token ? `Bearer ${token}` : "";

    // Load logged-in user's tasks
    useEffect(() => {
        if (!token) {
            navigate("/login");
            return;
        }

        api.get("/tasks")
            .then((response) => {
                setTasks(response.data);
            })
            .catch((error) => {
                console.log("Error loading tasks:", error);

                if (error.response?.status === 401) {
                    localStorage.removeItem("token");
                    localStorage.removeItem("user");
                    navigate("/login");
                }
            })
            .finally(() => {
                setLoading(false);
            });

    }, [token, navigate]);

    // Add Task
    const addTask = () => {
        if (task.trim() === "") {
            return;
        }

        api.post("/tasks", {
            title: task.trim()
        })
            .then((response) => {
                setTasks((previousTasks) => [
                    response.data,
                    ...previousTasks
                ]);

                setTask("");
            })
            .catch((error) => {
                console.log("Error saving task:", error);
                alert(
                    error.response?.data?.message ||
                    "Unable to save task"
                );
            });
    };

    // Complete or Undo Task
    const toggleTask = (id) => {
        const selectedTask = tasks.find(
            (item) => item.id === id
        );

        if (!selectedTask) return;

        const updatedStatus = !Boolean(selectedTask.completed);

        api.put(`/tasks/${id}`, {
            completed: updatedStatus
        })
            .then(() => {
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
            })
            .catch((error) => {
                console.log("Error updating task:", error);
                alert("Unable to update task");
            });
    };

    // Delete Single Task
    const deleteTask = (id) => {
        if (!window.confirm("Do you want to delete this task?")) {
            return;
        }

        api.delete(`/tasks/${id}`)
            .then(() => {
                setTasks((previousTasks) =>
                    previousTasks.filter(
                        (item) => item.id !== id
                    )
                );
            })
            .catch((error) => {
                console.log("Error deleting task:", error);
                alert("Unable to delete task");
            });
    };

    // Delete All Tasks
    const deleteAllTasks = () => {
        if (tasks.length === 0) return;

        if (!window.confirm("Delete all your tasks?")) {
            return;
        }

        api.delete("/tasks")
            .then(() => {
                setTasks([]);
            })
            .catch((error) => {
                console.log("Error deleting all tasks:", error);
                alert("Unable to delete tasks");
            });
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
        navigate("/login");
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

                    <button onClick={addTask}>
                        Add Task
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
                                        item.completed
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
                                        {item.completed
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

                {/* Delete All */}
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

export default App;