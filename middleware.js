import passport from "passport";
import session from "express-session";
import flash from "connect-flash";
import { Strategy as LocalStrategy } from "passport-local";
import fs from "fs";
import { dataFilePath } from "./config.js";

// Session Configuration
export const sessionConfig = session({
    secret: 'your_secret_key',
    resave: false,
    saveUninitialized: true,
    cookie: { secure: false } 
});

// Flash Messages
export const flashMiddleware = flash();

// Passport Initialization
export const passportInit = passport.initialize();
export const passportSession = passport.session();

// Authentication Middleware
export function isAuthenticated(req, res, next) {
    if(req.isAuthenticated()) return next();
    res.redirect('/login')
}

// Configure Passport Local Strategy
passport.use(
    new LocalStrategy((username, password, done) => {
        try {
            if (!fs.existsSync(dataFilePath)) return done(null, false, { message: 'Incorrect username or password.' });
            const users = JSON.parse(fs.readFileSync(dataFilePath, 'utf-8'));
            const user = users.find(u => u.username === username && u.password === password);
            if (user)
            return done(null, user);
            return done(null, false, { message: 'Incorrect username or password.' });
        } catch (e) {
            return done(e);
        }
    })
);

// Serialize User
passport.serializeUser((user, done) => {
    done(null, user.username);
});

// Deserialize User
passport.deserializeUser((username, done) => {
    try {
        if (!fs.existsSync(dataFilePath)) return done(new Error('User not found'));
        const users = JSON.parse(fs.readFileSync(dataFilePath, 'utf-8'));
        const user = users.find(u => u.username === username);
        if (!user) return done(new Error('User not found'));
        done(null, user);
    } catch (e) {
        done(e);
    }
});

export default passport;
