# 📚 Mini AI Chatbot: Knowledge-Based and Fallback Assistant

This project is a full-stack chatbot application featuring a **Flask Python backend** for logic and a **React frontend** for the user interface. It is designed as a hybrid assistant that prioritizes answers from a local knowledge base and falls back to the OpenAI API for more general or complex queries.

---

## 🛠️ Technologies & Libraries Used

### Backend (Python/Flask)

| Library/Framework | Description |
| :--- | :--- |
| **Flask** | The micro-framework used to build the REST API. |
| **Flask-CORS** | Handles Cross-Origin Resource Sharing (CORS) to allow the React frontend to communicate with the Flask backend. |
| **`python-dotenv`** | Manages environment variables for secure API key handling. |
| **`openai`** | The official Python client for interacting with the OpenAI API (used for the fallback mechanism). |
| **`difflib.SequenceMatcher`** | Used for calculating string similarity to find the best match in the local knowledge base. |
| **`datetime`, `json`, `logging`, `os`** | Standard Python libraries for handling time, data serialization, logging, and environment access. |

### Frontend (React)

| Library/Framework | Description |
| :--- | :--- |
| **React** | The JavaScript library used for building the user interface. |
| **`lucide-react`** | A collection of beautiful, open-source icons used for the UI elements (Send, Bot, User, Loader, etc.). |

---

## 🚀 Setup and Running the Project

Follow these steps to get both the backend and frontend running locally.

### 1. Backend Setup

The backend handles the core chatbot logic, API routing, and knowledge retrieval.

#### A. Create Virtual Environment and Install Dependencies

1.  Navigate to the `backend` directory:
    ```bash
    cd backend
    ```
2.  Create a virtual environment (optional but recommended):
    ```bash
    python -m venv venv
    ```
3.  Activate the virtual environment:
    * **Windows:** `venv\Scripts\activate`
    * **macOS/Linux:** `source venv/bin/activate`
4.  Install the necessary Python packages:
    ```bash
    pip install -r requirements.txt
    ```
    *(Note: `difflib` is a standard library and does not need to be installed.)*

#### B. Configuration

1.  Rename the `demo.env` file to **`.env`** in the `backend` directory.
2.  Edit the new **`.env`** file to include your OpenAI API key for the fallback mechanism:

    ```
    # .env
    OPENAI_API_KEY="YOUR_API_KEY_HERE"
    ```

    *If you do not provide an API key, the chatbot will default to a generic fallback message when a knowledge base match is not found.*

#### C. Prepare Data Files

1.  Ensure you have a **`knowledge_base.json`** file in the `backend` directory. The structure should be an object with a `questions` array:

    ```json
    {
      "questions": [
        {
          "question": "What is scrum?",
          "answer": "Scrum is an agile framework for developing, delivering, and sustaining complex products.",
          "keywords": ["scrum", "agile", "framework"]
        }
        // ... more entries
      ]
    }
    ```

2.  Ensure an empty **`chat_history.json`** file is present (or it will be created automatically on the first run).

#### D. Run the Backend Server

1.  With the virtual environment active, run the Flask application:
    ```bash
    python app.py
    ```
2.  The server should start on **`http://localhost:5000`**. You will see logging output indicating the health status and successful initialization.

### 2. Frontend Setup

The frontend provides the chat interface and interacts with the backend API.

#### A. Install Dependencies

1.  Navigate to the React application directory:
    ```bash
    cd ../frontend/chatbot
    ```
2.  Install the Node package dependencies:
    ```bash
    npm install
    ```
    *(The frontend code uses `React` and the `lucide-react` icon library, which are handled by this command.)*

#### B. Run the Frontend Application

1.  Start the React development server:
    ```bash
    npm start
    ```
2.  The application should open in your browser, typically at **`http://localhost:3000`**.

You can now interact with the chatbot! Ensure both terminals (backend and frontend) are running simultaneously. The frontend will display a **"Connected"** status if it successfully pings the Flask server.

---

## 🧐 Assumptions Made

The following assumptions were made in the development of this code:

1.  **Local Development Ports:**
    * The **Flask backend** runs on **`http://localhost:5000`**.
    * The **React frontend** runs on **`http://localhost:3000`**.
2.  **CORS Configuration:** The Flask backend is configured with **CORS enabled** to accept requests from `http://localhost:3000` (and any other origin via `"*"`), which is necessary for cross-port communication during development.
3.  **Data File Availability:**
    * The backend expects a **`knowledge_base.json`** file to be present and correctly formatted in the `backend` directory at startup. If this file is missing, the backend will fail to load.
    * The **`chat_history.json`** file is expected but will be created by the `ChatbotEngine.load_history()` method if it doesn't exist.
4.  **OpenAI Fallback:**
    * The `get_fallback_answer` function attempts to use **`gpt-3.5-turbo`** via the OpenAI API.
    * If the `OPENAI_API_KEY` is not set or the API call fails, a generic, non-AI fallback message is returned.
5.  **Knowledge Base Matching Logic:**
    * The `find_best_match` function uses a weighted combination of **text similarity (60% weight)** via `difflib.SequenceMatcher` and **keyword matching (40% weight)**.
    * A confidence score threshold of **0.3** is used to decide whether an answer from the local knowledge base is acceptable. Any score below 0.3 defaults to the AI/Generic fallback.
6.  **History Management:** The chat history is saved to `chat_history.json` after every successful interaction and is capped at the **100 most recent entries**.

---
## 🚀 Working Demo

 - https://www.loom.com/share/f93f58691475478499db2a6a2bd90161?sid=25644ba9-6e52-43b1-a88c-17d665288568