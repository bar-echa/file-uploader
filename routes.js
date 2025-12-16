import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import fs from "fs";
import sql from "mssql";
import multer from "multer";
import passport from "passport";
import { sendMail } from "./utils.js";
import { dataFilePath } from "./config.js";
import { isAuthenticated } from "./middleware.js";

const router = express.Router();
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Configure Multer for file uploads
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

// ==================== PAGE ROUTES ====================

router.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'login.html'));
});

router.get('/login', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'login.html'));
});

router.get('/sign-up', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'sign-up.html'));
});

router.get('/dashboard', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'dashboard.html'));
});

router.get('/event', async (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'create.html'));
});

router.get('/view', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'viewData.html'));
});

router.get('/search', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'search.html'));
});

router.get('/delete', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'delete.html'));
});

router.get('/uploads', (req, res) => {
    res.sendFile(path.join(__dirname + '/public/' + 'upload.html'));
});

router.get('/logout', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'logout.html'));
});

router.get('/mail', (req, res) => {
    res.sendFile(__dirname + "/public/" + "email.html");
});

// ==================== AUTHENTICATION ROUTES ====================

router.post('/login', passport.authenticate('local', {
    successRedirect: '/dashboard',
    failureRedirect: '/login',
    failureFlash: true
}));

router.post('/logout', passport.authenticate('local', {
    successRedirect: '/login',
    failureRedirect: '/logout',
    failureFlash: true
}));

router.post("/sign-up", (req, res) => {
    const { username, password, email } = req.body;
    
    if (!fs.existsSync(dataFilePath)) {
        fs.writeFileSync(dataFilePath, "[]", 'utf-8');
    }

    fs.readFile(dataFilePath, 'utf-8', (err, data) => {
        if (err) {
            console.error("Error reading user data:", err);
            return res.status(500).send("Internal Server Error");
        }

        const userData = JSON.parse(data);

        if(userData.find((user) => user.username === username)) {
            return res.status(409).send('user name exist. <a href="/sign-up"> Try Again<a/>');
        }

        userData.push({username, password, email});

        fs.writeFile(dataFilePath, JSON.stringify(userData, null, 2), (err) => {
            if(err) {
                console.error(err);
                return res.status(500).json({error: "failed to write the file"});
            }
            res.send('user registered successfully. <a href="/dashboard"> Login</a>');
        });
    });
});

// ==================== EMAIL ROUTES ====================

router.post("/send_email", (req, res) => {
    const { recipient, subject, message } = req.body;
    sendMail(recipient, subject, message);
    res.send("Email sent successfully!");
});

// ==================== FILE UPLOAD ROUTES ====================

router.post('/uploads', upload.single('file'), (req, res) => {
    res.send("file uploaded succesfully");
});

// ==================== EVENT API ROUTES ====================

router.post("/event", async (req, res) => {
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

router.get('/api/events', async (req, res) => {
    try {
        const request = new sql.Request();
        const result = await request.query('SELECT * FROM Event'); 
        res.json(result.recordset); 
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to fetch events' });
    }
});

router.delete('/api/events/:id', async (req, res) => {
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

// ==================== UTILITY ROUTES ====================

router.get('/flash', (req, res) => {
    const messages = req.flash('error') || [];
    res.json({ messages });
});

export default router;
