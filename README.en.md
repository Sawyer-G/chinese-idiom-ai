# Chinese Idiom Learning System

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Python Version](https://img.shields.io/badge/Python-3.8+-blue.svg)](https://www.python.org/)
[![React Version](https://img.shields.io/badge/React-18.2+-blue.svg)](https://reactjs.org/)
[![Docker](https://img.shields.io/badge/Docker-Ready-green.svg)](https://www.docker.com/)

[中文](README.md) | English

> **⚠️ Archived Notice**
> This project is no longer actively maintained. The author does not have the bandwidth to continue development, and new feature requests will not be addressed. Bug fix response time is not guaranteed. The code is provided as-is — feel free to fork and evolve it.

## 📚 About

Chinese Idiom Learning System is a modern web application that combines AI technology to help users systematically learn and understand Chinese idioms (chengyu). Users can search for idioms, view detailed analysis, interact with AI for interactive learning, and access premium features through subscriptions.

### ✨ Key Features

- 🔍 **Idiom Search & Query** - Quick idiom lookup with meanings, examples, and origins
- 🤖 **AI-Powered Analysis** - Deep analysis using DeepSeek AI:
  - Character Interpretation - Detailed explanation of each character
  - Historical Stories - Background and origins of idioms
  - Moral Insights - Life philosophy and meanings
  - Usage Methods - Real-world applications and examples
- 💬 **AI Chat System** - Interactive conversations with AI assistant for deeper learning
- 👤 **User Authentication** - Email registration, Google OAuth2 login, email verification
- 🎯 **Personalized Recommendations** - Daily idiom suggestions
- 💳 **Subscription Management** - Flexible subscription plans with Paddle payment
- 📱 **Responsive Design** - Perfect support for desktop, tablet, and mobile devices

## �️ Preview

### Idiom Mind Map Analysis

![Idiom Mind Map](frontend/public/images/mindmap-preview.png)

> The AI breaks down each idiom into four dimensions — character meanings, historical story, moral insight, and usage — presented as an interactive mind map.

### Demo Videos

Due to GitHub limitations, videos cannot be played inline. Download to preview:

- [Demo Clip 1](frontend/public/videos/firstPart.mp4)
- [Demo Clip 2](frontend/public/videos/secondPart.mp4)

## �🚀 Quick Start

### Prerequisites

- **Backend**: Python 3.8+, MongoDB 4.4+, Redis 6.0+
- **Frontend**: Node.js 14.0+, npm 6.14+
- **Deployment**: Docker & Docker Compose

### Local Development

For detailed local development setup, see [docs/en/development.md](docs/en/development.md)

#### 1. Clone Repository

```bash
git clone https://github.com/Sawyer-G/chinese-idiom-ai.git
cd chinese-idiom-ai
```

#### 2. Backend Setup

```bash
cd backend

# Create virtual environment
python -m venv venv
source venv/bin/activate  # macOS/Linux
# or
.\venv\Scripts\activate  # Windows

# Copy environment configuration
cp .env.example .env

# Edit .env file and add necessary API keys
# See comments in .env file for details

# Install dependencies
pip install -r requirements.txt

# Database migration
python manage.py migrate

# Create superuser (optional)
python manage.py createsuperuser

# Run development server
python manage.py runserver
```

Backend service runs at http://localhost:8000

#### 3. Frontend Setup

```bash
cd frontend

# Copy environment configuration
cp .env.example .env

# Edit .env file, ensure API_URL points to backend
# REACT_APP_API_URL=http://localhost:8000/api

# Install dependencies
npm install

# Start development server
npm start
```

Frontend application runs at http://localhost:3000

### Docker Compose Deployment

```bash
# Copy production environment configuration
cp backend/.env.example backend/.env.prod

# Edit configuration file
vim backend/.env.prod

# Start all services
docker-compose up -d

# View logs
docker-compose logs -f backend
```

## 📋 Project Structure

```
chinese-idiom/
├── backend/                 # Django backend application
│   ├── chengyu/            # Django project configuration
│   │   ├── apps/           # Application modules
│   │   │   ├── login/      # User authentication and authorization
│   │   │   ├── idioms/     # Idiom management
│   │   │   ├── chat/       # AI chat system
│   │   │   ├── subscription/ # Subscription management
│   │   │   ├── search/     # Search functionality
│   │   │   └── support/    # User support
│   │   └── settings.py     # Django configuration
│   ├── data/               # Data files
│   ├── scripts/            # Startup scripts
│   ├── Dockerfile          # Backend Docker image
│   └── requirements.txt     # Python dependencies
│
├── frontend/               # React frontend application
│   ├── src/
│   │   ├── components/     # React components
│   │   ├── services/       # API service layer
│   │   ├── styles/         # Stylesheet files
│   │   └── App.tsx         # Root component
│   ├── public/             # Static assets
│   ├── Dockerfile          # Frontend Docker image
│   └── package.json        # NPM dependencies
│
├── nginx/                  # Nginx configuration
│   └── conf.d/             # Nginx virtual host configuration
│
├── docs/                   # Project docs (CN/EN)
│   ├── zh-CN/
│   └── en/
├── docker-compose.yml      # Docker orchestration configuration
├── deploy.sh               # Automated deployment script
└── LICENSE                 # MIT License
```

## 🛠 Technology Stack

### Backend

- **Framework**: Django 4.0+, Django REST Framework
- **Database**: MongoDB (document database), SQLite (development)
- **Cache**: Redis
- **Authentication**: JWT, Google OAuth2
- **Third-party Services**:
  - DeepSeek AI API - AI content generation
  - Paddle API - Payment processing
  - SMTP - Email service
- **Deployment**: Gunicorn, Nginx, Docker

### Frontend

- **Framework**: React 18.2+
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **Routing**: React Router v7
- **HTTP Client**: Axios
- **Visualization**: ReactFlow
- **Payment**: Paddle.js
- **Deployment**: Docker, Nginx

## 🔐 Security

The project implements the following security measures:

- Sensitive information managed via environment variables
- JWT tokens for API authentication
- HTTPS support
- CORS configuration
- Encrypted password storage
- SQL injection protection

**Important**: Never commit sensitive information (API keys, database passwords, etc.) to version control.

## 📖 API Documentation

Complete API documentation is available at [docs/en/api.md](docs/en/api.md)

### Core Endpoints Example

```bash
# Search for idiom
POST /api/idioms/search/
{
  "query": "卧虎藏龙"
}

# Get idiom details
GET /api/idioms/{id}/

# Send chat message
POST /api/chat/messages/
{
  "message": "What is an idiom?"
}

# Create subscription
POST /api/subscription/create/
{
  "plan_type": "recurring"
}
```

## 🧪 Testing

Run the project's test suite:

```bash
# Backend tests
cd backend
python manage.py test

# Frontend tests
cd frontend
npm test
```

## 🚢 Deployment

### Production Deployment

See [docs/en/development.md](docs/en/development.md) for production deployment instructions.

### Using Automated Deployment Script

```bash
# Ensure GITHUB_TOKEN environment variable is set
export GITHUB_TOKEN=your_github_token

# Run deployment script
./deploy.sh
```

## 📝 Environment Variables

### Backend (.env)

Refer to `backend/.env.example` for all available environment variables.

**Key Variables**:
- `DEEPSEEK_API_KEY` - DeepSeek AI API key
- `GOOGLE_OAUTH2_CLIENT_ID` - Google OAuth2 credentials
- `PADDLE_CLIENT_TOKEN` - Paddle payment credentials
- `MONGODB_*` - MongoDB connection configuration
- `EMAIL_*` - Email service configuration

### Frontend (.env)

Refer to `frontend/.env.example` for all available environment variables.

**Key Variables**:
- `REACT_APP_API_URL` - Backend API address
- `REACT_APP_GOOGLE_CLIENT_ID` - Google OAuth2 credentials
- `REACT_APP_PADDLE_CLIENT_TOKEN` - Paddle payment credentials

## 🤝 Contributing

We welcome contributions! Please see [CONTRIBUTING.en.md](CONTRIBUTING.en.md) (English) or [CONTRIBUTING.md](CONTRIBUTING.md) (中文).

### Report a Bug

Found a bug? Submit an Issue with as much information as possible to help us diagnose the problem.

### Suggest a Feature

Have an idea? Submit a Discussion or Issue to share your thoughts.

## ⚠️ Current Limitations

- The subscription module does not yet fully implement remote Paddle cancellation for recurring subscriptions; the current code keeps the integration point and local state handling in place.
- If you plan to enable subscriptions in production, complete the Paddle cancellation API flow, webhook verification, and refund-path testing before launch.

## 📄 License

This project is licensed under the MIT License. See [LICENSE](LICENSE) for details.

## 📚 Data Attribution

Part of the idiom source data used by this project was derived from or cross-referenced against the following open-source repositories:

- [mapull/chinese-dictionary](https://github.com/mapull/chinese-dictionary)
- [pwxcoo/chinese-xinhua](https://github.com/pwxcoo/chinese-xinhua)

Notes:

- The code, UI, engineering configuration, and this project's own adaptations and organization are released under this repository's MIT License.
- Both upstream repositories are also published under the MIT License, but their repository notes indicate that some data was further collected, curated, or scraped from other sources.
- Accordingly, this project provides attribution for the third-party source data and integrates it in good faith, but does not make additional guarantees about the full rights status of every upstream-originated corpus item.
- If you plan to redistribute, commercialize, or use the data for downstream training, review the upstream repository notices, licenses, and provenance notes and perform your own compliance review.

## 🙏 Acknowledgments

- [Django](https://www.djangoproject.com/) - Python web framework
- [React](https://reactjs.org/) - JavaScript UI library
- [MongoDB](https://www.mongodb.com/) - NoSQL database
- [DeepSeek](https://www.deepseek.com/) - AI API service
- [Paddle](https://www.paddle.com/) - Payment processing
- [mapull/chinese-dictionary](https://github.com/mapull/chinese-dictionary) - One of the reference sources for idiom and dictionary data
- [pwxcoo/chinese-xinhua](https://github.com/pwxcoo/chinese-xinhua) - One of the reference sources for idiom and dictionary data

## 📞 Contact

- 🐛 Report Issues: [GitHub Issues](https://github.com/Sawyer-G/chinese-idiom-ai/issues)
- 💬 Discussions: [GitHub Discussions](https://github.com/Sawyer-G/chinese-idiom-ai/discussions)

---

Maintained as an open-source project on GitHub.
