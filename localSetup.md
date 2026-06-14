-- Active: 1773995979025@@localhost@5432
cd /Users/mcontrac/Documents/Coursera/TradingPlatformV2

# 0 = skip Redis, 1 = start Redis
START_REDIS=0

# Start Postgres only for this login session (not on machine startup)
brew services run postgresql@18

# Optional Redis (same behavior: session-only)
if [ "$START_REDIS" = "1" ]; then
  brew services run redis
fi

# Ensure DB role + DB exist
psql postgres -c "DO \$\$ BEGIN
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'trader') THEN
    CREATE ROLE trader LOGIN PASSWORD 'secret';
  END IF;
END \$\$;"
psql postgres -tc "SELECT 1 FROM pg_database WHERE datname = 'tradetracker'" | grep -q 1 || \
  psql postgres -c "CREATE DATABASE tradetracker OWNER trader;"

# Backend
cd backend
[ -d venv ] || python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
export DATABASE_URL="postgresql+asyncpg://trader:secret@localhost:5432/tradetracker"
export REDIS_URL="redis://localhost:6379"
alembic upgrade head
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload &
BACKEND_PID=$!

# Frontend
cd ../frontend
npm install
VITE_API_BASE_URL="http://localhost:8000/api/v1" npm run dev &
FRONTEND_PID=$!

echo ""
echo "Backend:  http://localhost:8000/docs"
echo "Frontend: http://localhost:3000"
echo ""
echo "Press Ctrl+C to stop both app servers."

trap 'kill $BACKEND_PID $FRONTEND_PID 2>/dev/null; wait; exit' INT TERM
wait

# On macOS, install Redis with Homebrew:
brew install redis
Then start it on-demand (not auto-start on login):
brew services run redis

To stop it:
brew services stop redis
Verify it's running:

redis-cli ping
Should return: PONG

If the earlier brew services run redis command exited with status 1, it was likely because Redis wasn't installed yet. Try the install command above, then start it again.