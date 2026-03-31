#!/bin/bash

# Setup script for Supabase migration
# Run this script to install dependencies and prepare for migration

echo "🚀 Setting up Supabase for Recruitment360..."

# Install Supabase CLI
echo "📦 Installing Supabase CLI..."
npm install -g supabase

# Install Supabase client
echo "📦 Installing Supabase client..."
npm install @supabase/supabase-js

# Install Firebase for migration
echo "📦 Installing Firebase for migration..."
npm install firebase

# Login to Supabase
echo "🔐 Logging into Supabase..."
supabase login

# Link project
echo "🔗 Linking Supabase project..."
supabase link --project-ref lqsrougcrbkioywdgest

echo "✅ Setup complete!"
echo ""
echo "📋 Next steps:"
echo "1. Open Supabase Dashboard: https://lqsrougcrbkioywdgest.supabase.co"
echo "2. Run the SQL script from supabase_migration.sql"
echo "3. Run the migration script: node migrate_firestore_to_supabase.js"
echo "4. Update your code to use Supabase (see MIGRATION_GUIDE.md)"
echo ""
echo "🎯 Your Supabase project is ready!"
