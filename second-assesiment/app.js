// Install Node.js and set up a development environment. Initialize your project with npm init. 
import express from "express";
import sql from "mssql";
import path from "path";
import { fileURLToPath } from "url";
import fs  from "fs";
import passport from "passport";
import session from "express-session";
import flash from "connect-flash";
import { Strategy as LocalStrategy } from "passport-local";

// Build a server-side application with Node.js and Express. Create routes and APIs for event management, including creating, reading, updating, and deleting events. 


const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const dataFilePath = "user_data.json";

const app = express();
const port = 3000;

const dbConfig = {
    user: 'User1',
    password: 'User1',
    server: 'localhost',
    database:'EventB',
    options: {
        encrypt: false,
        trustServerCertificate: true
    }
};

sql.connect(dbConfig)
    .then(() =>  console.log("Connected to the database"))
    .catch(err => console.error("SQL error", err));
    

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, "public")));

app.use(session({
    secret: 'your_secret_key',
    resave: false,
    saveUninitialized: true,
    cookie: { secure: false } 
}));
// flash requires session middleware
app.use(flash());

app.use(passport.initialize());
app.use(passport.session());

function isAuthenticated(req,res, next){
    if(req.isAuthenticated())return next();
    res.redirect('/login')
}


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

passport.serializeUser((user, done) => {
    done(null, user.username);
});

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


app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'login.html'));
});
app.get('/view', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'viewData.html'));
});

app.get('/event', async (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'create.html'));
});
app.get('/logout', (req,res)=>{
    res.sendFile(path.join(__dirname, 'public', 'logout.html' ))
})

app.get('/sign-up',(req,res)=>{
res.sendFile(path.join(__dirname, 'public', 'sign-up.html'));
});


app.post("/sign-up", (req, res) => { 
    const { username, password,email } = req.body;
    
    if (!fs.existsSync(dataFilePath)) {
      fs.writeFileSync(dataFilePath, "[]", 'utf-8');
    }

    fs.readFile(dataFilePath, 'utf-8', (err, data) => {
        if (err) {
            console.error("Error reading user data:", err);
            return res.status(500).send("Internal Server Error");
        }
const userData = JSON.parse(data);

if(userData.find((user)=>user.username === username)){
    return res 
    .status(409)
    .send('user name exist. <a href=login.html> Try Again<a/>')
}
userData.push({username,password,email});

fs.writeFile(dataFilePath,JSON.stringify(userData, null, 2),(err)=>{
    if(err){
        console.error(err);
        return res.status(500).json({error: "failed to write the file"})


    }
    res.send('user registered successfully. <a href="/login"> Login</a>');
});
    });
});

// Serve login page explicitly
app.get('/login', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'login.html'));
});

// Login route (passport)
app.post(
    '/login',
    passport.authenticate('local', {
        successRedirect: '/dashboard',
        failureRedirect: '/login',
        failureFlash: true
    })
);
app.post(
    '/logout',
    passport.authenticate('local',{
    successRedirect: '/login',
    failureRedirect:'/logout',
    failureFlash: true
})
);
app.get('/dashboard', isAuthenticated, (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'dashboard.html'));
});
// Expose flash messages as JSON so the static login page can fetch and display them
app.get('/flash', (req, res) => {
    const messages = req.flash('error') || [];
    res.json({ messages });
});
app.get('/search',(req,res)=>{
    res.sendFile(path.join(__dirname,'public','search.html'))
})
app.post("/event", async (req, res) => {
    try {
    const { eventName, eventDate, eventTime, eventLocation, eventDescription } = req.body;

const request = new sql.Request();

request.input('eventName', sql.VarChar, eventName);
request.input('eventDate', sql.VarChar, eventDate);
request.input('eventTime', sql.VarChar, eventTime);
request.input('eventLocation', sql.VarChar, eventLocation);
request.input('eventDescription', sql.VarChar, eventDescription);

const result = await request.query(`    
    INSERT INTO Event (EventName, EventDate, EventTime, EventLocation, EventDescription)
    OUTPUT INSERTED.id
    VALUES (@eventName, @eventDate, @eventTime, @eventLocation, @eventDescription)
`);

    res.status(201).send(`Event created successfully`);
    } catch (error) {
        console.error("Error creating event:", error);
        res.status(500).send("Internal Server Error");
    }
});
app.get('/api/events', async (req, res) => {
    try {
        const request = new sql.Request();
        const result = await request.query('SELECT * FROM Event'); // make sure table name matches
        res.json(result.recordset); // send array of events
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to fetch events' });
    }
});


// Create a MySQL database with a table for storing event data (e.g., event name, date, time, location, and description). Connect your Node.js application to the MySQL database using a suitable library, such as mysql2 or sequelize. 

// Implement CRUD operations with Node.js and MySQL, allowing users to interact with the event data. 

// Add the ability to upload files (e.g., event images) to your application. Utilize the Node.js File System module to save and retrieve files from your server. 

// Implement email functionality to send email notifications to attendees. Use an email library like nodemailer to configure email servers and clients, handle email templates, and manage errors and exceptions. 

// Employ the event-driven architecture of Node.js by creating and handling events using event emitters and event listeners in various parts of your application (e.g., file upload progress, email delivery status). 

// Implement appropriate security measures to ensure your application is scalable and secure. 

app.listen(port, () => {
  console.log(`Server is running on http://localhost:${port}`);
});