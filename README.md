# Windows Computer Use Agent (WinCUA)

A cloud-based platform that enables remote control of Windows virtual machines through an intelligent computer use agent. This system allows users to interact with virtual machines using natural language commands, which are translated into mouse movements, keyboard inputs, and GUI interactions.

## Purpose & High-Level Overview

WinCUA solves the challenge of managing and interacting with remote Windows virtual machines through an intuitive interface. It uses Azure's infrastructure and OpenAI's APIs to create a seamless experience where users can:

- Control remote VMs through natural language commands
- Manage multiple virtual machines from a central interface
- Execute complex operations on remote desktops without direct RDP access
- Monitor VM status and availability in real-time

The application is designed for IT administrators, cloud operations teams, and any organization needing simplified remote management of Windows VMs.

## Architecture


### Core Components

- **Frontend**: Angular 17 application for user interface
- **Backend**: Python 3.12 FastAPI application for business logic
- **Storage**: Azure Table Storage for VM metadata
- **Authentication**: Azure Entra ID (OAuth 2.0)
- **AI Processing**: OpenAI API for natural language understanding

## Codebase Tour

### Key Directories

- `/src/frontend-angular/` - Angular 17 frontend application
- `/src/backend-api/` - Python FastAPI backend
- `/infra/` - Infrastructure as Code (Bicep)

### Dependencies

**Frontend (Angular)**:
- Angular 19.2.x core packages
- @azure/msal-angular and @azure/msal-browser for authentication
- novnc-core for remote desktop viewing

**Backend (Python)**:
- FastAPI and Uvicorn for API and server
- Azure SDK (azure-identity, azure-data-tables)
- OpenAI for AI capabilities
- WebSockets for real-time communication

## Deployment Guide

### Local Development Setup

1. **Prerequisites**
   ```bash
   # Install Node.js and npm (v18+)
   # Install Python 3.12+
   
   # Clone the repository
   git clone <repository-url>
   cd wincua
   ```

2. **Backend Setup**
   ```bash
   cd src/backend-api
   python -m venv backend-api_env
   source backend-api_env/bin/activate  # On Windows: backend-api_env\Scripts\activate
   pip install -r requirements.txt
   
   # Create .env file with required environment variables
   cat > .env << EOL
   AZURE_STORAGE_CONNECTION_STRING=your_connection_string
   AZURE_TABLE_NAME=VirtualMachines
   AZURE_OPENAI_ENDPOINT=your_openai_endpoint
   AZURE_OPENAI_API_KEY=your_openai_key
   AZURE_OPENAI_API_VERSION=2025-03-01-preview
   EOL
   
   # Run the backend server
   python main.py
   ```

3. **Frontend Setup**
   ```bash
   cd src/frontend-angular
   npm install
   
   # Create environment.development.ts file
   cat > src/environments/environment.development.ts << EOL
   import { Environment } from "./environment.interface";

   export const environment: Environment = {
     production: false,
     azureClientId: 'your_client_id',
     azureTenantId: 'your_tenant_id',
     azureRedirectUri: "http://localhost:4200",
     apiUrl: "http://localhost:8000/"
   };
   EOL
   
   # Run the frontend server
   ng serve
   ```

4. **Access the application**
   
   Navigate to `http://localhost:4200` in your browser

### Cloud Deployment via GitHub Actions + Azure

1. **Prerequisites**
   - Azure subscription
   - GitHub repository configured
   - Azure service principal with contributor permissions
   - [Azure Developer CLI (azd)](https://learn.microsoft.com/en-us/azure/developer/azure-developer-cli/install-azd) installed

2. **Environment Setup**
   
   Add these secrets to your GitHub repository:
   - AZURE_CREDENTIALS: JSON output from az ad sp create-for-rbac
   - AZURE_TENANT_ID: Your Azure tenant ID
   - AZURE_SUBSCRIPTION_ID: Your subscription ID
   - OPENAI_API_KEY: Your OpenAI API key

3. **Deploy with Azure Developer CLI**

   The project supports Azure Developer CLI (azd) for simplified deployment:
   
   ```bash
   # Log in to Azure
   azd auth login
   
   # Initialize your environment
   azd init
   
   # Provision infrastructure and deploy application
   azd up
   
   # For subsequent deployments (code changes only)
   azd deploy
   
   # To remove all resources
   azd down
   ```

   These commands will:
   - `azd up`: Provision all Azure resources defined in the Bicep templates and deploy both frontend and backend
   - `azd deploy`: Deploy code changes without recreating infrastructure
   - `azd down`: Delete all Azure resources created by the project

   The deployment uses values from the `azure.yaml` configuration file at the root of the project.

4. **Manual Infrastructure Deployment**
   ```bash
   # Use Azure CLI to deploy Bicep templates
   az login
   az deployment sub create --name wincuaDeploy --location eastus --template-file infra/main.bicep --parameters name=wincua location=eastus vmPassword=<secure-password>
   ```

5. **Update Environment Variables**

   After deployment, update these environment variables in your Azure App Services:
   - Frontend:
     - AZURE_CLIENT_ID
     - AZURE_TENANT_ID
     - AZURE_REDIRECT_URI
   
   - Backend:
     - AZURE_STORAGE_CONNECTION_STRING
     - AZURE_TABLE_NAME
     - AZURE_OPENAI_ENDPOINT
     - AZURE_OPENAI_API_KEY
     - AZURE_OPENAI_API_VERSION

6. **Initial Data Seeding**
   
   Create initial VM records in Azure Table Storage:
   ```bash
   # Use Azure CLI or Azure Portal to create a table named 'VirtualMachines'
   # Add entries with: PartitionKey, RowKey, name, ip_address, port, in_use, used_by
   ```

## Troubleshooting / FAQ

### Authentication Issues

**Error: "AADSTS65001: The user or administrator has not consented to use the application"**

Solution:
- Verify your Azure Entra ID app registration has proper permissions
- Ensure your application has User.Read permission
- Request admin consent for the application in Azure portal

### CORS Issues

**Error: "Access to XMLHttpRequest has been blocked by CORS policy"**

Solution:
- Check backend CORS configuration in `main.py`
- Ensure your frontend domain is included in `allow_origins`
- For local development, allow `http://localhost:4200`

### WebSocket Connection Problems

**Error: "WebSocket connection failed: Error during WebSocket handshake"**

Solutions:
- Ensure network allows WebSocket traffic (port 8000)
- Check VM agent is running and accessible
- Verify IP address and port configuration

WebSocket flow:
```
Browser -> Angular -> FastAPI Backend -> VM Agent -> VM OS
  ^                       |
  └───────────────────────┘
       Status Updates
```

### VM Access Issues

**Error: "VM not found" or "Cannot connect to VM"**

Solutions:
- Verify VM is registered in Azure Table Storage
- Check VM IP and port are correct and accessible
- Ensure VM is not marked as in-use by another user

### API Connection Issues

**Error: "Failed to fetch" or "Network Error"**

Solutions:
- Check API URL in environment configuration
- Ensure backend service is running
- Verify network connectivity between frontend and backend

## Quick-Read Summary

- Built with **Angular 17** frontend, **Python FastAPI** backend, and **Azure** infrastructure
- Uses **Azure Entra ID** for authentication and **Azure Table Storage** for data persistence
- Integrates **OpenAI API** to translate natural language into computer actions
- Simplifies remote VM management through an intuitive web interface

## License

This project is licensed under the MIT License.