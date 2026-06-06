#!/bin/bash

echo "Waiting for Keycloak to be ready..."
sleep 30

# Get admin token
echo "Getting admin token..."
ADMIN_TOKEN=$(curl -s -X POST http://localhost:8080/realms/master/protocol/openid-connect/token \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "client_id=admin-cli" \
  -d "username=admin" \
  -d "password=admin" \
  -d "grant_type=password" | jq -r '.access_token')

if [ -z "$ADMIN_TOKEN" ] || [ "$ADMIN_TOKEN" = "null" ]; then
  echo "Failed to get admin token"
  exit 1
fi

echo "Creating realm demo..."
# Create realm
curl -X POST http://localhost:8080/admin/realms \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "realm": "demo",
    "enabled": true,
    "displayName": "Demo Realm"
  }' 2>/dev/null

echo "Creating client my-client..."
# Create client
curl -X POST http://localhost:8080/admin/realms/demo/clients \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "clientId": "my-client",
    "name": "My Application",
    "enabled": true,
    "publicClient": false,
    "secret": "0EUyO9HiiXvM9qytWPuksyD5zESlKCY4",
    "redirectUris": ["http://localhost:4000/auth/keycloak/callback"],
    "webOrigins": ["http://localhost:4000"],
    "standardFlowEnabled": true,
    "implicitFlowEnabled": false,
    "directAccessGrantsEnabled": false,
    "serviceAccountsEnabled": false
  }'

echo "Creating test user..."
# Create user
curl -X POST http://localhost:8080/admin/realms/demo/users \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "username": "testuser",
    "enabled": true,
    "email": "test@example.com",
    "firstName": "Test",
    "lastName": "User",
    "credentials": [{
      "type": "password",
      "value": "password123",
      "temporary": false
    }]
  }'

echo ""
echo "✅ Setup complete!"
echo ""
echo "Testing issuer URL:"
curl -s http://localhost:8080/realms/demo/.well-known/openid-configuration | grep issuer