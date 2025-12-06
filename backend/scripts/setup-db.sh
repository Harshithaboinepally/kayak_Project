#!/bin/bash

# Setup MySQL database for Kayak platform
echo "Setting up Kayak database..."

# Run the init script
mysql -u root < "$(dirname "$0")/init-db.sql" 2>&1

if [ $? -eq 0 ]; then
    echo "✅ Database setup completed successfully!"
else
    echo "❌ Database setup failed. Please run manually:"
    echo "   mysql -u root < backend/scripts/init-db.sql"
    echo ""
    echo "If you need to set a root password, run:"
    echo "   mysql -u root -p < backend/scripts/init-db.sql"
fi
