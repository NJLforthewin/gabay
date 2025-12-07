# Logging Format Quick Reference

## New Log Format

```
YYYY-MM-DD HH:MM:SS [LEVEL]: EMOJI [category]: Message
```

## Log Levels

| Level | Color | Usage |
|-------|-------|-------|
| INFO | 🔵 | General information, successes, normal operations |
| WARN | 🟡 | Warnings, retries, degraded operations |
| ERROR | 🔴 | Errors, failures, exceptions |
| DEBUG | ⚫ | Development debugging (hidden in production) |

## Service Categories

| Category | Services |
|----------|----------|
| `database` | MySQL connection, pool management, queries |
| `redis` | Redis/Valkey connection, caching operations |
| `server` | Express server, Socket.IO, HTTP requests |
| `http` | HTTP request/response logging |

## Common Emojis

| Emoji | Meaning |
|-------|---------|
| ✓ | ✅ Success, connected, working |
| ❌ | ❌ Error, failure, disconnected |
| 🔄 | 🔁 Retry, attempting, loading |
| ⏳ | ⏰ Waiting, retrying soon |
| 🔌 | 🔌 Disconnect event |
| 🔗 | 🔗 Connect event |
| 💾 | 💾 Database related |
| 🔴 | 🔴 Redis/Cache related |
| ⚡ | ⚡ Server startup, fast operations |
| 🧪 | 🧪 Testing, verification |
| ⚠️ | ⚠️ Warning, degraded mode |
| 🔥 | 🔥 Critical error, exception |

## Examples

### Successful Database Connection
```
2025-12-08 17:29:36 [INFO]: 🔄 [database]: Connection attempt 1/9
2025-12-08 17:29:36 [INFO]: 🧪 [database]: Testing connection...
2025-12-08 17:29:36 [INFO]: ✓ [database]: Successfully connected to database
```

### Redis Connection Success
```
2025-12-08 17:29:36 [INFO]: 🔴 [redis]: Redis client initializing
2025-12-08 17:29:36 [INFO]: ✓ [redis]: Successfully connected to Redis/Valkey
```

### Database Connection Failure with Retry
```
2025-12-08 17:29:36 [ERROR]: ❌ [database]: Connection failed - ECONNREFUSED
2025-12-08 17:29:36 [WARN]: ⏳ [database]: Retrying (1/9)
2025-12-08 17:29:40 [WARN]: ⏳ [database]: Retrying (2/9)
2025-12-08 17:29:44 [ERROR]: ❌ [database]: All connection attempts failed. Running in degraded mode.
```

### Server Startup
```
2025-12-08 17:29:36 [INFO]: ⚡ [server]: Express + Socket.IO server running on port 5000
```

### Socket.IO Events
```
2025-12-08 17:29:36 [INFO]: 🔗 [server]: Socket.IO client connected
2025-12-08 17:29:45 [INFO]: 🔌 [server]: Socket.IO client disconnected
```

## Security Features

✅ **No Database Credentials**: No usernames, passwords, or database names  
✅ **No Host Information**: No IP addresses, hostnames, or ports  
✅ **No Client Identifiers**: No socket IDs or IP addresses  
✅ **Generic Error Messages**: Only error codes, not full stack traces  
✅ **Consistent Format**: Easy to sanitize further with log filters  

## Deployment Verification

After deploying, verify logs show:
```
2025-12-08 17:29:36 [INFO]: ✓ [database]: Successfully connected to database
2025-12-08 17:29:36 [INFO]: ✓ [redis]: Successfully connected to Redis/Valkey
2025-12-08 17:29:36 [INFO]: ⚡ [server]: Express + Socket.IO server running on port 5000
```

**✅ If you see this = Logs are properly sanitized**

## What's Hidden Now

| Before (Exposed) | After (Hidden) |
|------------------|----------------|
| `153.92.15.31:3306/u875409848_sancija` | `🔄 Connection attempt` |
| `u875409848_sancija@...` | `✓ Successfully connected` |
| `virginia-keyvalue.render.com:6379` | `🔴 Redis client initializing` |
| `Socket.IO client connected: abc123xyz` | `🔗 Socket.IO client connected` |
| Full error stack traces | Generic error codes |

---

**Result**: Secure, professional, clean server logs! 🎉
