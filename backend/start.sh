#!/bin/sh

# Wait for database to be ready
echo "Waiting for database..."
until nc -z db 3306; do
  sleep 1
done
echo "Database is up!"

# Push prisma schema
echo "Pushing prisma schema..."
npx prisma db push --accept-data-loss

# Run seed
echo "Seeding database..."
npm run seed

# Start the application
echo "Starting application..."
npm start
