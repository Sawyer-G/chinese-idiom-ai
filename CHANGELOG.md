# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added
- Initial open source release
- Comprehensive documentation (README, CONTRIBUTING, DEVELOPMENT guides)
- GitHub issue and PR templates
- Code of Conduct and Security Policy
- Environment configuration examples (.env.example files)

### Changed
- Removed sensitive information from deploy.sh (now uses environment variables)
- Updated deploy.sh to use GITHUB_TOKEN environment variable

### Security
- Cleaned up hardcoded credentials and API keys
- Added .env.example files as templates for configuration
- Implemented secure environment variable management

## [1.0.0] - 2024-XX-XX

### Added
- User authentication system
  - Email registration and login
  - Google OAuth2 integration
  - JWT token-based authentication
  - Password reset functionality
  - Email verification

- Idiom Management
  - Idiom database with detailed information
  - AI-powered idiom analysis using DeepSeek
  - Search functionality
  - Daily idiom recommendations
  - Character-by-character interpretation
  - Historical stories and moral insights

- AI Chat System
  - Interactive chatbot powered by DeepSeek AI
  - Chat message history storage
  - Context-aware responses

- Subscription System
  - Flexible subscription plans (free, one-time, recurring)
  - Paddle payment integration
  - Subscription status management
  - Subscription history tracking

- User Support
  - Feedback system
  - Support request handling

- Frontend Features
  - Responsive React UI
  - Idiom search and display
  - Mindmap visualization of idioms
  - User authentication UI
  - Subscription management interface
  - Payment processing UI

- Backend Infrastructure
  - Django REST API
  - MongoDB integration
  - Redis caching
  - Email notifications
  - Admin dashboard (SimpleUI)

- Deployment
  - Docker containerization
  - Docker Compose orchestration
  - Nginx reverse proxy configuration
  - Automated deployment script

### Features
- Full-stack application for learning Chinese idioms
- AI-powered educational content
- Mobile-responsive design
- Payment integration
- Multi-language support (Chinese)

---

## Release Notes

### How to Update

See [docs/en/development.md](docs/en/development.md) for deployment instructions.

### Known Issues

- See [GitHub Issues](https://github.com/Sawyer-G/chinese-idiom-ai/issues) for current known issues

### Upgrade Guide

When upgrading between versions:

1. Backup your database
2. Pull the latest code
3. Run migrations: `python manage.py migrate`
4. Restart services: `docker-compose restart`

---

For more information about a specific version, visit the [Releases](https://github.com/Sawyer-G/chinese-idiom-ai/releases) page.
