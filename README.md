# 🔐 JWT Demo App

A full-featured **JWT Authentication Demo** built with Node.js, Express, EJS and a beautiful dark glassmorphism UI.

![JWT Demo](https://img.shields.io/badge/JWT-Demo-7c3aed?style=flat-square&logo=jsonwebtokens)
![Node.js](https://img.shields.io/badge/Node.js-18+-339933?style=flat-square&logo=node.js)
![Express](https://img.shields.io/badge/Express-4.x-000000?style=flat-square&logo=express)
![EJS](https://img.shields.io/badge/EJS-Templates-blue?style=flat-square)

## ✨ Features

| Feature | Description |
|---------|-------------|
| 🔑 **JWT Generation** | Access tokens (15min) created on login with HS256 |
| 🔄 **Refresh Tokens** | 7-day refresh tokens for seamless re-authentication |
| 🛡️ **Protected Routes** | Middleware validates JWT on every secured route |
| 🍪 **HttpOnly Cookies** | Tokens stored in httpOnly cookies (XSS protection) |
| 🔒 **BCrypt Passwords** | Passwords hashed with bcryptjs (salt rounds: 10) |
| 🔍 **JWT Decoder** | Visual tool to decode any JWT token |
| 🎨 **Premium UI** | Dark glassmorphism design with micro-animations |

## 📄 Pages

| Route | Description | Auth Required |
|-------|-------------|---------------|
| `/` | Landing page with JWT explanation | ❌ |
| `/signup` | Register a new account | ❌ |
| `/login` | Authenticate with credentials | ❌ |
| `/dashboard` | View your JWT and decoded token | ✅ |
| `/profile` | User profile with token payload | ✅ |
| `/decoder` | Decode any JWT visually | ❌ |
| `/refresh` | Refresh your access token | ✅ (refresh cookie) |
| `/logout` | Clear tokens and logout | ❌ |

## 🚀 Getting Started

```bash
# Clone the repo
git clone https://github.com/1NayaazHussain/jwt_app.git
cd jwt_app

# Install dependencies
npm install

# Start the server
npm start
```

Then open [http://localhost:3000](http://localhost:3000) 🎉

## 🏗️ Project Structure

```
jwt_app/
├── app.js              # Main Express application
├── package.json        # Dependencies
├── public/
│   └── css/
│       └── style.css   # Global dark theme CSS
└── views/
    ├── partials/
    │   └── navbar.ejs  # Shared navigation
    ├── landing.ejs     # Home / hero page
    ├── login.ejs       # Login form
    ├── signup.ejs      # Registration form
    ├── dashboard.ejs   # Protected JWT dashboard
    ├── profile.ejs     # User profile with token details
    ├── decoder.ejs     # JWT decoder tool
    └── 404.ejs         # 404 error page
```

## 🔐 JWT Flow

```
1. POST /signup  → Hash password → Store user
2. POST /login   → Verify password → Generate JWT → Set cookie
3. GET  /dashboard → Read cookie → Verify JWT → Show data
4. GET  /refresh → Verify refresh token → Issue new access token
5. GET  /logout  → Clear cookies → Redirect to login
```

## 🛠️ Tech Stack

- **Runtime**: Node.js
- **Framework**: Express.js
- **Templating**: EJS
- **JWT**: jsonwebtoken
- **Hashing**: bcryptjs
- **Cookies**: cookie-parser
- **Design**: Custom CSS (dark glassmorphism)

## 📚 Key Concepts Demonstrated

- **JWT Structure**: header.payload.signature (all base64url encoded)
- **Stateless Auth**: Server doesn't store sessions — token is self-contained
- **Access vs Refresh**: Short-lived access tokens + long-lived refresh tokens
- **HttpOnly Cookies**: JavaScript can't read the token (XSS protection)
- **Signature Verification**: HMAC-SHA256 with a secret key

---

Built with ❤️ by [1NayaazHussain](https://github.com/1NayaazHussain)
