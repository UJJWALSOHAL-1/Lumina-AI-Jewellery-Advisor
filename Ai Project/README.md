# Lumina — AI Jewellery Advisor 💎

Lumina is a premium AI-powered jewellery advisor specialized in the Indian market. It uses a hybrid architecture combining **Google Gemini AI** with a robust **rule-based fallback system** to ensure users always receive high-quality advice, even if the API is unavailable.

## ✨ Key Features
- **Hybrid AI Engine**: Integrates Google Gemini 3 Flash Preview with 14+ specialized fallback topics.
- **Indian Market Specialized**: Understands Kundan, Polki, BIS Hallmark, and pricing in Tola/Rupees.
- **Voice Interaction**: Ask questions using your voice (Web Speech API).
- **Jewellery Identification**: Upload photos for AI-powered identification (Gemini Vision).
- **Conversation Memory**: Persists consultations on the backend for cross-device access.
- **Analytics Dashboard**: Monitor usage stats and popular jewellery topics.
- **Export to PDF**: Save your consultation as a professional document.
- **Modern UI**: Dark/Light mode support with smooth Canvas-based mesh background.

## 🛠️ Tech Stack
- **Backend**: Python Flask, Requests, Dotenv.
- **Frontend**: HTML5, CSS3 (Vanilla), JavaScript (Vanilla).
- **AI**: Google Gemini Pro (Text & Vision).
- **Storage**: JSON-based persistent storage for conversations and stats.

## 🚀 Setup & Installation
1. **Clone the repository**:
   ```bash
   git clone <repository-url>
   cd "Ai Project"
   ```

2. **Install dependencies**:
   ```bash
   pip install -r requirements.txt
   ```

3. **Configure API Key**:
   Create a `.env` file in the root directory and add your Google Gemini API key:
   ```env
   GEMINI_API_KEY=your_google_gemini_api_key_here
   ```

4. **Run the server**:
   ```bash
   python server.py
   ```
   The application will automatically open in your default browser at `http://127.0.0.1:5500`.

## 📂 Project Structure
- `server.py`: Flask backend with AI logic and API endpoints.
- `index.html`: Main application interface.
- `app.js`: Frontend logic, UI interactions, and API communication.
- `style.css`: Premium styling and responsive design.
- `tests/`: Automated unit tests for backend logic.

## 📄 License
This project is for educational purposes as part of the Lumina AI portfolio.
