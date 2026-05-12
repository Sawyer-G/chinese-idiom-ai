# Troubleshooting

## Common Issues

### Backend cannot start
- Check Python version >= 3.8
- Reinstall dependencies:
  - `cd backend`
  - `pip install -r requirements.txt`

### Frontend cannot start
- Clear modules and reinstall:
  - `cd frontend`
  - `rm -rf node_modules package-lock.json`
  - `npm install`

### MongoDB / Redis connection error
- Start dependencies with Docker:
  - `docker-compose up -d mongodb app_redis`

### CORS / 401 errors
- Verify frontend API URL in `.env`
- Verify backend auth and CORS settings

### Build failure
- Check Node version compatibility
- Run `npm run build` locally and inspect logs
