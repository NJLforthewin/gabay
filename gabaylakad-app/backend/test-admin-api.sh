#!/bin/bash

# ============================================
# Admin API Test Suite (cURL version)
# ============================================
# This script tests all 15 admin endpoints

API_BASE="http://localhost:5000/api"
ADMIN_EMAIL="parent@example.com"
ADMIN_PASSWORD="password123"

echo "╔════════════════════════════════════╗"
echo "║   ADMIN API TEST SUITE (15 Tests)  ║"
echo "╚════════════════════════════════════╝"
echo ""

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
CYAN='\033[0;36m'
NC='\033[0m' # No Color

echo -e "${YELLOW}SETUP REQUIRED:${NC}"
echo "Run these SQL commands first:"
echo -e "  ${CYAN}UPDATE user SET user_type='super_admin', is_system_admin=1 WHERE user_id=1;${NC}"
echo -e "  ${CYAN}UPDATE device SET is_active=1, activated_by=1, activated_at=NOW() WHERE device_id=118;${NC}"
echo ""

# Step 1: Login
echo -e "${CYAN}=== LOGIN ===${NC}"
echo "📝 Logging in as $ADMIN_EMAIL..."

LOGIN_RESPONSE=$(curl -s -X POST "$API_BASE/auth/login" \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"$ADMIN_EMAIL\",\"password\":\"$ADMIN_PASSWORD\"}")

TOKEN=$(echo $LOGIN_RESPONSE | grep -o '"token":"[^"]*' | cut -d'"' -f4)
USER_ID=$(echo $LOGIN_RESPONSE | grep -o '"userId":[0-9]*' | cut -d':' -f2)

if [ -z "$TOKEN" ]; then
  echo -e "${RED}❌ Login failed${NC}"
  echo $LOGIN_RESPONSE | python3 -m json.tool
  exit 1
fi

echo -e "${GREEN}✓ Login successful!${NC}"
echo "  Token: ${TOKEN:0:20}..."
echo "  User ID: $USER_ID"
echo ""

# Helper function to test endpoint
test_endpoint() {
  local method=$1
  local endpoint=$2
  local data=$3
  local description=$4
  
  if [ -z "$data" ]; then
    response=$(curl -s -X "$method" "$API_BASE$endpoint" \
      -H "Authorization: Bearer $TOKEN" \
      -H "Content-Type: application/json")
  else
    response=$(curl -s -X "$method" "$API_BASE$endpoint" \
      -H "Authorization: Bearer $TOKEN" \
      -H "Content-Type: application/json" \
      -d "$data")
  fi
  
  echo "  Response: $(echo $response | python3 -m json.tool 2>/dev/null | head -5)"
  echo ""
}

# ============================================
# DEVICE MANAGEMENT (5 endpoints)
# ============================================
echo -e "${CYAN}=== DEVICE MANAGEMENT (5 endpoints) ===${NC}"

echo "1️⃣ GET /api/admin/devices"
test_endpoint "GET" "/admin/devices" "" "List devices"

echo "2️⃣ GET /api/admin/devices/stats/count"
test_endpoint "GET" "/admin/devices/stats/count" "" "Device stats"

echo "3️⃣ GET /api/admin/devices/118"
test_endpoint "GET" "/admin/devices/118" "" "Device status"

echo "4️⃣ POST /api/admin/devices/118/activate"
test_endpoint "POST" "/admin/devices/118/activate" "" "Activate device"

echo "5️⃣ POST /api/admin/devices/118/deactivate"
test_endpoint "POST" "/admin/devices/118/deactivate" '{"reason":"Testing"}' "Deactivate device"

# Re-activate for next tests
echo -e "${YELLOW}Re-activating device for next tests...${NC}"
test_endpoint "POST" "/admin/devices/118/activate" "" "Re-activate"

# ============================================
# USER MANAGEMENT (6 endpoints)
# ============================================
echo -e "${CYAN}=== USER MANAGEMENT (6 endpoints) ===${NC}"

echo "6️⃣ GET /api/admin/users"
test_endpoint "GET" "/admin/users" "" "List users"

echo "7️⃣ GET /api/admin/users/stats/summary"
test_endpoint "GET" "/admin/users/stats/summary" "" "User stats"

echo "8️⃣ GET /api/admin/users/1"
test_endpoint "GET" "/admin/users/1" "" "User details"

echo "9️⃣ POST /api/admin/users/1/verify"
test_endpoint "POST" "/admin/users/1/verify" "" "Verify user"

echo "🔟 POST /api/admin/users/1/promote-admin"
test_endpoint "POST" "/admin/users/1/promote-admin" "" "Promote to admin"

echo "1️⃣1️⃣ POST /api/admin/users/1/demote-admin"
test_endpoint "POST" "/admin/users/1/demote-admin" "" "Demote from admin"

# ============================================
# SYSTEM MANAGEMENT (4 endpoints)
# ============================================
echo -e "${CYAN}=== SYSTEM MANAGEMENT (4 endpoints) ===${NC}"

echo "1️⃣2️⃣ GET /api/admin/system/overview"
test_endpoint "GET" "/admin/system/overview" "" "System overview"

echo "1️⃣3️⃣ GET /api/admin/system/audit-log?limit=5"
test_endpoint "GET" "/admin/system/audit-log?limit=5" "" "Audit log"

echo "1️⃣4️⃣ GET /api/admin/system/device-diagnostics"
test_endpoint "GET" "/admin/system/device-diagnostics" "" "Device diagnostics"

echo "1️⃣5️⃣ GET /api/admin/system/health"
test_endpoint "GET" "/admin/system/health" "" "System health"

# Summary
echo -e "${CYAN}════════════════════════════════════${NC}"
echo -e "${GREEN}✓${NC} All tests completed!"
echo -e "${CYAN}════════════════════════════════════${NC}"
