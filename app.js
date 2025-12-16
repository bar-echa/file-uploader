import express from "express";
import sql from "mssql";
import path from "path";
import { fileURLToPath } from "url";
import fs  from "fs";
import passport from "passport";
import session from "express-session";
import flash from "connect-flash";
import { Strategy as LocalStrategy } from "passport-local";
import multer from "multer";
import eventEmmiter from "events";
import nodemailer from "nodemailer";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const dataFilePath = "user_data.json";


const app = express();
const port = 3000;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, "public")));

app.use(session({
    secret: 'your_secret_key',
    resave: false,
    saveUninitialized: true,
    cookie: { secure: false } 
}));
app.use(flash());

app.use(passport.initialize());
app.use(passport.session());

function sendMail(recipient, subject, message) {

    let transporter = nodemailer.createTransport({
        host: "smtp.gmail.com",
        port: 465,
        secure: true,
        auth: {
            user: "your email",
            pass: "your password"
        }
    });

    

    let mailOptions = {
        from:"Your name",
        to: recipient,
        subject: subject,
        text: message,
    };

   transporter.sendMail(mailOptions, (error, info) => {
    if (error) {
      console.log(error);
    } else {
      console.log(`Email sent: ${info.response}`);
    }
  });
}  

app.post("/send_email", (req, res) => {
  const { recipient, subject, message } = req.body;
  sendMail(recipient, subject, message);
  res.send("Email sent successfully!");
});
app.get("/mail", function (req, res) {
  res.sendFile(__dirname + "/public/"+ "email.html");
});


const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        const uploadPath = path.join(__dirname, 'uploads');
        if (!fs.existsSync(uploadPath)) {
            fs.mkdirSync(uploadPath);
        }
        cb(null, uploadPath);
    },
    filename: (req, file, cb) => {
        cb(null, `${Date.now()}-${file.originalname}`);
    }
});

const upload = multer({ storage: storage});


app.get('/uploads',(req,res)=>{
    res.sendFile(path.join(__dirname + '/public/'+ 'upload.html'));
})
app.post('/uploads', upload.single('file'),(req,res) =>{
    res.send("file uploaded succesfully")
});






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
    .send('user name exist. <a href="/sign-up"> Try Again<a/>')
}
userData.push({username,password,email});

fs.writeFile(dataFilePath,JSON.stringify(userData, null, 2),(err)=>{
    if(err){
        console.error(err);
        return res.status(500).json({error: "failed to write the file"})


    }
    res.send('user registered successfully. <a href="/dashboard"> Login</a>');
});
    });
});

app.get('/login', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'login.html'));
});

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
app.get('/dashboard', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'dashboard.html'));
});
app.get('/flash', (req, res) => {
    const messages = req.flash('error') || [];
    res.json({ messages });
});
app.get('/search',(req,res)=>{
    res.sendFile(path.join(__dirname,'public','search.html'))
})
app.get('/delete',(req,res)=>{
    res.sendFile(path.join(__dirname,'public','delete.html'))
})

app.post("/event", async (req, res) => {
    try {
        const { eventName, eventDate, eventTime, eventLocation, eventDescription, email } = req.body;

        // Send Email
        sendMail(
            email,
            "Event Created Successfully",
            `Your event "${eventName}" has been created successfully.\nDate: ${eventDate}\nTime: ${eventTime}\nLocation: ${eventLocation}`
        );

        const request = new sql.Request();

        request.input('eventName', sql.VarChar, eventName);
        request.input('eventDate', sql.VarChar, eventDate);
        request.input('eventTime', sql.VarChar, eventTime);
        request.input('eventLocation', sql.VarChar, eventLocation);
        request.input('eventDescription', sql.VarChar, eventDescription);

        await request.query(`
            INSERT INTO Event (EventName, EventDate, EventTime, EventLocation, EventDescription)
            VALUES (@eventName, @eventDate, @eventTime, @eventLocation, @eventDescription)
        `);

        res.status(201).send(`Event created successfully. <a href="/dashboard">Dashboard</a>`);

    } catch (error) {
        console.error("Error creating event:", error);
        res.status(500).send("Internal Server Error");
    }
});

app.get('/api/events', async (req, res) => {
    try {
        const request = new sql.Request();
        const result = await request.query('SELECT * FROM Event'); 
        res.json(result.recordset); 
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to fetch events' });
    }
});
app.delete('/api/events/:id', async (req, res) => {
    try {
        const eventId = req.params.id;
        const request = new sql.Request();

        request.input('id', sql.Int, eventId);

        const result = await request.query(`
            DELETE FROM Event WHERE Id = @id
        `);

        if (result.rowsAffected[0] === 0) {
            return res.status(404).json({ error: 'Event not found' });
        }

        res.json({ message: 'Event deleted successfully' });

    } catch (err) {
        console.error("Error deleting event:", err);
        res.status(500).json({ error: 'Failed to delete event' });
    }
});


app.listen(port, () => {
  console.log(`Server is running on http://localhost:${port}`);
});