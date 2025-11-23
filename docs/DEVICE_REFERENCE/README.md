# 📱 Device Reference

Arduino and IoT device documentation, including API references and device identification.

## Contents

### Arduino API Reference
**File**: `ARDUINO_API_REFERENCE.md`
- Step-by-step API guide for Arduino devices
- Endpoint documentation
- Request/response examples
- Connection information
- Data submission procedures

### Device Identification Reference
**File**: `DEVICE_IDENTIFICATION_REFERENCE.md`
- Explanation of three device identifiers:
  - `user_id` (User account)
  - `device_id` (Database foreign key)
  - `serial_number` (Human-readable device ID)
- Relationships between identifiers
- Usage context and examples
- Important notes for developers

## Understanding Device IDs

The system uses three types of identifiers:

| ID Type | Purpose | Example | Where It's Used |
|---------|---------|---------|-----------------|
| `user_id` | User account identifier | 5 | JWT token, user lookups |
| `device_id` | Database primary key | 63 | Internal database queries |
| `serial_number` | Human-readable device ID | GL001 | User-facing, API calls |

**Key Rule**: Don't show `device_id` to users - it's internal!

## Quick Reference

### Finding Device Information
```
Look up device_id from serial_number:
SELECT device_id FROM device WHERE serial_number = 'GL001'
```

### API Call with Serial Number
```
POST /api/location?serial_number=GL001
```

### Storing Device Reference
```javascript
// Correct - user can recognize this
sessionStorage.setItem('deviceSerial', 'GL001');

// Wrong - confusing internal ID
sessionStorage.setItem('deviceId', 63);
```

## Common Tasks

### 1. Get Device ID for API Call
- Read `DEVICE_IDENTIFICATION_REFERENCE.md` - Device relationships section
- Query database with serial number
- Use returned `device_id` in internal queries

### 2. Display Device to User
- Always show `serial_number` (e.g., "GL001")
- Never show `device_id` (e.g., 63)

### 3. Implement Arduino Connection
- Read `ARDUINO_API_REFERENCE.md`
- Use `serial_number` in requests
- Refer to endpoint documentation

## Cross-References

- **Setting Up a Device?** See [Setup Guides](../SETUP_GUIDES/)
- **Sending Data from Arduino?** See `ARDUINO_API_REFERENCE.md`
- **Device Not Showing?** See `DEVICE_IDENTIFICATION_REFERENCE.md` - Troubleshooting

---

**Related Documentation**:
- [Setup Guides](../SETUP_GUIDES/) - Device setup procedures
- [Real-Time Features](../FEATURES/REAL_TIME/) - Real-time updates from devices
- [Main Documentation Hub](../) - All documentation
