# WinCUA - Windows Computer User Assistant

A web-based platform that allows remote control of Windows machines through a browser interface with AI assistance. This application enables users to interact with Windows systems remotely via a combination of visual UI controls and natural language commands.

## 🌟 Overview

WinCUA (Windows Computer User Assistant) is a full-stack application that integrates:
- Remote desktop capabilities for Windows machines
- AI-assisted computer interaction
- Azure cloud infrastructure for deployment
- Real-time communication between components

## 🏗️ Architecture

The application consists of three main components:

### 1. Frontend (Angular)
- Modern UI with responsive design
- Chat interface for AI interaction
- Remote desktop viewer
- Interactive controls for machine manipulation

### 2. Backend API (Python/FastAPI)
- WebSocket and REST API endpoints
- Session management
- Azure VM provisioning and management
- State management with Redis

### 3. Windows Interaction API (Python/FastAPI)
- Direct Windows interaction via PyAutoGUI
- Screen capture and control
- Environment information retrieval
- Action scaling for different screen resolutions

## 🚀 Getting Started

### Prerequisites
- Python 3.11+
- Node.js and npm
- Azure subscription (for deployment)
- Azure CLI and Azure Developer CLI (azd)

### Local Development Setup

1. **Clone the repository**
   ```bash
   git clone https://github.com/yourusername/wincua.git
   cd wincua
   ```

2. **Set up the Backend API**
   ```bash
   cd src/backend-api
   pip install -r requirements.txt
   uvicorn main:app --reload --port 8000
   ```

3. **Set up the Windows Interaction API**
   ```bash
   cd src/windows-interaction-api
   pip install -r requirements.txt
   uvicorn main:app --reload --port 8001
   ```

4. **Set up the Frontend**
   ```bash
   cd src/frontend-angular
   npm install
   ng serve
   ```

## ☁️ Azure Deployment

This project is designed to be deployed using Azure Developer CLI (azd):

```bash
azd auth login
azd up
```

The deployment provisions:
- Azure App Services for frontend and backend
- Virtual Networks
- Virtual Machines (Windows)
- And other necessary Azure resources defined in the Bicep templates

## 🔧 Project Structure

```
wincua/
├── infra/                  # Azure Bicep infrastructure templates
├── src/
│   ├── backend-api/        # FastAPI backend service
│   │   ├── agent/          # AI agent implementation
│   │   ├── remote/         # Remote machine control modules
│   │   ├── router/         # API routing
│   │   ├── session/        # User session management
│   │   └── state/          # Application state management
│   ├── frontend-angular/   # Angular frontend application
│   │   ├── src/
│   │   │   ├── app/
│   │   │   │   ├── chat/           # Chat interface components
│   │   │   │   ├── remote-desktop/ # Remote desktop components
│   │   │   │   └── services/       # Angular services
│   │   │   └── assets/
│   └── windows-interaction-api/ # API for Windows interaction
│       ├── models/          # Data models
│       └── modules/         # Windows interaction modules
└── azure.yaml              # Azure Developer CLI configuration
```

## 🔒 Features

- **Remote Desktop Viewing**: View Windows desktop in real-time
- **Remote Control**: Control mouse and keyboard remotely
- **AI Assistance**: Natural language interface for computer control
- **Session Management**: Multiple user session support
- **Scalable Architecture**: Components can be deployed independently

## 🛠️ Development

### Adding New Features

1. Create a feature branch: `git checkout -b feature/your-feature-name`
2. Implement your changes
3. Submit a pull request

### Testing

Run tests for each component:

```bash
# Backend API tests
cd src/backend-api
pytest

# Windows Interaction API tests
cd src/windows-interaction-api
pytest

# Frontend tests
cd src/frontend-angular
ng test
```

## 📄 License

This project is licensed under the terms of the license included in the repository.

## 👥 Contributing

Please see the [CONTRIBUTING.md](CONTRIBUTING.md) file for details on how to contribute to this project.